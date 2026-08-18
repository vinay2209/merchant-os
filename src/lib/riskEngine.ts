import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getVolumeDropCandidates,
  getFailureSpikeCandidates,
  getVolumeSpikeCandidates,
  getSuspiciousFailureOnly,
  fmtMoney,
} from "@/lib/analytics";
import { serviceLabel } from "@/lib/services";

type RiskInsert = {
  org_id: string;
  merchant_id: string;
  alert_type: "volume_spike" | "volume_drop" | "failure_spike" | "suspicious_pattern";
  severity: "low" | "medium" | "high";
  description: string;
};

// Rule-based anomaly detection — every alert here comes from a real query
// over the org's transaction data. Re-running replaces all currently "open"
// alerts; anything already investigated or resolved is left untouched.
export async function runRiskEngine(sb: SupabaseClient, orgId: string): Promise<number> {
  await sb.from("risk_alerts").delete().eq("org_id", orgId).eq("status", "open");

  const rows: RiskInsert[] = [];

  const drops = await getVolumeDropCandidates(sb);
  for (const d of drops.slice(0, 30)) {
    rows.push({
      org_id: orgId,
      merchant_id: d.merchant_id,
      alert_type: "volume_drop",
      severity: d.drop_pct > 70 ? "high" : "medium",
      description: `${d.name}'s volume fell ${d.drop_pct}% over the last 30 days (${fmtMoney(
        d.recent_volume
      )} vs ${fmtMoney(d.prior_volume)} the prior 30 days).`,
    });
  }

  const failures = await getFailureSpikeCandidates(sb);
  for (const f of failures.slice(0, 30)) {
    rows.push({
      org_id: orgId,
      merchant_id: f.merchant_id,
      alert_type: "failure_spike",
      severity: f.failure_rate > 0.4 ? "high" : "medium",
      description: `${f.name} has a ${(f.failure_rate * 100).toFixed(0)}% transaction failure rate over the last 30 days across ${f.txn_count} transactions.`,
    });
  }

  const spikes = await getVolumeSpikeCandidates(sb);
  for (const s of spikes.slice(0, 30)) {
    rows.push({
      org_id: orgId,
      merchant_id: s.merchant_id,
      alert_type: "volume_spike",
      severity: s.multiple > 10 ? "high" : "medium",
      description: `${s.name}'s ${serviceLabel(s.service_code)} volume is running ${s.multiple}x its normal daily average (${fmtMoney(
        s.recent_daily_avg
      )}/day vs a ${fmtMoney(s.baseline_daily_avg)}/day baseline).`,
    });
  }

  const suspicious = await getSuspiciousFailureOnly(sb);
  for (const sp of suspicious.slice(0, 30)) {
    rows.push({
      org_id: orgId,
      merchant_id: sp.merchant_id,
      alert_type: "suspicious_pattern",
      severity: "high",
      description: `${sp.name} has had ${sp.txn_count} consecutive failed transactions in the last 7 days with no successful activity — possible probing or a broken integration.`,
    });
  }

  if (rows.length === 0) return 0;
  const { error } = await sb.from("risk_alerts").insert(rows);
  if (error) throw error;
  return rows.length;
}
