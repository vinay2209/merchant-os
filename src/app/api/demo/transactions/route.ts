import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireOrgId } from "@/lib/org";
import { SERVICE_CODES, COMMISSION_RATE } from "@/lib/services";

// Demo transaction-creation endpoint honoring idempotency_key: replaying the
// same key returns the original transaction instead of creating a new one —
// see docs on /dashboard/developer. Demo only; not a real payment rail.
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  let orgId: string;
  try {
    orgId = await requireOrgId(supabase);
  } catch {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const merchantId: string = body?.merchant_id;
  const serviceCode: string = String(body?.service_code || "").toUpperCase();
  const amount = Number(body?.amount);
  const idempotencyKey: string = String(body?.idempotency_key || "").trim();

  if (!merchantId || !idempotencyKey) {
    return NextResponse.json({ error: "merchant_id and idempotency_key are required" }, { status: 400 });
  }
  if (!SERVICE_CODES.includes(serviceCode as (typeof SERVICE_CODES)[number])) {
    return NextResponse.json({ error: `service_code must be one of ${SERVICE_CODES.join(", ")}` }, { status: 400 });
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "amount must be a positive number" }, { status: 400 });
  }

  // RLS scopes org_id on the insert below, but it does not know that
  // merchant_id must belong to that same org — a foreign key only requires
  // the row to exist, not that it's the caller's. Verify explicitly so a
  // user can't create a transaction against another org's merchant.
  const { data: merchant, error: merchantErr } = await supabase
    .from("merchants")
    .select("id")
    .eq("id", merchantId)
    .eq("org_id", orgId)
    .maybeSingle();
  if (merchantErr) return NextResponse.json({ error: merchantErr.message }, { status: 500 });
  if (!merchant) return NextResponse.json({ error: "Merchant not found in your org" }, { status: 404 });

  const { data: existing, error: findErr } = await supabase
    .from("transactions")
    .select("*")
    .eq("org_id", orgId)
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();
  if (findErr) return NextResponse.json({ error: findErr.message }, { status: 500 });

  if (existing) {
    return NextResponse.json({ transaction: existing, duplicate_prevented: true });
  }

  const commission = Math.round(amount * (COMMISSION_RATE[serviceCode] ?? 0.01));
  const { data: created, error } = await supabase
    .from("transactions")
    .insert({
      org_id: orgId,
      merchant_id: merchantId,
      service_code: serviceCode,
      amount,
      commission,
      status: "success",
      txn_date: new Date().toISOString().slice(0, 10),
      idempotency_key: idempotencyKey,
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await supabase.from("webhook_events").insert({
    org_id: orgId,
    transaction_id: created.id,
    event_type: "payment_initiated",
    payload: { merchant_id: merchantId, amount, service_code: serviceCode },
    processing_status: "processed",
  });

  return NextResponse.json({ transaction: created, duplicate_prevented: false });
}
