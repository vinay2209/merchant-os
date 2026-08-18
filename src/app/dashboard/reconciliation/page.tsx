import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { KpiCard } from "@/components/KpiCard";
import { StatusBadge } from "@/components/StatusBadge";
import { RunEngineButton } from "@/components/RunEngineButton";
import * as A from "@/lib/analytics";
import { fmtMoney } from "@/lib/analytics";

const MATCH_LABELS: Record<string, string> = {
  matched: "Matched",
  amount_mismatch: "Amount mismatch",
  status_mismatch: "Status mismatch",
  missing_provider: "Missing from provider",
  missing_internal: "Missing internally",
  pending: "Pending",
  duplicate: "Duplicate",
  late_settlement: "Late settlement",
};

export default async function ReconciliationPage({
  searchParams,
}: {
  searchParams: Promise<{ match_status?: string }>;
}) {
  const { match_status } = await searchParams;
  const supabase = await createClient();

  const { count: settlementCount } = await supabase.from("provider_settlements").select("id", { count: "exact", head: true });

  const summary = settlementCount ? await A.getReconciliationSummary(supabase) : [];
  const byStatus = Object.fromEntries(summary.map((s) => [s.match_status, s.count]));

  const matched = byStatus.matched || 0;
  const mismatch = (byStatus.amount_mismatch || 0) + (byStatus.status_mismatch || 0);
  const pending = byStatus.pending || 0;
  const missing = (byStatus.missing_provider || 0) + (byStatus.missing_internal || 0);
  const duplicate = byStatus.duplicate || 0;
  const late = byStatus.late_settlement || 0;

  let query = supabase
    .from("reconciliation_results")
    .select("*, merchants(name)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (match_status) query = query.eq("match_status", match_status);
  else query = query.neq("match_status", "matched"); // default view: show what needs attention

  const { data: results } = settlementCount ? await query : { data: [] };

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Payment Reconciliation</h1>
          <p className="max-w-2xl text-sm text-neutral-500">
            Matches internal transactions against synthetic provider settlement records. Demo/synthetic data — no
            real payment provider is contacted.
          </p>
        </div>
        <RunEngineButton
          endpoint="/api/reconciliation/run"
          label={settlementCount ? "Re-run reconciliation" : "Generate settlements & reconcile"}
          resultTemplate="Generated {settlements} settlement records, produced {results} reconciliation results."
        />
      </div>

      {!settlementCount ? (
        <div className="mt-6 rounded-lg border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500 dark:border-neutral-800">
          No settlement data yet. Click &quot;Generate settlements &amp; reconcile&quot; above to create a synthetic
          provider settlement file against your imported transactions.
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <KpiCard label="Matched" value={matched.toLocaleString()} />
            <KpiCard label="Mismatch" value={mismatch.toLocaleString()} />
            <KpiCard label="Pending" value={pending.toLocaleString()} />
            <KpiCard label="Missing" value={missing.toLocaleString()} />
            <KpiCard label="Duplicate" value={duplicate.toLocaleString()} />
            <KpiCard label="Late settlement" value={late.toLocaleString()} />
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {Object.entries(MATCH_LABELS)
              .filter(([k]) => k !== "matched")
              .map(([k, label]) => (
                <Link
                  key={k}
                  href={`/dashboard/reconciliation?match_status=${k}`}
                  className={`rounded-full border px-3 py-1.5 text-xs ${
                    match_status === k ? "border-brand bg-brand/10 text-brand" : "border-neutral-300 text-neutral-600 dark:border-neutral-700 dark:text-neutral-400"
                  }`}
                >
                  {label}
                </Link>
              ))}
            <Link
              href="/dashboard/reconciliation?match_status=matched"
              className={`rounded-full border px-3 py-1.5 text-xs ${
                match_status === "matched" ? "border-brand bg-brand/10 text-brand" : "border-neutral-300 text-neutral-600 dark:border-neutral-700 dark:text-neutral-400"
              }`}
            >
              Matched
            </Link>
            {match_status && (
              <Link href="/dashboard/reconciliation" className="rounded-full border border-neutral-300 px-3 py-1.5 text-xs text-neutral-500 dark:border-neutral-700">
                Clear
              </Link>
            )}
          </div>

          <div className="mt-4 overflow-x-auto rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-100 text-left text-xs uppercase text-neutral-500 dark:border-neutral-900">
                  <th className="px-4 py-2 font-medium">Merchant</th>
                  <th className="px-4 py-2 font-medium">Match status</th>
                  <th className="px-4 py-2 text-right font-medium">Internal</th>
                  <th className="px-4 py-2 text-right font-medium">Provider</th>
                  <th className="px-4 py-2 text-right font-medium">Difference</th>
                  <th className="px-4 py-2 font-medium">Item status</th>
                </tr>
              </thead>
              <tbody>
                {(results || []).map((r) => (
                  <tr key={r.id} className="border-b border-neutral-50 last:border-0 dark:border-neutral-900">
                    <td className="px-4 py-2">
                      <Link href={`/dashboard/reconciliation/${r.id}`} className="font-medium hover:underline">
                        {(r.merchants as { name: string } | null)?.name || "—"}
                      </Link>
                    </td>
                    <td className="px-4 py-2">
                      <StatusBadge status={r.match_status} />
                    </td>
                    <td className="px-4 py-2 text-right">{r.internal_amount !== null ? fmtMoney(r.internal_amount) : "—"}</td>
                    <td className="px-4 py-2 text-right">{r.provider_amount !== null ? fmtMoney(r.provider_amount) : "—"}</td>
                    <td className="px-4 py-2 text-right">{r.difference !== null ? fmtMoney(Math.abs(r.difference)) : "—"}</td>
                    <td className="px-4 py-2">
                      <StatusBadge status={r.status} />
                    </td>
                  </tr>
                ))}
                {(results || []).length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-neutral-500">
                      Nothing in this view.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
