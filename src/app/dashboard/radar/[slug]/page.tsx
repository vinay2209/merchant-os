import Link from "next/link";
import { notFound } from "next/navigation";
import { getRadarOpportunity, computeFitScore, SCORE_WEIGHTS } from "@/lib/opportunityRadar";
import { generatePocPlan } from "@/lib/pocPlan";
import { PocPlanReveal } from "@/components/PocPlanReveal";
import { StatusBadge } from "@/components/StatusBadge";
import { ArrowLeft } from "lucide-react";

const SCORE_LABELS: Record<string, string> = {
  marketNeed: "Market need",
  technicalFit: "Technical fit",
  aiOpportunity: "AI opportunity",
  paymentRelevance: "Payment relevance",
  competitiveGap: "Competitive gap",
  implementationFeasibility: "Implementation feasibility",
};

export default async function RadarDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const opportunity = getRadarOpportunity(slug);
  if (!opportunity) notFound();

  const fitScore = computeFitScore(opportunity.scores);
  const plan = generatePocPlan(opportunity);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/dashboard/radar" className="mb-4 flex items-center gap-1 text-sm text-neutral-500 hover:text-brand">
        <ArrowLeft size={14} />
        Back to Opportunity Radar
      </Link>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">{opportunity.name}</h1>
          <p className="mt-1 text-sm text-neutral-500">{opportunity.tagline}</p>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-3xl font-semibold text-brand">{fitScore}</div>
          <div className="text-xs text-neutral-400">fit / 100</div>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <StatusBadge status={opportunity.complexity.toLowerCase()} />
        <span className="text-xs text-neutral-500">estimated complexity</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {(Object.keys(opportunity.scores) as (keyof typeof opportunity.scores)[]).map((k) => (
          <div key={k} className="rounded-md border border-neutral-200 p-2 text-center dark:border-neutral-800">
            <div className="text-sm font-semibold">{opportunity.scores[k]}</div>
            <div className="text-[10px] text-neutral-500">
              {SCORE_LABELS[k]} ({Math.round(SCORE_WEIGHTS[k] * 100)}%)
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {[
          ["Problem", opportunity.problem],
          ["Target customer", opportunity.targetCustomer],
          ["Current alternatives", opportunity.currentAlternatives],
          ["Proposed product", opportunity.proposedProduct],
          ["Why Arutva", opportunity.whyArutva],
          ["AI opportunity", opportunity.aiOpportunity],
          ["Monetization", opportunity.monetization],
          ["Go-to-market", opportunity.goToMarket],
        ].map(([label, text]) => (
          <div key={label} className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
            <h2 className="text-xs font-medium uppercase text-neutral-500">{label}</h2>
            <p className="mt-1 text-sm text-neutral-700 dark:text-neutral-300">{text}</p>
          </div>
        ))}

        <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
          <h2 className="text-xs font-medium uppercase text-neutral-500">Risks</h2>
          <dl className="mt-2 space-y-1.5 text-sm">
            {Object.entries(opportunity.risks).map(([k, v]) => (
              <div key={k}>
                <dt className="inline font-medium capitalize">{k}: </dt>
                <dd className="inline text-neutral-600 dark:text-neutral-400">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <PocPlanReveal plan={plan} />
      </div>

      <p className="mt-6 text-xs italic text-neutral-400">
        Presented as independent research and a portfolio hypothesis — not a claim about Arutva&apos;s internal
        strategy or roadmap.
      </p>
    </div>
  );
}
