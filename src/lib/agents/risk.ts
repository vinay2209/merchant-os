import type { SupabaseClient } from "@supabase/supabase-js";
import type { AgentContext, AgentResult } from "./types";
import type { RiskAlert } from "@/lib/types";

export async function riskSummary(sb: SupabaseClient, orgId: string, ctx: AgentContext): Promise<AgentResult> {
  const { data: alerts } = await sb
    .from("risk_alerts")
    .select("*")
    .eq("org_id", orgId)
    .eq("status", "open")
    .order("severity", { ascending: false });

  const rows = (alerts || []) as RiskAlert[];

  if (rows.length === 0) {
    return {
      agent: "risk",
      reply: "No open risk alerts. Run the Risk Engine from Import Data or Settings if you've imported new data recently.",
      context: ctx,
    };
  }

  const bySeverity: Record<string, number> = {};
  rows.forEach((a) => {
    bySeverity[a.severity] = (bySeverity[a.severity] || 0) + 1;
  });

  const top = rows.slice(0, 8);
  const lines = [
    `${rows.length} open risk alert${rows.length === 1 ? "" : "s"} (${bySeverity.high || 0} high, ${bySeverity.medium || 0} medium, ${bySeverity.low || 0} low severity):`,
    ...top.map((a) => `• [${a.severity.toUpperCase()}] ${a.description}`),
  ];

  return {
    agent: "risk",
    reply: lines.join("\n"),
    data: { alerts: rows },
    context: { ...ctx, lastMerchantIds: rows.map((a) => a.merchant_id), lastListLabel: "merchants with open risk alerts" },
  };
}
