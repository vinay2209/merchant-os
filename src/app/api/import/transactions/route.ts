import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireOrgId } from "@/lib/org";
import { SERVICE_CODES } from "@/lib/services";

type TxnRow = {
  merchant_external_id: string;
  service_code: string;
  amount: number | string;
  commission?: number | string;
  status?: string;
  txn_date: string;
};

const VALID_SERVICE = new Set(SERVICE_CODES);

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  let orgId: string;
  try {
    orgId = await requireOrgId(supabase);
  } catch {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const rows: TxnRow[] = body?.rows;
  if (!Array.isArray(rows) || rows.length === 0) {
    return NextResponse.json({ error: "No rows provided" }, { status: 400 });
  }

  const externalIds = Array.from(
    new Set(rows.map((r) => String(r.merchant_external_id || "").trim()).filter(Boolean))
  );

  const { data: merchants, error: merchErr } = await supabase
    .from("merchants")
    .select("id, external_id")
    .eq("org_id", orgId)
    .in("external_id", externalIds);

  if (merchErr) {
    return NextResponse.json({ error: merchErr.message }, { status: 500 });
  }

  const idByExternal = new Map((merchants || []).map((m) => [m.external_id as string, m.id as string]));

  const errors: string[] = [];
  const payload = rows
    .map((r, i) => {
      const merchantId = idByExternal.get(String(r.merchant_external_id || "").trim());
      if (!merchantId) {
        errors.push(`Row ${i + 1}: unknown merchant_external_id "${r.merchant_external_id}"`);
        return null;
      }
      const serviceCode = String(r.service_code || "").trim().toUpperCase();
      if (!VALID_SERVICE.has(serviceCode as (typeof SERVICE_CODES)[number])) {
        errors.push(`Row ${i + 1}: unknown service_code "${r.service_code}"`);
        return null;
      }
      const amount = Number(r.amount);
      if (!r.txn_date || Number.isNaN(amount)) {
        errors.push(`Row ${i + 1}: invalid amount or txn_date`);
        return null;
      }
      const status = String(r.status || "success").toLowerCase();
      return {
        org_id: orgId,
        merchant_id: merchantId,
        service_code: serviceCode,
        amount,
        commission: Number(r.commission) || 0,
        status: status === "failed" ? "failed" : "success",
        txn_date: r.txn_date,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  if (payload.length === 0) {
    return NextResponse.json({ error: "All rows invalid", errors }, { status: 400 });
  }

  const { error } = await supabase.from("transactions").insert(payload);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ inserted: payload.length, errors });
}
