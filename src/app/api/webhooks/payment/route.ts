import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireOrgId } from "@/lib/org";

const EVENT_TYPES = ["payment_initiated", "provider_pending", "payment_success", "payment_failed", "reconciliation_matched"] as const;

// Simulated payment-provider webhook receiver. Walks a demo transaction
// through a lifecycle (initiated -> pending -> success/failed) and logs
// every event. No real payment provider ever calls this — it's a developer
// demo of the shape a real webhook handler takes.
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  let orgId: string;
  try {
    orgId = await requireOrgId(supabase);
  } catch {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const transactionId: string = body?.transaction_id;
  const eventType: string = body?.event_type;

  if (!transactionId || !EVENT_TYPES.includes(eventType as (typeof EVENT_TYPES)[number])) {
    return NextResponse.json({ error: `transaction_id required and event_type must be one of ${EVENT_TYPES.join(", ")}` }, { status: 400 });
  }

  const { data: txn, error: txnErr } = await supabase.from("transactions").select("id, org_id").eq("id", transactionId).maybeSingle();
  if (txnErr) return NextResponse.json({ error: txnErr.message }, { status: 500 });
  if (!txn) return NextResponse.json({ error: "Transaction not found" }, { status: 404 });

  if (eventType === "payment_success") {
    await supabase.from("transactions").update({ status: "success" }).eq("id", transactionId);
  } else if (eventType === "payment_failed") {
    await supabase.from("transactions").update({ status: "failed" }).eq("id", transactionId);
  }

  const { data: event, error } = await supabase
    .from("webhook_events")
    .insert({
      org_id: orgId,
      transaction_id: transactionId,
      event_type: eventType,
      payload: { transaction_id: transactionId, simulated_at: new Date().toISOString() },
      processing_status: "processed",
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: updatedTxn } = await supabase.from("transactions").select("*").eq("id", transactionId).single();

  return NextResponse.json({ event, transaction: updatedTxn });
}
