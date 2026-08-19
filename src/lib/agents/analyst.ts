import type { SupabaseClient } from "@supabase/supabase-js";
import type { AgentContext, AgentResult } from "./types";
import * as A from "@/lib/analytics";
import { serviceLabel } from "@/lib/services";

const CUR_DAYS = 30;

function periods() {
  const curEnd = new Date().toISOString().slice(0, 10);
  const curStart = A.dateNDaysAgo(CUR_DAYS - 1);
  const prevEnd = A.dateNDaysAgo(CUR_DAYS);
  const prevStart = A.dateNDaysAgo(CUR_DAYS * 2 - 1);
  return { curStart, curEnd, prevStart, prevEnd };
}

// "Why did merchant activity fall this month?" — the platform's flagship
// demo query. Every number below comes from a live query against the org's
// seeded/imported transaction data (see src/lib/analytics.ts).
export async function whyActivityFell(sb: SupabaseClient, ctx: AgentContext): Promise<AgentResult> {
  const { curStart, curEnd, prevStart, prevEnd } = periods();
  const [overviewCur, overviewPrev, serviceBd, stateBd, deltas, inactive, reactivation] = await Promise.all([
    A.getOverviewStats(sb, curStart, curEnd),
    A.getOverviewStats(sb, prevStart, prevEnd),
    A.getServiceBreakdown(sb, curStart, curEnd, prevStart, prevEnd),
    A.getStateBreakdown(sb, curStart, curEnd, prevStart, prevEnd),
    A.getMerchantPeriodDeltas(sb, curStart, curEnd, prevStart, prevEnd),
    A.getInactiveMerchants(sb, 14),
    A.getReactivationCandidates(sb, 14, 3000, 200),
  ]);

  const curVol = overviewCur?.total_volume ?? 0;
  const prevVol = overviewPrev?.total_volume ?? 0;
  const volChangePct = prevVol > 0 ? ((curVol - prevVol) / prevVol) * 100 : 0;

  const lines: string[] = [];

  if (prevVol === 0) {
    lines.push(
      "There isn't enough transaction history in the prior 30-day window yet for a reliable month-over-month comparison — import more history to unlock this."
    );
  } else {
    lines.push(
      `Total transaction volume is ${volChangePct >= 0 ? "up" : "down"} ${Math.abs(volChangePct).toFixed(1)}% month-over-month (${A.fmtMoney(curVol)} vs ${A.fmtMoney(prevVol)} the prior 30 days).`
    );
  }

  const decliners = deltas.filter((d) => d.delta < 0);
  const growers = deltas.filter((d) => d.delta > 0);
  const grossDecline = decliners.reduce((s, d) => s + Math.abs(d.delta), 0);
  const grossGrowth = growers.reduce((s, d) => s + d.delta, 0);
  if (decliners.length > 0 && grossDecline > 0) {
    lines.push(
      `${decliners.length} merchants had lower volume this period than last, accounting for ${A.fmtMoney(grossDecline)} in gross decline` +
        (growers.length > 0 ? ` — partly offset by ${A.fmtMoney(grossGrowth)} of growth from ${growers.length} other merchants.` : ".")
    );
  }

  const worstService = [...serviceBd].sort((a, b) => a.delta - b.delta)[0];
  if (worstService && worstService.delta < 0) {
    lines.push(
      `The biggest contributor was ${serviceLabel(worstService.service_code)}, which fell ${
        worstService.delta_pct !== null ? Math.abs(worstService.delta_pct).toFixed(1) + "%" : A.fmtMoney(Math.abs(worstService.delta))
      } (${A.fmtMoney(Math.abs(worstService.delta))}).`
    );
  }

  const decliningStates = [...stateBd].filter((s) => s.delta < 0).sort((a, b) => a.delta - b.delta).slice(0, 2);
  if (decliningStates.length > 0) {
    const totalStateDecline = stateBd.filter((s) => s.delta < 0).reduce((s, r) => s + Math.abs(r.delta), 0);
    const theseDecline = decliningStates.reduce((s, r) => s + Math.abs(r.delta), 0);
    const pct = totalStateDecline > 0 ? (theseDecline / totalStateDecline) * 100 : 0;
    const names = decliningStates.map((s) => s.state).join(" and ");
    lines.push(`${names} contributed ${pct.toFixed(0)}% of the state-level decline (${A.fmtMoney(theseDecline)} combined).`);
  }

  lines.push(`${inactive.length} merchant${inactive.length === 1 ? "" : "s"} have been inactive for more than 14 days.`);

  const highValue = reactivation.filter((r) => r.lifetime_volume >= 20000);
  const shortlist = highValue.length > 0 ? highValue : reactivation.slice(0, Math.max(1, Math.ceil(reactivation.length * 0.3)));
  lines.push(`I've identified ${shortlist.length} high-value merchant${shortlist.length === 1 ? "" : "s"} worth prioritising for reactivation.`);

  return {
    agent: "analyst",
    reply: lines.join("\n\n"),
    data: { overviewCur, overviewPrev, serviceBd, stateBd, inactiveCount: inactive.length },
    context: {
      ...ctx,
      lastMerchantIds: shortlist.slice(0, 20).map((r) => r.merchant_id),
      lastListLabel: "high-value merchants worth prioritising for reactivation",
      lastCampaignObjective: "reactivation",
    },
  };
}

