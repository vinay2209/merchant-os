import type { SupabaseClient } from "@supabase/supabase-js";

// Thin typed wrappers around the SQL RPCs defined in
// supabase/migrations/0001_init.sql. Every function here runs a real query
// against Postgres — nothing in this file is mocked or hardcoded.

// PostgREST serializes Postgres `numeric`/`bigint` columns as JSON strings
// (to avoid float precision loss), so every RPC response needs its numeric
// fields coerced back to real numbers before it reaches charts or math —
// otherwise arithmetic happens to auto-coerce (masking the issue) while
// anything that hands the raw value to a chart library does not.
function numifyRow<T extends Record<string, unknown>>(row: T): T {
  const out: Record<string, unknown> = { ...row };
  for (const key in out) {
    const value = out[key];
    if (typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value)) {
      out[key] = Number(value);
    }
  }
  return out as T;
}

function numifyRows<T extends Record<string, unknown>>(rows: T[] | null): T[] {
  return (rows || []).map(numifyRow);
}

export type OverviewStats = {
  total_merchants: number;
  active_merchants: number;
  inactive_14d: number;
  total_volume: number;
  total_commission: number;
  txn_count: number;
  open_opportunities: number;
  open_risk_alerts: number;
};

export async function getOverviewStats(sb: SupabaseClient, start: string, end: string) {
  const { data, error } = await sb.rpc("get_overview_stats", { p_start: start, p_end: end });
  if (error) throw error;
  return data?.[0] ? numifyRow(data[0] as OverviewStats) : null;
}

export async function getDailyVolumeSeries(sb: SupabaseClient, start: string, end: string) {
  const { data, error } = await sb.rpc("get_daily_volume_series", { p_start: start, p_end: end });
  if (error) throw error;
  return numifyRows(
    data as { day: string; volume: number; commission: number; txn_count: number; active_merchants: number }[]
  );
}

export type ServiceBreakdownRow = {
  service_code: string;
  cur_volume: number;
  prev_volume: number;
  delta: number;
  delta_pct: number | null;
  cur_txn_count: number;
};

export async function getServiceBreakdown(
  sb: SupabaseClient,
  curStart: string,
  curEnd: string,
  prevStart: string,
  prevEnd: string
) {
  const { data, error } = await sb.rpc("get_service_breakdown", {
    p_cur_start: curStart,
    p_cur_end: curEnd,
    p_prev_start: prevStart,
    p_prev_end: prevEnd,
  });
  if (error) throw error;
  return numifyRows(data as ServiceBreakdownRow[]);
}

export type StateBreakdownRow = {
  state: string;
  cur_volume: number;
  prev_volume: number;
  delta: number;
  delta_pct: number | null;
  merchant_count: number;
};

export async function getStateBreakdown(
  sb: SupabaseClient,
  curStart: string,
  curEnd: string,
  prevStart: string,
  prevEnd: string
) {
  const { data, error } = await sb.rpc("get_state_breakdown", {
    p_cur_start: curStart,
    p_cur_end: curEnd,
    p_prev_start: prevStart,
    p_prev_end: prevEnd,
  });
  if (error) throw error;
  return numifyRows(data as StateBreakdownRow[]);
}

export type InactiveMerchantRow = {
  merchant_id: string;
  name: string;
  state: string;
  category: string;
  last_txn_date: string | null;
  days_inactive: number;
  lifetime_volume: number;
};

export async function getInactiveMerchants(sb: SupabaseClient, days = 14) {
  const { data, error } = await sb.rpc("get_inactive_merchants", { p_days: days });
  if (error) throw error;
  return numifyRows(data as InactiveMerchantRow[]);
}

export async function getMerchantTrend(sb: SupabaseClient, merchantId: string, months = 6) {
  const { data, error } = await sb.rpc("get_merchant_trend", {
    p_merchant_id: merchantId,
    p_months: months,
  });
  if (error) throw error;
  return numifyRows(data as { month: string; volume: number; commission: number; txn_count: number }[]);
}

export async function getMerchantServiceSummary(sb: SupabaseClient, merchantId: string) {
  const { data, error } = await sb.rpc("get_merchant_service_summary", { p_merchant_id: merchantId });
  if (error) throw error;
  return numifyRows(
    data as { service_code: string; volume: number; commission: number; txn_count: number; last_txn_date: string }[]
  );
}

export type MerchantRankRow = {
  merchant_id: string;
  name: string;
  state: string;
  category: string;
  cur_volume: number;
  txn_count: number;
  risk_score: number;
};

export async function getMerchantRanking(sb: SupabaseClient, start: string, end: string, limit = 50) {
  const { data, error } = await sb.rpc("get_merchant_ranking", {
    p_start: start,
    p_end: end,
    p_limit: limit,
  });
  if (error) throw error;
  return numifyRows(data as MerchantRankRow[]);
}

export async function getServiceGapMerchants(
  sb: SupabaseClient,
  haveService: string,
  missingService: string,
  days = 90,
  minVolume = 3000
) {
  const { data, error } = await sb.rpc("get_service_gap_merchants", {
    p_have_service: haveService,
    p_missing_service: missingService,
    p_days: days,
    p_min_volume: minVolume,
  });
  if (error) throw error;
  return numifyRows(
    data as { merchant_id: string; name: string; state: string; category: string; have_service_volume: number }[]
  );
}

export async function getReactivationCandidates(
  sb: SupabaseClient,
  inactiveDays = 14,
  minLifetimeVolume = 3000,
  limit = 100
) {
  const { data, error } = await sb.rpc("get_reactivation_candidates", {
    p_inactive_days: inactiveDays,
    p_min_lifetime_volume: minLifetimeVolume,
    p_limit: limit,
  });
  if (error) throw error;
  return numifyRows(
    data as {
      merchant_id: string;
      name: string;
      state: string;
      category: string;
      days_inactive: number;
      lifetime_volume: number;
      avg_monthly_commission: number;
    }[]
  );
}

