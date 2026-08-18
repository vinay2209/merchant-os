import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StatusSelect } from "@/components/StatusSelect";
import { StatusBadge } from "@/components/StatusBadge";
import { updateRiskAlertStatus } from "./actions";

export default async function RiskPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const supabase = await createClient();

  const { data: alerts } = await supabase
    .from("risk_alerts")
    .select("*, merchants(name, state)")
    .eq("status", status || "open")
    .order("severity", { ascending: false })
    .order("detected_at", { ascending: false })
    .limit(200);

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Risk Alerts</h1>
          <p className="text-sm text-neutral-500">
            Detected by the Risk Agent from real transaction anomalies — volume drops, failure spikes, sudden spikes,
            and suspicious patterns.
          </p>
        </div>
        <Link href="/dashboard/import" className="text-sm font-medium text-brand hover:underline">
          Re-run engine →
        </Link>
      </div>

      <div className="mt-4 flex gap-1.5">
        {["open", "investigating", "resolved"].map((s) => (
          <Link
            key={s}
            href={`/dashboard/risk?status=${s}`}
            className={`rounded-full border px-3 py-1.5 text-xs capitalize ${
              (status || "open") === s ? "border-brand bg-brand/10 text-brand" : "border-neutral-300 text-neutral-600 dark:border-neutral-700 dark:text-neutral-400"
            }`}
          >
            {s}
          </Link>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {(alerts || []).length === 0 && (
          <div className="rounded-lg border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500 dark:border-neutral-800">
            No alerts here. Import data and run the Risk Engine from the Import Data page.
          </div>
        )}
        {(alerts || []).map((a) => (
          <div key={a.id} className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={a.severity} />
                  <span className="text-xs font-medium capitalize text-neutral-500">{a.alert_type.replace(/_/g, " ")}</span>
                  {a.merchants && (
                    <Link href={`/dashboard/merchants/${a.merchant_id}`} className="text-xs font-medium text-brand hover:underline">
                      {(a.merchants as { name: string }).name}
                    </Link>
                  )}
                </div>
                <p className="mt-1.5 text-sm">{a.description}</p>
                <p className="mt-1 text-xs text-neutral-400">Detected {new Date(a.detected_at).toLocaleString()}</p>
              </div>
              <StatusSelect current={a.status} options={["open", "investigating", "resolved"]} onChange={updateRiskAlertStatus.bind(null, a.id)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
