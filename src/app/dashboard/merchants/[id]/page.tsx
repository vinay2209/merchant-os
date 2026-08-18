import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/StatusBadge";
import { MerchantTrendChart } from "@/components/MerchantTrendChart";
import { MerchantTimeline } from "@/components/MerchantTimeline";
import * as A from "@/lib/analytics";
import { serviceLabel } from "@/lib/services";
import { computeChurnScore } from "@/lib/churn";
import { buildMerchantTimeline } from "@/lib/timeline";
import { createCampaignForMerchant } from "../actions";
import { ArrowLeft, Megaphone } from "lucide-react";

export default async function MerchantDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: merchant } = await supabase.from("merchants").select("*").eq("id", id).single();
  if (!merchant) notFound();

  const [trend, services, opportunities, riskAlerts, churnInputRows, campaignsForMerchant, reconciliationIssues] = await Promise.all([
    A.getMerchantTrend(supabase, id, 6),
    A.getMerchantServiceSummary(supabase, id),
    supabase.from("opportunities").select("*").eq("merchant_id", id).order("created_at", { ascending: false }),
    supabase.from("risk_alerts").select("*").eq("merchant_id", id).order("detected_at", { ascending: false }),
    A.getMerchantChurnInputs(supabase, id),
    supabase.from("campaigns").select("created_at, name, status").contains("target_merchant_ids", [id]),
    supabase.from("reconciliation_results").select("id", { count: "exact", head: true }).eq("merchant_id", id).eq("status", "open"),
  ]);

  const lifetimeVolume = services.reduce((s, v) => s + v.volume, 0);
  const lifetimeCommission = services.reduce((s, v) => s + v.commission, 0);
  const lastTxnDate = services.reduce<string | null>((latest, s) => {
    if (!s.last_txn_date) return latest;
    return !latest || s.last_txn_date > latest ? s.last_txn_date : latest;
  }, null);

  const churnInput = churnInputRows[0];
  const churn = churnInput
    ? computeChurnScore({
        daysSinceLastTxn: churnInput.days_since_last_txn,
        cur30dVolume: churnInput.cur_30d_volume,
        prev30dVolume: churnInput.prev_30d_volume,
        topServiceShare: churnInput.top_service_share,
      })
    : null;

  const isAtRisk = merchant.status === "inactive" || (churn && churn.label !== "Low");
  const existingReactivationCampaign = (campaignsForMerchant.data || []).some((c) => c.name.startsWith("Reactivation"));

  const timelineEvents = buildMerchantTimeline(
    merchant.onboarded_date,
    trend,
    campaignsForMerchant.data || [],
    lastTxnDate,
    merchant.status === "inactive" || (churnInput ? churnInput.days_since_last_txn > 14 : false)
  );

  return (
    <div>
      <Link href="/dashboard/merchants" className="mb-4 flex items-center gap-1 text-sm text-neutral-500 hover:text-brand">
        <ArrowLeft size={14} />
        Back to merchants
      </Link>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold">{merchant.name}</h1>
          <p className="text-sm text-neutral-500">
            {merchant.category} · {merchant.state}
            {merchant.city ? `, ${merchant.city}` : ""} · {merchant.external_id}
          </p>
        </div>
        <StatusBadge status={merchant.status} />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
          <div className="text-xs uppercase text-neutral-500">Lifetime volume</div>
          <div className="mt-1 text-xl font-semibold">{A.fmtMoney(lifetimeVolume)}</div>
        </div>
        <div className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
          <div className="text-xs uppercase text-neutral-500">Lifetime commission</div>
          <div className="mt-1 text-xl font-semibold">{A.fmtMoney(lifetimeCommission)}</div>
        </div>
        <div className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
          <div className="text-xs uppercase text-neutral-500">Last transaction</div>
          <div className="mt-1 text-xl font-semibold">{lastTxnDate || "Never"}</div>
        </div>
        <div className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
          <div className="text-xs uppercase text-neutral-500">Risk score</div>
          <div className="mt-1 flex items-center gap-2 text-xl font-semibold">
            {Number(merchant.risk_score).toFixed(0)}
            {churn && <StatusBadge status={churn.label.toLowerCase()} />}
          </div>
        </div>
      </div>

      {isAtRisk && churn && (
        <div className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-medium text-amber-900 dark:text-amber-200">
                Merchant Action Center
              </h2>
              <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
                {merchant.name} is flagged <strong>{churn.label.toLowerCase()} risk</strong> ({churn.score}/100). Top factor:{" "}
                {churn.factors.slice().sort((a, b) => b.value * b.weight - a.value * a.weight)[0].detail}
              </p>
              <ul className="mt-2 space-y-0.5 text-xs text-amber-700 dark:text-amber-400">
                {churn.factors.map((f) => (
                  <li key={f.label}>
                    • {f.label} ({Math.round(f.weight * 100)}% weight): {f.detail}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
                This score is a deterministic demo heuristic (recency + volume trend + service concentration) — not a
                production credit or fraud model.
              </p>
            </div>
            {!existingReactivationCampaign ? (
              <form action={createCampaignForMerchant.bind(null, id, merchant.name)}>
                <button
                  type="submit"
                  className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-brand px-3 py-2 text-xs font-medium text-white hover:bg-brand-dark"
                >
                  <Megaphone size={13} />
                  Create Reactivation Campaign
                </button>
              </form>
            ) : (
              <Link href="/dashboard/campaigns" className="shrink-0 whitespace-nowrap text-xs font-medium text-brand hover:underline">
                View campaign →
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="mt-6 rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <h2 className="mb-2 text-sm font-medium">Monthly volume (last 6 months)</h2>
        <MerchantTrendChart data={trend} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
            <h2 className="border-b border-neutral-200 px-4 py-3 text-sm font-medium dark:border-neutral-800">Service usage</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-100 text-left text-xs uppercase text-neutral-500 dark:border-neutral-900">
                  <th className="px-4 py-2 font-medium">Service</th>
                  <th className="px-4 py-2 text-right font-medium">Volume</th>
                  <th className="px-4 py-2 text-right font-medium">Txns</th>
                </tr>
              </thead>
              <tbody>
                {services.filter((s) => s.txn_count > 0).map((s) => (
                  <tr key={s.service_code} className="border-b border-neutral-50 last:border-0 dark:border-neutral-900">
                    <td className="px-4 py-2">{serviceLabel(s.service_code)}</td>
                    <td className="px-4 py-2 text-right">{A.fmtMoney(s.volume)}</td>
                    <td className="px-4 py-2 text-right text-neutral-500">{s.txn_count}</td>
                  </tr>
                ))}
                {services.filter((s) => s.txn_count > 0).length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-neutral-500">
                      No transactions recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
            <h2 className="border-b border-neutral-200 px-4 py-3 text-sm font-medium dark:border-neutral-800">Timeline</h2>
            <MerchantTimeline events={timelineEvents} />
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
            <h2 className="border-b border-neutral-200 px-4 py-3 text-sm font-medium dark:border-neutral-800">Opportunities</h2>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-900">
              {(opportunities.data || []).length === 0 && <p className="px-4 py-4 text-sm text-neutral-500">None for this merchant.</p>}
              {(opportunities.data || []).map((o) => (
                <div key={o.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">{o.title}</p>
                    <StatusBadge status={o.type} />
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">{o.rationale}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
            <h2 className="border-b border-neutral-200 px-4 py-3 text-sm font-medium dark:border-neutral-800">Risk alerts</h2>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-900">
              {(riskAlerts.data || []).length === 0 && <p className="px-4 py-4 text-sm text-neutral-500">None for this merchant.</p>}
              {(riskAlerts.data || []).map((a) => (
                <div key={a.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium capitalize">{a.alert_type.replace(/_/g, " ")}</p>
                    <StatusBadge status={a.severity} />
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">{a.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
            <h2 className="border-b border-neutral-200 px-4 py-3 text-sm font-medium dark:border-neutral-800">Reconciliation</h2>
            <div className="px-4 py-4 text-sm text-neutral-500">
              {reconciliationIssues.count ? (
                <Link href="/dashboard/reconciliation" className="text-brand hover:underline">
                  {reconciliationIssues.count} open reconciliation issue{reconciliationIssues.count === 1 ? "" : "s"} →
                </Link>
              ) : (
                "No open reconciliation issues."
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