export async function getUpsellCandidates(sb: SupabaseClient, days = 30, limit = 15) {
  const { data, error } = await sb.rpc("get_upsell_candidates", { p_days: days, p_limit: limit });
  if (error) throw error;
  return numifyRows(
    data as { merchant_id: string; name: string; state: string; category: string; recent_volume: number }[]
  );
}

export async function getCreditCandidates(sb: SupabaseClient, limit = 15) {
  const { data, error } = await sb.rpc("get_credit_candidates", { p_limit: limit });
  if (error) throw error;
  return numifyRows(
    data as {
      merchant_id: string;
      name: string;
      state: string;
      category: string;
      avg_monthly_volume: number;
      active_months: number;
    }[]
  );
}

export async function getPartnerGapSegments(sb: SupabaseClient, serviceCode: string) {
  const { data, error } = await sb.rpc("get_partner_gap_segments", { p_service_code: serviceCode });
  if (error) throw error;
  return numifyRows(
    data as {
      state: string;
      total_merchants: number;
      using_merchants: number;
      penetration_pct: number;
      eligible_merchants: number;
    }[]
  );
}

export async function getVolumeDropCandidates(sb: SupabaseClient) {
  const { data, error } = await sb.rpc("get_volume_drop_candidates", {});
  if (error) throw error;
  return numifyRows(
    data as { merchant_id: string; name: string; recent_volume: number; prior_volume: number; drop_pct: number }[]
  );
}

export async function getFailureSpikeCandidates(sb: SupabaseClient) {
  const { data, error } = await sb.rpc("get_failure_spike_candidates", {});
  if (error) throw error;
  return numifyRows(data as { merchant_id: string; name: string; txn_count: number; failure_rate: number }[]);
}

export async function getVolumeSpikeCandidates(sb: SupabaseClient) {
  const { data, error } = await sb.rpc("get_volume_spike_candidates", {});
  if (error) throw error;
  return numifyRows(
    data as {
      merchant_id: string;
      name: string;
      service_code: string;
      recent_daily_avg: number;
      baseline_daily_avg: number;
      multiple: number;
    }[]
  );
}

export async function getSuspiciousFailureOnly(sb: SupabaseClient) {
  const { data, error } = await sb.rpc("get_suspicious_failure_only", {});
  if (error) throw error;
  return numifyRows(data as { merchant_id: string; name: string; txn_count: number }[]);
}

export async function getMerchantPeriodDeltas(
  sb: SupabaseClient,
  curStart: string,
  curEnd: string,
  prevStart: string,
  prevEnd: string
) {
  const { data, error } = await sb.rpc("get_merchant_period_deltas", {
    p_cur_start: curStart,
    p_cur_end: curEnd,
    p_prev_start: prevStart,
    p_prev_end: prevEnd,
  });
  if (error) throw error;
  return numifyRows(
    data as { merchant_id: string; name: string; state: string; cur_volume: number; prev_volume: number; delta: number }[]
  );
}

export async function findMerchantByRef(sb: SupabaseClient, ref: string) {
  // PostgREST's .or() filter syntax treats "," and "()" as structural
  // (condition separators / grouping), so a raw user-typed ref could inject
  // extra filter clauses. Strip anything but the characters real merchant
  // names/IDs actually use before interpolating.
  const cleaned = ref
    .trim()
    .replace(/[^a-zA-Z0-9 #\-_]/g, "")
    .slice(0, 100);
  if (!cleaned) return null;
  const { data, error } = await sb
    .from("merchants")
    .select("id, name, state, category, status, risk_score, onboarded_date, external_id")
    .or(`name.ilike.%${cleaned}%,external_id.ilike.%${cleaned}%`)
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? numifyRow(data) : null;
}

export async function getMerchantsTotalAvgMonthlyCommission(sb: SupabaseClient, merchantIds: string[]) {
  if (merchantIds.length === 0) return 0;
  const { data, error } = await sb.rpc("get_merchants_total_avg_monthly_commission", {
    p_merchant_ids: merchantIds,
  });
  if (error) throw error;
  return Number(data) || 0;
}

export async function getReconciliationSummary(sb: SupabaseClient) {
  const { data, error } = await sb.rpc("get_reconciliation_summary", {});
  if (error) throw error;
  return numifyRows(data as { match_status: string; count: number }[]);
}

export async function getMerchantChurnInputs(sb: SupabaseClient, merchantId?: string) {
  const { data, error } = await sb.rpc("get_merchant_churn_inputs", { p_merchant_id: merchantId ?? null });
  if (error) throw error;
  return numifyRows(
    data as {
      merchant_id: string;
      days_since_last_txn: number;
      cur_30d_volume: number;
      prev_30d_volume: number;
      top_service_share: number;
    }[]
  );
}

export async function getTransactionAmountOutliers(sb: SupabaseClient, days = 30, zThreshold = 3) {
  const { data, error } = await sb.rpc("get_transaction_amount_outliers", {
    p_days: days,
    p_z_threshold: zThreshold,
  });
  if (error) throw error;
  return numifyRows(
    data as {
      transaction_id: string;
      merchant_id: string;
      name: string;
      service_code: string;
      amount: number;
      mean_amount: number;
      stddev_amount: number;
      zscore: number;
      txn_date: string;
    }[]
  );
}

export function fmtMoney(n: number) {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${Math.round(n)}`;
}

export function dateNDaysAgo(n: number, from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}
