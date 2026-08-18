import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireOrgId } from "@/lib/org";
import { resetDemoData } from "@/lib/demoReset";

// Clears all of the caller's org data and reseeds a small, fast synthetic
// demo dataset (merchants, transactions, opportunities, risk alerts,
// reconciliation) so the app is reliably demo-ready again. Demo/synthetic
// only — never touches real data because there isn't any in this app.
export async function POST() {
  const supabase = await createClient();
  let orgId: string;
  try {
    orgId = await requireOrgId(supabase);
  } catch {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const result = await resetDemoData(supabase, orgId);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Reset failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
