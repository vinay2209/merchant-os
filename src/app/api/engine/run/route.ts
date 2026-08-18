import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireOrgId } from "@/lib/org";
import { runOpportunityEngine } from "@/lib/opportunityEngine";
import { runRiskEngine } from "@/lib/riskEngine";

export async function POST() {
  const supabase = await createClient();
  let orgId: string;
  try {
    orgId = await requireOrgId(supabase);
  } catch {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const [opportunities, riskAlerts] = await Promise.all([
      runOpportunityEngine(supabase, orgId),
      runRiskEngine(supabase, orgId),
    ]);
    return NextResponse.json({ opportunities, riskAlerts });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Engine run failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
