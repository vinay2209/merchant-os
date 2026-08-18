import { BD_OPPORTUNITIES } from "@/lib/bdData";
import { Building2 } from "lucide-react";

export default function BdExplorerPage() {
  return (
    <div>
      <div className="flex items-center gap-2">
        <Building2 size={20} className="text-brand" />
        <h1 className="text-xl font-semibold">Business Development Explorer</h1>
      </div>
      <p className="mt-1 max-w-3xl text-sm text-neutral-500">
        The Business Development Agent&apos;s research base: a curated set of well-known Indian fintech /
        retail-tech players, mapped to where an agentic-analytics layer like this platform could plug in.
        This is illustrative portfolio research over a static dataset — not live web scraping — and the
        Problem/Gap columns are simplified, directional industry patterns, not verified claims about any
        company&apos;s internal systems.
      </p>

      <div className="mt-6 space-y-4">
        {BD_OPPORTUNITIES.map((o) => (
          <div key={o.company} className="rounded-lg border border-neutral-200 p-5 dark:border-neutral-800">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-medium">{o.company}</h3>
              <span className="text-xs text-neutral-500">{o.industry}</span>
            </div>
            <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-neutral-500">Problem</dt>
                <dd className="mt-0.5 text-neutral-700 dark:text-neutral-300">{o.problem}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-neutral-500">Existing solution</dt>
                <dd className="mt-0.5 text-neutral-700 dark:text-neutral-300">{o.existingSolution}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-neutral-500">Gap</dt>
                <dd className="mt-0.5 text-neutral-700 dark:text-neutral-300">{o.gap}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-neutral-500">Arutva opportunity</dt>
                <dd className="mt-0.5 text-neutral-700 dark:text-neutral-300">{o.opportunity}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-neutral-500">Potential product</dt>
                <dd className="mt-0.5 font-medium text-brand">{o.potentialProduct}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-neutral-500">Why Arutva</dt>
                <dd className="mt-0.5 text-neutral-700 dark:text-neutral-300">{o.whyArutva}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-neutral-500">Suggested outreach</dt>
                <dd className="mt-0.5 text-neutral-700 dark:text-neutral-300">{o.suggestedOutreach}</dd>
              </div>
            </dl>
            <div className="mt-3 flex gap-1.5">
              {o.tags.map((t) => (
                <span key={t} className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">
                  {t}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
