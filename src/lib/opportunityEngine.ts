import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getServiceGapMerchants,
  getReactivationCandidates,
  getUpsellCandidates,
  getCreditCandidates,
  getPartnerGapSegments,
  fmtMoney,
} from "@/lib/analytics";
import { serviceLabel, COMMISSION_RATE } from "@/lib/services";
import type { OpportunityType } from "@/lib/types";

type OpportunityInsert = {
  org_id: string;
  merchant_id: string | null;
  type: OpportunityType;
  title: string;
  rationale: string;
  estimated_value_low: number | null;
  estimated_value_high: number | null;
  region: string | null;
  merchant_count: number | null;
};

const CROSS_SELL_PAIRS: [string, string][] = [
  ["DMT", "UTILITY_BILL"],
  ["AEPS", "INSURANCE"],
  ["RECHARGE", "FASTAG"],
  ["DMT", "CREDIT_CARD_REFERRAL"],
];

const PARTNER_SERVICES = [
  "INSURANCE",
  "FASTAG",
  "FOREX",
  "TRAVEL_BOOKING",
  "LENDING_REFERRAL",
  "CREDIT_CARD_REFERRAL",
];

// Rule-based opportunity generation — every row here is derived from a real
// query against the org's transaction data (see src/lib/analytics.ts), not a
// hardcoded example. Re-running replaces all currently "open" opportunities;
// anything a user has already actioned or dismissed is left untouched.
export async function runOpportunityEngine(sb: SupabaseClient, orgId: string): Promise<number> {
  await sb.from("opportunities").delete().eq("org_id", orgId).eq("status", "open");

  const rows: OpportunityInsert[] = [];

  // All of the below are independent reads — fire them concurrently rather
  // than one round-trip at a time (matters for the Reset Demo Data path,
  // which needs to stay well inside a serverless function's time budget).
  const [crossSellResults, reactivation, upsell, credit, partnerResults] = await Promise.all([
    Promise.all(CROSS_SELL_PAIRS.map(([have, missing]) => getServiceGapMerchants(sb, have, missing, 90, 3000))),
    getReactivationCandidates(sb, 14, 3000, 100),
    getUpsellCandidates(sb, 30, 15),
    getCreditCandidates(sb, 15),
    Promise.all(PARTNER_SERVICES.map((svc) => getPartnerGapSegments(sb, svc))),
  ]);

  CROSS_SELL_PAIRS.forEach(([have, missing], i) => {
    const candidates = crossSellResults[i];
    for (const c of candidates.slice(0, 8)) {
      const rate = COMMISSION_RATE[missing] ?? 0.02;
      rows.push({
        org_id: orgId,
        merchant_id: c.merchant_id,
        type: "cross_sell",
        title: `Introduce ${serviceLabel(missing)} to ${c.name}`,
        rationale: `${c.name} (${c.category}, ${c.state}) processed ${fmtMoney(
          c.have_service_volume
        )} in ${serviceLabel(have)} over the last 90 days but has never transacted in ${serviceLabel(
          missing
        )}. Merchants with this usage pattern typically convert well on ${serviceLabel(missing)}.`,
        estimated_value_low: Math.round(c.have_service_volume * rate * 0.15),
        estimated_value_high: Math.round(c.have_service_volume * rate * 0.4),
        region: c.state,
        merchant_count: null,
      });
    }
  });

  for (const c of reactivation.slice(0, 40)) {
    rows.push({
      org_id: orgId,
      merchant_id: c.merchant_id,
      type: "reactivation",
      title: `Reactivate ${c.name}`,
      rationale: `${c.name} (${c.category}, ${c.state}) has had no transactions in ${c.days_inactive} days, despite a lifetime processed volume of ${fmtMoney(
        c.lifetime_volume
      )} and a historical average of ${fmtMoney(c.avg_monthly_commission)}/month in commission.`,
      estimated_value_low: Math.round(c.avg_monthly_commission * 0.4),
      estimated_value_high: Math.round(c.avg_monthly_commission * 0.8),
      region: c.state,
      merchant_count: null,
    });
  }

  for (const c of upsell) {
    rows.push({
      org_id: orgId,
      merchant_id: c.merchant_id,
      type: "upsell",
      title: `Offer a premium tier to ${c.name}`,
      rationale: `${c.name} (${c.category}, ${c.state}) processed ${fmtMoney(
        c.recent_volume
      )} in the last 30 days, placing it in the top 10% of the network by volume. Consider a higher float limit, dedicated RM, or premium commission slab.`,
      estimated_value_low: Math.round(c.recent_volume * 0.01),
      estimated_value_high: Math.round(c.recent_volume * 0.03),
      region: c.state,
      merchant_count: null,
    });
  }

  for (const c of credit) {
    rows.push({
      org_id: orgId,
      merchant_id: c.merchant_id,
      type: "credit",
      title: `Working-capital credit line for ${c.name}`,
      rationale: `${c.name} (${c.category}, ${c.state}) has sustained an average of ${fmtMoney(
        c.avg_monthly_volume
      )}/month across ${c.active_months} of the last 6 months with low variance — a strong underwriting signal for a merchant cash-advance or working-capital product.`,
      estimated_value_low: null,
      estimated_value_high: null,
      region: c.state,
      merchant_count: null,
    });
  }

  PARTNER_SERVICES.forEach((svc, i) => {
    const segments = partnerResults[i];
    for (const seg of segments.slice(0, 2)) {
      rows.push({
        org_id: orgId,
        merchant_id: null,
        type: "partner",
        title: `${serviceLabel(svc)} partner opportunity in ${seg.state}`,
        rationale: `${seg.eligible_merchants} of ${seg.total_merchants} merchants in ${seg.state} (${seg.penetration_pct}% current penetration) have never transacted in ${serviceLabel(
          svc
        )} — a candidate region for a distribution partnership with a ${serviceLabel(svc)} provider.`,
        estimated_value_low: null,
        estimated_value_high: null,
        region: seg.state,
        merchant_count: seg.eligible_merchants,
      });
    }
  });

  if (rows.length === 0) return 0;
  const { error } = await sb.from("opportunities").insert(rows);
  if (error) throw error;
  return rows.length;
}
