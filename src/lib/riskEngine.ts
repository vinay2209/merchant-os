import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getVolumeDropCandidates,
  getFailureSpikeCandidates,
  getVolumeSpikeCandidates,
  getSuspiciousFailureOnly,
  getTransactionAmountOutliers,
  getMerchantChurnInputs,
  fmtMoney,
} from "@/lib/analytics";
import { serviceLabel } from "@/lib/services";
import { computeChurnScore } from "@/lib/churn";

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

  // These five queries are independent reads — run them concurrently rather
  // than one round-trip at a time (matters for the Reset Demo Data path,
  // which needs to stay well inside a serverless function's time budget).
  const [drops, failures, spikes, suspicious, outliers] = await Promise.all([
    getVolumeDropCandidates(sb),
    getFailureSpikeCandidates(sb),
    getVolumeSpikeCandidates(sb),
    getSuspiciousFailureOnly(sb),
    getTransactionAmountOutliers(sb, 30, 3),
  ]);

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

  for (const f of failures.slice(0, 30)) {
    rows.push({
      org_id: orgId,
      merchant_id: f.merchant_id,
      alert_type: "failure_spike",
      severity: f.failure_rate > 0.4 ? "high" : "medium",
      description: `${f.name} has a ${(f.failure_rate * 100).toFixed(0)}% transaction failure rate over the last 30 days across ${f.txn_count} transactions.`,
    });
  }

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

  for (const sp of suspicious.slice(0, 30)) {
    rows.push({
      org_id: orgId,
      merchant_id: sp.merchant_id,
      alert_type: "suspicious_pattern",
      severity: "high",
      description: `${sp.name} has had ${sp.txn_count} consecutive failed transactions in the last 7 days with no successful activity — possible probing or a broken integration.`,
    });
  }

  // Statistical outliers — a per-transaction z-score check, distinct from
  // the aggregate daily-volume-spike rule above (that one looks at a
  // merchant+service's daily total; this looks at single transaction sizes).
  for (const o of outliers.slice(0, 20)) {
    rows.push({
      org_id: orgId,
      merchant_id: o.merchant_id,
      alert_type: "suspicious_pattern",
      severity: Math.abs(o.zscore) > 5 ? "high" : "medium",
      description: `${o.name}'s ${serviceLabel(o.service_code)} transaction of ${fmtMoney(o.amount)} on ${o.txn_date} is a statistical outlier (z-score ${o.zscore}, vs. a typical ${fmtMoney(o.mean_amount)} ± ${fmtMoney(o.stddev_amount)}).`,
    });
  }

  if (rows.length > 0) {
    const { error } = await sb.from("risk_alerts").insert(rows);
    if (error) throw error;
  }

  await rescoreChurnRisk(sb);

  return rows.length;
}

// Recomputes the deterministic churn/risk score (src/lib/churn.ts) for every
// merchant in the org and persists it to merchants.risk_score, so it stays
// fresh alongside the rest of the Risk Engine's output.
export async function rescoreChurnRisk(sb: SupabaseClient): Promise<void> {
  const inputs = await getMerchantChurnInputs(sb);
  const CHUNK = 20; // avoid opening hundreds of concurrent connections against the free-tier pooler
  for (let i = 0; i < inputs.length; i += CHUNK) {
    const chunk = inputs.slice(i, i + CHUNK);
    await Promise.all(
      chunk.map((m) => {
        const { score } = computeChurnScore({
          daysSinceLastTxn: m.days_since_last_txn,
          cur30dVolume: m.cur_30d_volume,
          prev30dVolume: m.prev_30d_volume,
          topServiceShare: m.top_service_share,
        });
        return sb.from("merchants").update({ risk_score: score }).eq("id", m.merchant_id);
      })
    );
  }
}