export async function statePerformance(sb: SupabaseClient, ctx: AgentContext): Promise<AgentResult> {
  const { curStart, curEnd, prevStart, prevEnd } = periods();
  const stateBd = await A.getStateBreakdown(sb, curStart, curEnd, prevStart, prevEnd);
  const byVolume = [...stateBd].sort((a, b) => b.cur_volume - a.cur_volume).slice(0, 5);
  const lines = [
    "Top states by transaction volume over the last 30 days:",
    ...byVolume.map(
      (s, i) =>
        `${i + 1}. ${s.state} — ${A.fmtMoney(s.cur_volume)} across ${s.merchant_count} merchants${
          s.delta_pct !== null ? ` (${s.delta_pct >= 0 ? "+" : ""}${s.delta_pct.toFixed(1)}% MoM)` : ""
        }`
    ),
  ];
  return { agent: "analyst", reply: lines.join("\n"), data: { stateBd }, context: ctx };
}

export async function serviceGrowth(sb: SupabaseClient, ctx: AgentContext): Promise<AgentResult> {
  const { curStart, curEnd, prevStart, prevEnd } = periods();
  const serviceBd = await A.getServiceBreakdown(sb, curStart, curEnd, prevStart, prevEnd);
  const ranked = [...serviceBd].filter((s) => s.delta_pct !== null).sort((a, b) => (b.delta_pct as number) - (a.delta_pct as number));
  const growing = ranked.filter((s) => (s.delta_pct as number) > 0).slice(0, 5);
  const declining = ranked.filter((s) => (s.delta_pct as number) < 0).slice(-3).reverse();

  const lines: string[] = [];
  if (growing.length) {
    lines.push("Fastest-growing services (last 30 days vs. the prior 30):");
    lines.push(...growing.map((s) => `• ${serviceLabel(s.service_code)} — +${(s.delta_pct as number).toFixed(1)}% (${A.fmtMoney(s.cur_volume)})`));
  }
  if (declining.length) {
    lines.push("");
    lines.push("Declining services:");
    lines.push(...declining.map((s) => `• ${serviceLabel(s.service_code)} — ${(s.delta_pct as number).toFixed(1)}% (${A.fmtMoney(s.cur_volume)})`));
  }
  if (lines.length === 0) lines.push("Not enough comparison data yet to rank service growth.");
  return { agent: "analyst", reply: lines.join("\n"), data: { serviceBd }, context: ctx };
}

export async function genericOverview(sb: SupabaseClient, ctx: AgentContext): Promise<AgentResult> {
  const { curStart, curEnd, prevStart, prevEnd } = periods();
  const [cur, prev] = await Promise.all([
    A.getOverviewStats(sb, curStart, curEnd),
    A.getOverviewStats(sb, prevStart, prevEnd),
  ]);
  const changePct = prev && prev.total_volume > 0 ? (((cur?.total_volume ?? 0) - prev.total_volume) / prev.total_volume) * 100 : null;
  const lines = [
    "Here's a snapshot of the last 30 days:",
    `• ${A.fmtMoney(cur?.total_volume ?? 0)} in transaction volume across ${cur?.active_merchants ?? 0} active merchants${
      changePct !== null ? ` (${changePct >= 0 ? "+" : ""}${changePct.toFixed(1)}% MoM)` : ""
    }`,
    `• ${A.fmtMoney(cur?.total_commission ?? 0)} in commission earned`,
    `• ${cur?.open_opportunities ?? 0} open opportunities and ${cur?.open_risk_alerts ?? 0} open risk alerts`,
    "",
    'Try asking: "Why did merchant activity fall this month?", "Which states are performing best?", "Show me the top 20 merchants to contact", or "Research growth opportunities among Indian fintech companies."',
  ];
  return { agent: "analyst", reply: lines.join("\n"), data: { cur, prev }, context: ctx };
}
