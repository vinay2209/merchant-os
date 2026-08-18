import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { KpiCard } from "@/components/KpiCard";
import { VolumeChart } from "@/components/VolumeChart";
import { StatusBadge } from "@/components/StatusBadge";
import * as A from "@/lib/analytics";
import { Upload, MessageSquareText } from "lucide-react";

export default async function OverviewPage() {
  const supabase = await createClient();

  const { count: merchantCount } = await supabase.from("merchants").select("id", { count: "exact", head: true });

  if (!merchantCount) {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 p-12 text-center dark:border-neutral-800">
        <h2 className="text-lg font-semibold">No merchant data yet</h2>
        <p className="mt-1 max-w-sm text-sm text-neutral-500">
          Import your merchant network — or the bundled sample dataset — to see intelligence, opportunities and
          agents come alive.
        </p>
        <Link
          href="/dashboard/import"
          className="mt-6 flex items-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark"
        >
          <Upload size={16} />
          Import data
        </Link>
      </div>
    );
  }

  const end = new Date().toISOString().slice(0, 10);
  const start = A.dateNDaysAgo(29);
  const prevStart = A.dateNDaysAgo(59);
  const prevEnd = A.dateNDaysAgo(30);

  const [cur, prev, series, opportunities, riskAlerts] = await Promise.all([
    A.getOverviewStats(supabase, start, end),
    A.getOverviewStats(supabase, prevStart, prevEnd),
    A.getDailyVolumeSeries(supabase, start, end),
    supabase.from("opportunities").select("*").eq("status", "open").order("created_at", { ascending: false }).limit(5),
    supabase.from("risk_alerts").select("*").eq("status", "open").order("severity", { ascending: false }).limit(5),
  ]);

  const volChangePct = prev && prev.total_volume > 0 ? ((cur!.total_volume - prev.total_volume) / prev.total_volume) * 100 : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Overview</h1>
          <p className="text-sm text-neutral-500">Last 30 days across your merchant network</p>
        </div>
        <Link
          href="/dashboard/agents"
          className="flex items-center gap-2 rounded-md bg-brand px-3 py-2 text-sm font-medium text-white hover:bg-brand-dark"
        >
          <MessageSquareText size={16} />
          Ask the agents
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <KpiCard
          label="Active merchants"
          value={(cur?.active_merchants ?? 0).toLocaleString()}
          sub={`of ${cur?.total_merchants ?? 0} total`}
          whyQuestion="Why did merchant activity fall this month?"
        />
        <KpiCard
          label="Transaction volume"
          value={A.fmtMoney(cur?.total_volume ?? 0)}
          sub={volChangePct !== null ? `${volChangePct >= 0 ? "+" : ""}${volChangePct.toFixed(1)}% MoM` : undefined}
          whyQuestion="Why did merchant activity fall this month?"
        />
        <KpiCard label="Commission earned" value={A.fmtMoney(cur?.total_commission ?? 0)} whyQuestion="Which services are growing?" />
        <KpiCard label="Inactive 14d+" value={(cur?.inactive_14d ?? 0).toLocaleString()} whyQuestion="Which merchants are inactive?" />
        <KpiCard
          label="Open opportunities"
          value={(cur?.open_opportunities ?? 0).toLocaleString()}
          sub={`${cur?.open_risk_alerts ?? 0} open risk alerts`}
          whyQuestion="Show cross-sell and reactivation opportunities"
        />
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <h2 className="mb-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">Daily transaction volume</h2>
        <VolumeChart data={series} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
          <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
            <h2 className="text-sm font-medium">Latest opportunities</h2>
            <Link href="/dashboard/opportunities" className="text-xs font-medium text-neutral-500 hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-900">
            {(opportunities.data || []).length === 0 && (
              <p className="px-4 py-6 text-center text-sm text-neutral-500">
                None yet — run the Opportunity Engine from Import Data.
              </p>
            )}
            {(opportunities.data || []).map((o) => (
              <div key={o.id} className="px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">{o.title}</p>
                  <StatusBadge status={o.type} />
                </div>
                <p className="mt-1 text-xs text-neutral-500 line-clamp-2">{o.rationale}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
          <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
            <h2 className="text-sm font-medium">Latest risk alerts</h2>
            <Link href="/dashboard/risk" className="text-xs font-medium text-neutral-500 hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-900">
            {(riskAlerts.data || []).length === 0 && (
              <p className="px-4 py-6 text-center text-sm text-neutral-500">
                None yet — run the Risk Engine from Import Data.
              </p>
            )}
            {(riskAlerts.data || []).map((a) => (
              <div key={a.id} className="px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium capitalize">{a.alert_type.replace(/_/g, " ")}</p>
                  <StatusBadge status={a.severity} />
                </div>
                <p className="mt-1 text-xs text-neutral-500 line-clamp-2">{a.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
