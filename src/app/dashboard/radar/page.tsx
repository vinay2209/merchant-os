import Link from "next/link";
import { rankedOpportunities } from "@/lib/opportunityRadar";
import { Radar } from "lucide-react";

export default function RadarPage() {
  const opportunities = rankedOpportunities();

  return (
    <div>
      <div className="flex items-center gap-2">
        <Radar size={20} className="text-brand" />
        <h1 className="text-xl font-semibold">Arutva Opportunity Radar</h1>
      </div>
      <p className="mt-1 max-w-2xl text-sm text-neutral-500">
        A curated, transparently-scored set of product concepts this platform&apos;s own architecture suggests —
        independent research and a portfolio hypothesis, not a claim that Arutva has committed to building any of
        these. Score = 25% market need + 25% technical fit + 20% AI opportunity + 15% payment relevance + 10%
        competitive gap + 5% implementation feasibility.
      </p>

      <div className="mt-6 space-y-3">
        {opportunities.map((o, i) => (
          <Link
            key={o.slug}
            href={`/dashboard/radar/${o.slug}`}
            className="block rounded-lg border border-neutral-200 bg-white p-4 transition-colors hover:border-brand dark:border-neutral-800 dark:bg-neutral-950"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-neutral-400">#{i + 1}</span>
                  <h2 className="font-medium">{o.name}</h2>
                </div>
                <p className="mt-1 text-sm text-neutral-500">{o.tagline}</p>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-2xl font-semibold text-brand">{o.fitScore}</div>
                <div className="text-xs text-neutral-400">fit / 100</div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
