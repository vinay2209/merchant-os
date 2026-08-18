import Link from "next/link";

export function KpiCard({
  label,
  value,
  sub,
  whyQuestion,
}: {
  label: string;
  value: string;
  sub?: string;
  /** If set, renders a "Why?" link that deep-links into Agent Chat with this
   * question pre-filled and auto-sent — the Explainable KPI affordance. */
  whyQuestion?: string;
}) {
  return (
    <div className="relative rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-medium uppercase tracking-wide text-neutral-500">{label}</div>
        {whyQuestion && (
          <Link
            href={`/dashboard/agents?q=${encodeURIComponent(whyQuestion)}`}
            className="shrink-0 rounded-full border border-neutral-200 px-1.5 py-0.5 text-[10px] font-medium text-neutral-500 hover:border-brand hover:text-brand dark:border-neutral-700"
            title="Ask the Analyst Agent why"
          >
            Why?
          </Link>
        )}
      </div>
      <div className="mt-2 text-2xl font-semibold">{value}</div>
      {sub && <div className="mt-1 text-xs text-neutral-500">{sub}</div>}
    </div>
  );
}
