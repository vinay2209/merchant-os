import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireOrgId } from "@/lib/org";

type MerchantRow = {
  external_id: string;
  name: string;
  category?: string;
  state?: string;
  city?: string;
  status?: string;
  onboarded_date?: string;
};

const VALID_STATUS = new Set(["active", "inactive", "churned"]);

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  let orgId: string;
  try {
    orgId = await requireOrgId(supabase);
  } catch {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const rows: MerchantRow[] = body?.rows;
  if (!Array.isArray(rows) || rows.length === 0) {
    return NextResponse.json({ error: "No rows provided" }, { status: 400 });
  }

  const errors: string[] = [];
  const payload = rows
    .map((r, i) => {
      const externalId = String(r.external_id || "").trim();
      const name = String(r.name || "").trim();
      if (!externalId || !name) {
        errors.push(`Row ${i + 1}: missing external_id or name`);
        return null;
      }
      const status = String(r.status || "active").toLowerCase();
      return {
        org_id: orgId,
        external_id: externalId,
        name,
        category: String(r.category || "General Store").trim(),
        state: String(r.state || "Unknown").trim(),
        city: r.city ? String(r.city).trim() : null,
        status: VALID_STATUS.has(status) ? status : "active",
        onboarded_date: r.onboarded_date || new Date().toISOString().slice(0, 10),
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  if (payload.length === 0) {
    return NextResponse.json({ error: "All rows invalid", errors }, { status: 400 });
  }

  const { error } = await supabase
    .from("merchants")
    .upsert(payload, { onConflict: "org_id,external_id" });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ inserted: payload.length, errors });
}
