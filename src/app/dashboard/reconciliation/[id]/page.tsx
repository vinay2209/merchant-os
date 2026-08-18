import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/StatusBadge";
import { StatusSelect } from "@/components/StatusSelect";
import { fmtMoney } from "@/lib/analytics";
import { updateReconciliationStatus } from "../actions";
import { ArrowLeft } from "lucide-react";

export default async function ReconciliationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: r } = await supabase
    .from("reconciliation_results")
    .select("*, merchants(id, name, state, category)")
    .eq("id", id)
    .single();
  if (!r) notFound();

  const [txn, settlement] = await Promise.all([
    r.transaction_id ? supabase.from("transactions").select("*").eq("id", r.transaction_id).single() : Promise.resolve({ data: null }),
    r.settlement_id ? supabase.from("provider_settlements").select("*").eq("id", r.settlement_id).single() : Promise.resolve({ data: null }),
  ]);

  const merchant = r.merchants as { id: string; name: string; state: string; category: string } | null;

  return (
    <div className="max-w-2xl">
      <Link href="/dashboard/reconciliation" className="mb-4 flex items-center gap-1 text-sm text-neutral-500 hover:text-brand">
        <ArrowLeft size={14} />
        Back to reconciliation
      </Link>

      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <StatusBadge status={r.match_status} />
            {merchant && (
              <Link href={`/dashboard/merchants/${merchant.id}`} className="text-sm font-medium text-brand hover:underline">
                {merchant.name}
              </Link>
            )}
          </div>
          <h1 className="mt-1.5 text-lg font-semibold">Reconciliation item</h1>
        </div>
        <StatusSelect current={r.status} options={["open", "investigating", "resolved"]} onChange={updateReconciliationStatus.bind(null, r.id)} />
      </div>

      <div className="mt-6 rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <h2 className="text-sm font-medium">Explanation</h2>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{r.explanation}</p>
        <p className="mt-3 text-xs uppercase text-neutral-400">Recommended action</p>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{r.recommended_action}</p>
        <p className="mt-3 text-xs italic text-neutral-400">
          Synthetic demo interpretation — not a real financial-operations rule engine.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4">
        <div className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
          <div className="text-xs uppercase text-neutral-500">Internal amount</div>
          <div className="mt-1 text-lg font-semibold">{r.internal_amount !== null ? fmtMoney(r.internal_amount) : "—"}</div>
          <div className="mt-1 text-xs text-neutral-500">Status: {r.internal_status || "—"}</div>
        </div>
        <div className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
          <div className="text-xs uppercase text-neutral-500">Provider amount</div>
          <div className="mt-1 text-lg font-semibold">{r.provider_amount !== null ? fmtMoney(r.provider_amount) : "—"}</div>
          <div className="mt-1 text-xs text-neutral-500">Status: {r.provider_status || "—"}</div>
        </div>
      </div>

      {r.difference !== null && (
        <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40">
          <div className="text-xs uppercase text-amber-700 dark:text-amber-400">Difference</div>
          <div className="mt-1 text-lg font-semibold text-amber-900 dark:text-amber-200">{fmtMoney(Math.abs(r.difference))}</div>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
          <h2 className="border-b border-neutral-200 px-4 py-3 text-sm font-medium dark:border-neutral-800">Internal transaction</h2>
          {txn.data ? (
            <dl className="space-y-1 px-4 py-3 text-sm">
              <div className="flex justify-between"><dt className="text-neutral-500">ID</dt><dd className="font-mono text-xs">{txn.data.id.slice(0, 12)}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Service</dt><dd>{txn.data.service_code}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Date</dt><dd>{txn.data.txn_date}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Amount</dt><dd>{fmtMoney(txn.data.amount)}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Status</dt><dd>{txn.data.status}</dd></div>
            </dl>
          ) : (
            <p className="px-4 py-4 text-sm text-neutral-500">No internal transaction record.</p>
          )}
        </div>
        <div className="rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
          <h2 className="border-b border-neutral-200 px-4 py-3 text-sm font-medium dark:border-neutral-800">Provider settlement</h2>
          {settlement.data ? (
            <dl className="space-y-1 px-4 py-3 text-sm">
              <div className="flex justify-between"><dt className="text-neutral-500">Provider ref</dt><dd className="font-mono text-xs">{settlement.data.provider_transaction_id}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Settlement date</dt><dd>{settlement.data.settlement_date}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Amount</dt><dd>{fmtMoney(settlement.data.amount)}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Fee</dt><dd>{fmtMoney(settlement.data.fee)}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Net</dt><dd>{fmtMoney(settlement.data.net_amount)}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Status</dt><dd>{settlement.data.settlement_status}</dd></div>
            </dl>
          ) : (
            <p className="px-4 py-4 text-sm text-neutral-500">No provider settlement record.</p>
          )}
        </div>
      </div>
    </div>
  );
}
