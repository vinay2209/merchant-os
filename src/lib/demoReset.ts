import type { SupabaseClient } from "@supabase/supabase-js";
import { runOpportunityEngine } from "@/lib/opportunityEngine";
import { runRiskEngine } from "@/lib/riskEngine";

// A small, fast synthetic dataset generated in-memory (not from the bundled
// CSVs) so "Reset Demo Data" comfortably finishes inside a serverless
// function's time budget — the full ~20k-row sample dataset is meant for a
// one-time, patient CSV import, not a repeatable reset click. Mirrors the
// same profile-based approach as scripts/generate-sample-data.mjs, just
// smaller.
const STATES = ["Maharashtra", "Gujarat", "Uttar Pradesh", "Karnataka", "Tamil Nadu", "Rajasthan", "West Bengal", "Telangana"];
const CATEGORIES = ["Kirana Store", "Mobile Recharge Outlet", "CSC (Common Service Center)", "Electronics Store", "Medical Store", "Mobile Shop"];
const SERVICES = ["DMT", "AEPS", "UTILITY_BILL", "RECHARGE", "INSURANCE", "FASTAG"];

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}
function randInt(min: number, max: number) {
  return Math.floor(rand(min, max + 1));
}
function pick<T>(arr: T[]): T {
  return arr[randInt(0, arr.length - 1)];
}
function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

const N_MERCHANTS = 50;
const DAYS_BACK = 45;

export function buildDemoDataset(orgId: string) {
  const merchants: {
    org_id: string;
    external_id: string;
    name: string;
    category: string;
    state: string;
    city: string | null;
    status: string;
    onboarded_date: string;
  }[] = [];

  const merchantProfiles: { external_id: string; profile: string }[] = [];

  for (let i = 0; i < N_MERCHANTS; i++) {
    const externalId = `RESET-${2001 + i}`;
    const r = Math.random();
    const profile = r < 0.15 ? "declining" : r < 0.25 ? "no_utility" : r < 0.4 ? "inactive" : "normal";
    merchants.push({
      org_id: orgId,
      external_id: externalId,
      name: `Merchant #${2001 + i}`,
      category: pick(CATEGORIES),
      state: pick(STATES),
      city: null,
      status: "active",
      onboarded_date: daysAgo(randInt(60, 400)),
    });
    merchantProfiles.push({ external_id: externalId, profile });
  }

  const transactions: {
    org_id: string;
    merchant_external_id: string;
    service_code: string;
    amount: number;
    commission: number;
    status: string;
    txn_date: string;
  }[] = [];

  for (const { external_id, profile } of merchantProfiles) {
    const inactiveFrom = profile === "inactive" ? randInt(15, 35) : 0;
    for (let d = DAYS_BACK; d >= 0; d--) {
      if (d < inactiveFrom) break;
      if (Math.random() > 0.5) continue;

      const isRecent = d <= 20;
      let dmtMult = 1;
      if (profile === "declining" && isRecent) dmtMult = rand(0.2, 0.5);
      const amount = Math.round(rand(500, 4000) * dmtMult);
      transactions.push({
        org_id: orgId,
        merchant_external_id: external_id,
        service_code: "DMT",
        amount,
        commission: Math.round(amount * 0.006),
        status: Math.random() < 0.05 ? "failed" : "success",
        txn_date: daysAgo(d),
      });

      if (Math.random() < 0.3) {
        const svc = profile === "no_utility" ? pick(SERVICES.filter((s) => s !== "DMT" && s !== "UTILITY_BILL")) : pick(SERVICES.filter((s) => s !== "DMT"));
        const svcAmount = Math.round(rand(300, 2000));
        transactions.push({
          org_id: orgId,
          merchant_external_id: external_id,
          service_code: svc,
          amount: svcAmount,
          commission: Math.round(svcAmount * 0.01),
          status: "success",
          txn_date: daysAgo(d),
        });
      }
    }
  }

  return { merchants, transactions };
}

export async function resetDemoData(sb: SupabaseClient, orgId: string): Promise<{ merchants: number; transactions: number; opportunities: number; riskAlerts: number }> {
  // Each delete is independently scoped by org_id (not relying on cascade
  // ordering), so they're safe to run concurrently.
  const deletes = await Promise.all(
    ["campaigns", "reconciliation_results", "provider_settlements", "risk_alerts", "opportunities", "transactions", "merchants"].map((table) =>
      sb.from(table).delete().eq("org_id", orgId)
    )
  );
  const deleteErr = deletes.find((r) => r.error);
  if (deleteErr?.error) throw deleteErr.error;

  const { merchants, transactions } = buildDemoDataset(orgId);

  const { error: mErr } = await sb.from("merchants").insert(merchants);
  if (mErr) throw mErr;

  const { data: inserted, error: fetchErr } = await sb.from("merchants").select("id, external_id").eq("org_id", orgId);
  if (fetchErr) throw fetchErr;
  const idByExternal = new Map((inserted || []).map((m) => [m.external_id, m.id]));

  const txnRows = transactions
    .map((t) => {
      const merchantId = idByExternal.get(t.merchant_external_id);
      if (!merchantId) return null;
      return {
        org_id: t.org_id,
        merchant_id: merchantId,
        service_code: t.service_code,
        amount: t.amount,
        commission: t.commission,
        status: t.status,
        txn_date: t.txn_date,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  const CHUNK = 1000;
  for (let i = 0; i < txnRows.length; i += CHUNK) {
    const { error } = await sb.from("transactions").insert(txnRows.slice(i, i + CHUNK));
    if (error) throw error;
  }

  const [opportunities, riskAlerts] = await Promise.all([runOpportunityEngine(sb, orgId), runRiskEngine(sb, orgId)]);

  // Reconciliation is deliberately left out of the automatic reset — it's
  // independent of merchants/transactions and would add several more
  // sequential round-trips to a path that needs to stay fast and reliable
  // for repeated demos. Trigger it separately from the Reconciliation page.

  return { merchants: merchants.length, transactions: txnRows.length, opportunities, riskAlerts };
}
