import type { SupabaseClient } from "@supabase/supabase-js";
import type { AgentContext, AgentResult } from "./types";
import * as A from "@/lib/analytics";
import { serviceLabel } from "@/lib/services";

export async function topMerchantsToContact(sb: SupabaseClient, ctx: AgentContext, limit = 20): Promise<AgentResult> {
  const reactivation = await A.getReactivationCandidates(sb, 14, 1000, 200);
  const top = reactivation.slice(0, limit);

  if (top.length === 0) {
    return {
      agent: "growth",
      reply: "No inactive merchants meet the reactivation threshold right now — the network looks healthy.",
      context: ctx,
    };
  }

  const lines = [
    `Top ${top.length} merchant${top.length === 1 ? "" : "s"} to contact for reactivation, ranked by lifetime value:`,
    ...top.map(
      (m, i) =>
        `${i + 1}. ${m.name} — ${m.state}, ${m.category} — inactive ${m.days_inactive}d, lifetime ${A.fmtMoney(
          m.lifetime_volume
        )}, ~${A.fmtMoney(m.avg_monthly_commission)}/mo commission historically`
    ),
  ];

  return {
    agent: "growth",
    reply: lines.join("\n"),
    data: { merchants: top },
    context: {
      ...ctx,
      lastMerchantIds: top.map((m) => m.merchant_id),
      lastListLabel: `top ${top.length} merchants to contact for reactivation`,
      lastCampaignObjective: "reactivation",
    },
  };
}

export async function inactiveList(sb: SupabaseClient, ctx: AgentContext): Promise<AgentResult> {
  const inactive = await A.getInactiveMerchants(sb, 14);
  const top = inactive.slice(0, 10);
  const lines = [
    `${inactive.length} merchant${inactive.length === 1 ? "" : "s"} have been inactive for more than 14 days.`,
    ...(top.length > 0
      ? ["Top by lifetime value:", ...top.map((m, i) => `${i + 1}. ${m.name} — ${m.state} — inactive ${m.days_inactive}d, lifetime ${A.fmtMoney(m.lifetime_volume)}`)]
      : []),
  ];
  return {
    agent: "growth",
    reply: lines.join("\n"),
    data: { inactive },
    context: { ...ctx, lastMerchantIds: inactive.slice(0, 20).map((m) => m.merchant_id), lastListLabel: "inactive merchants", lastCampaignObjective: "reactivation" },
  };
}

export async function explainMerchant(sb: SupabaseClient, ctx: AgentContext, ref: string): Promise<AgentResult> {
  const merchant = await A.findMerchantByRef(sb, ref);
  if (!merchant) {
    return {
      agent: "growth",
      reply: `I couldn't find a merchant matching "${ref}". Try their name or ID exactly as it appears in Merchants.`,
      context: ctx,
    };
  }

  const [trend, services, inactive] = await Promise.all([
    A.getMerchantTrend(sb, merchant.id, 6),
    A.getMerchantServiceSummary(sb, merchant.id),
    A.getInactiveMerchants(sb, 14),
  ]);

  const inactiveRow = inactive.find((m) => m.merchant_id === merchant.id);
  const nonZeroMonths = trend.filter((t) => t.volume > 0);
  const lastMonth = trend[trend.length - 1];
  const prevMonth = trend[trend.length - 2];
  const momChange = prevMonth && prevMonth.volume > 0 ? ((lastMonth.volume - prevMonth.volume) / prevMonth.volume) * 100 : null;
  const topService = [...services].sort((a, b) => b.volume - a.volume)[0];

  const lines: string[] = [`${merchant.name} (${merchant.category}, ${merchant.state}):`];

  if (inactiveRow) {
    lines.push(`• Inactive for ${inactiveRow.days_inactive} days, despite a lifetime volume of ${A.fmtMoney(inactiveRow.lifetime_volume)}.`);
  } else if (momChange !== null) {
    lines.push(`• Volume is ${momChange >= 0 ? "up" : "down"} ${Math.abs(momChange).toFixed(1)}% vs. the prior month (${A.fmtMoney(lastMonth.volume)} last month).`);
  }

  if (topService) {
    lines.push(`• Primary service: ${serviceLabel(topService.service_code)} — ${A.fmtMoney(topService.volume)} lifetime, ${topService.txn_count} transactions.`);
  }

  const servicesUsed = new Set(services.filter((s) => s.txn_count > 0).map((s) => s.service_code));
  const missing = ["DMT", "UTILITY_BILL", "AEPS", "INSURANCE", "FASTAG"].filter((s) => !servicesUsed.has(s));
  if (missing.length > 0) {
    lines.push(`• Has never used: ${missing.map(serviceLabel).join(", ")}.`);
  }

  lines.push(`• Active in ${nonZeroMonths.length} of the last ${trend.length} months.`);
  lines.push(`• Risk score: ${merchant.risk_score}.`);

  return {
    agent: "growth",
    reply: lines.join("\n"),
    data: { merchant, trend, services },
    context: { ...ctx, lastMerchantId: merchant.id, lastMerchantIds: [merchant.id], lastListLabel: merchant.name },
  };
}

