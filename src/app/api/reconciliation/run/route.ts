import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireOrgId } from "@/lib/org";
import { generateSettlements, runReconciliationMatch } from "@/lib/reconciliationEngine";

// Regenerates a synthetic settlement file against the org's transactions and
// runs the reconciliation match. Demo-only — no real payment provider is
// contacted; see src/lib/reconciliationEngine.ts for the generation rules.
export async function POST() {
  const supabase = await createClient();
  let orgId: string;
  try {
    orgId = await requireOrgId(supabase);
  } catch {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const { count: settlements, transactions } = await generateSettlements(supabase, orgId);
    const results = await runReconciliationMatch(supabase, orgId, transactions);
    return NextResponse.json({ settlements, results });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Reconciliation run failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