export async function createCampaign(sb: SupabaseClient, orgId: string, userId: string | null, ctx: AgentContext): Promise<AgentResult> {
  const targetIds = ctx.lastMerchantIds && ctx.lastMerchantIds.length > 0 ? ctx.lastMerchantIds : [];

  if (targetIds.length === 0) {
    return {
      agent: "growth",
      reply:
        'I don\'t have a merchant list to target yet — ask something like "show me the top 20 merchants to contact" first, then I can draft a campaign for them.',
      context: ctx,
    };
  }

  const objective = ctx.lastCampaignObjective || "reactivation";
  const name = `${objective === "reactivation" ? "Reactivation" : "Growth"} campaign — ${new Date().toISOString().slice(0, 10)}`;
  const message =
    objective === "reactivation"
      ? "Hi {{merchant_name}}, we've missed you! Resume transactions this week and get priority support plus a limited-time commission boost on your next 10 transactions."
      : "Hi {{merchant_name}}, based on your recent activity you're eligible for a new service on your account — reply YES to learn more.";

  const { data: inserted, error } = await sb
    .from("campaigns")
    .insert({
      org_id: orgId,
      name,
      objective,
      channel: "sms",
      message,
      target_merchant_ids: targetIds,
      status: "draft",
      created_by: userId,
    })
    .select()
    .single();

  if (error) {
    return { agent: "growth", reply: `Couldn't create the campaign: ${error.message}`, context: ctx };
  }

  const lines = [
    `Draft campaign created: "${name}".`,
    `• Targeting ${targetIds.length} merchant${targetIds.length === 1 ? "" : "s"} (${ctx.lastListLabel || "the merchants above"}).`,
    "• Channel: SMS",
    `• Message: "${message}"`,
    "",
    "Find it in Campaigns to review, edit, or activate it.",
  ];

  return { agent: "growth", reply: lines.join("\n"), data: { campaign: inserted }, context: ctx };
}

export async function opportunitiesSummary(sb: SupabaseClient, orgId: string, ctx: AgentContext): Promise<AgentResult> {
  const { data: opps } = await sb.from("opportunities").select("type").eq("org_id", orgId).eq("status", "open");
  const counts: Record<string, number> = {};
  (opps || []).forEach((o) => {
    counts[o.type] = (counts[o.type] || 0) + 1;
  });
  const labels: Record<string, string> = {
    cross_sell: "Cross-sell",
    reactivation: "Reactivation",
    upsell: "Upsell",
    credit: "Credit",
    partner: "Partner",
  };
  const lines = [
    `${(opps || []).length} open opportunit${(opps || []).length === 1 ? "y" : "ies"}:`,
    ...Object.entries(counts).map(([k, v]) => `• ${labels[k] || k}: ${v}`),
  ];
  if ((opps || []).length === 0) lines.push("Run the Opportunity Engine from Import Data or Settings to generate some.");
  return { agent: "growth", reply: lines.join("\n"), data: { counts }, context: ctx };
}
