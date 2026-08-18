// The Arutva Opportunity Radar — a curated, scored set of product concepts
// this platform's own architecture suggests, ranked by a transparent
// 6-factor weighted score. This is independent research / a portfolio
// hypothesis, not a claim that Arutva has committed to building any of it.

export type RadarScores = {
  marketNeed: number; // 0-100
  technicalFit: number;
  aiOpportunity: number;
  paymentRelevance: number;
  competitiveGap: number;
  implementationFeasibility: number;
};

export const SCORE_WEIGHTS: Record<keyof RadarScores, number> = {
  marketNeed: 0.25,
  technicalFit: 0.25,
  aiOpportunity: 0.2,
  paymentRelevance: 0.15,
  competitiveGap: 0.1,
  implementationFeasibility: 0.05,
};

export function computeFitScore(scores: RadarScores): number {
  const total = (Object.keys(SCORE_WEIGHTS) as (keyof RadarScores)[]).reduce(
    (sum, key) => sum + scores[key] * SCORE_WEIGHTS[key],
    0
  );
  return Math.round(total);
}

export type RadarOpportunity = {
  slug: string;
  name: string;
  tagline: string;
  scores: RadarScores;
  problem: string;
  targetCustomer: string;
  currentAlternatives: string;
  proposedProduct: string;
  whyArutva: string;
  aiOpportunity: string;
  mvp: string[];
  technicalArchitecture: string[];
  monetization: string;
  goToMarket: string;
  risks: { technical: string; regulatory: string; market: string; data: string; security: string };
  complexity: "Low" | "Medium" | "High";
};

export const RADAR_OPPORTUNITIES: RadarOpportunity[] = [
  {
    slug: "ai-payment-operations-agent",
    name: "AI Payment Operations Agent",
    tagline: "A conversational layer over a merchant network's payment operations — this platform's own core idea, generalized.",
    scores: { marketNeed: 92, technicalFit: 95, aiOpportunity: 95, paymentRelevance: 100, competitiveGap: 90, implementationFeasibility: 85 },
    problem:
      "Payment operations teams at merchant-network businesses spend most of their week running the same manual queries — volume by region, failure spikes, which merchants need a call — because the answers live in a database, not a dashboard tile.",
    targetCustomer: "Ops/growth teams at merchant-acquiring fintechs, payment aggregators, and B2B commerce platforms.",
    currentAlternatives: "Static BI dashboards (Metabase/Looker), spreadsheet exports, or a data analyst on request.",
    proposedProduct:
      "A chat interface, grounded in the company's own transaction database via deterministic query routing (no hallucination risk), that answers operational questions and drafts the follow-up action (a list, a campaign, a flagged case).",
    whyArutva: "Directly matches Arutva's public positioning around AI-ready analytics and agentic systems — this is that positioning, productized.",
    aiOpportunity: "The 'AI' is in the agent orchestration and natural-language interface, not a black-box model — every answer is auditable back to a SQL query.",
    mvp: [
      "One agent (analyst) answering 5-10 canned question shapes over a real transaction table",
      "A chat UI with quick-prompt suggestions",
      "Deterministic intent routing — no LLM API dependency for v1",
    ],
    technicalArchitecture: [
      "Postgres (or existing warehouse) as source of truth",
      "A thin intent router mapping natural-language patterns to parameterized queries",
      "A chat UI (web) calling a single query/chat API route",
    ],
    monetization: "Seat-based SaaS add-on to an existing merchant-management platform, or usage-based API pricing per query.",
    goToMarket: "Design-partner pilot with one mid-size merchant-acquiring fintech; expand via case study once time-to-answer is measurably faster than the status quo.",
    risks: {
      technical: "Intent-routing coverage gaps as question variety grows.",
      regulatory: "None directly — read-only analytics over data the company already holds.",
      market: "Incumbent BI tools (Metabase, Looker) could add a chat layer of their own.",
      data: "Requires clean, well-modeled transaction data to answer reliably.",
      security: "Must respect existing row-level access controls per user/role.",
    },
    complexity: "Medium",
  },
  {
    slug: "merchant-reconciliation-automation",
    name: "Merchant Reconciliation Automation",
    tagline: "Automated matching and plain-language explanation of payment-provider settlement mismatches.",
    scores: { marketNeed: 88, technicalFit: 90, aiOpportunity: 70, paymentRelevance: 100, competitiveGap: 75, implementationFeasibility: 75 },
    problem:
      "Finance teams at any business with a payment provider relationship spend real hours per week manually diffing internal transaction records against settlement files, and the explanation for each mismatch is tribal knowledge, not written down anywhere.",
    targetCustomer: "Finance/ops teams at merchant-network fintechs, marketplaces, and payment aggregators reconciling against one or more PSPs.",
    currentAlternatives: "Manual spreadsheet diffing, or expensive enterprise reconciliation suites built for banks, not mid-size fintechs.",
    proposedProduct:
      "A reconciliation engine that ingests both ledgers, classifies every mismatch into a known case type (missing, duplicate, amount drift, late settlement), and writes a plain-language explanation + recommended action for each — this platform's own reconciliation module, generalized.",
    whyArutva: "A natural packaging of a component this platform already demonstrates end-to-end.",
    aiOpportunity: "Rule-based classification today; a genuine opening for anomaly-pattern learning once enough historical mismatch/resolution pairs exist.",
    mvp: [
      "CSV/API ingestion of two ledgers",
      "Deterministic matching + the 8 case types demonstrated in this platform",
      "A reviewer queue with resolve/investigate workflow",
    ],
    technicalArchitecture: [
      "Two ingestion adapters (internal ledger, provider settlement file/API)",
      "A matching engine keyed by shared reference ID with field-level diffing",
      "A results table with a review workflow UI",
    ],
    monetization: "Per-provider-connection SaaS pricing, or a percentage-of-discrepancy-value model for larger accounts.",
    goToMarket: "Target finance leads directly — reconciliation pain is acute and budget-holder-visible, a easier sell than a general analytics tool.",
    risks: {
      technical: "Every PSP's settlement file format is different — connector maintenance is ongoing work.",
      regulatory: "Touches financial records — needs an audit trail and change history.",
      market: "Enterprise reconciliation vendors exist, but are priced/built for banks, not this segment.",
      data: "Requires trustworthy access to both ledgers, which may live in different systems/teams.",
      security: "Financial data access demands strict scoping and encryption at rest.",
    },
    complexity: "Medium",
  },
  {
    slug: "merchant-churn-intelligence",
    name: "Merchant Churn Intelligence",
    tagline: "Explainable churn scoring for merchant networks — why a merchant is at risk, not just that they are.",
    scores: { marketNeed: 85, technicalFit: 85, aiOpportunity: 75, paymentRelevance: 90, competitiveGap: 70, implementationFeasibility: 80 },
    problem:
      "Merchant-network businesses discover churn only after it happens — a merchant simply stops transacting — because there's no standing signal for \"at risk\" that a growth team can act on before the fact.",
    targetCustomer: "Growth/retention teams at any business with a large, long-tail merchant or seller base.",
    currentAlternatives: "Reactive win-back campaigns triggered by inactivity alone, with no risk stratification.",
    proposedProduct:
      "A deterministic, explainable risk score (recency, trend, service concentration — as demonstrated in this platform) surfaced per merchant with the specific contributing factors, so a growth team knows why, not just who.",
    whyArutva: "Demonstrates 'explainable AI' as a design principle, not a black box — a credible differentiator vs. generic churn-model vendors.",
    aiOpportunity: "A genuine opening to validate the deterministic score against real outcomes and layer in a trained classifier once labeled churn/retention data accumulates.",
    mvp: ["The 3-factor deterministic score from this platform", "A ranked at-risk list with factor breakdown", "A one-click campaign action from the risk view"],
    technicalArchitecture: ["Batch scoring job over the transaction warehouse", "A score + factor-breakdown API", "Merchant-profile UI surfacing the score"],
    monetization: "Bundled into a broader merchant-intelligence subscription rather than sold standalone.",
    goToMarket: "Land via the reconciliation or analytics product, then expand into retention once trust in the data layer is established.",
    risks: {
      technical: "Score thresholds need per-industry tuning to avoid false positives.",
      regulatory: "If ever used for credit-adjacent decisions, would need fair-lending-style review — out of scope for a growth-only use case.",
      market: "Differentiation depends on explainability; a generic score is not defensible alone.",
      data: "Needs enough transaction history per merchant to be meaningful (cold-start problem for new merchants).",
      security: "Merchant financial behaviour data requires the same access controls as core transaction data.",
    },
    complexity: "Low",
  },
  {
    slug: "financial-operations-copilot",
    name: "Financial Operations Copilot",
    tagline: "One agent surface spanning reconciliation, risk, and growth questions for a finance/ops team.",
    scores: { marketNeed: 80, technicalFit: 80, aiOpportunity: 85, paymentRelevance: 90, competitiveGap: 80, implementationFeasibility: 65 },
    problem:
      "Finance and ops teams juggle separate tools for reconciliation, risk monitoring, and growth reporting — none of which talk to each other or to a single conversational interface.",
    targetCustomer: "Mid-market fintech operations teams that have outgrown spreadsheets but can't justify enterprise suite pricing.",
    currentAlternatives: "A patchwork of point tools (a BI dashboard, a reconciliation spreadsheet, a separate risk tool).",
    proposedProduct: "A unifying agent layer (this platform's four-agent pattern) that spans reconciliation, risk, and growth data under one conversational interface.",
    whyArutva: "The most ambitious packaging of everything this platform demonstrates — a genuine platform play, not a point feature.",
    aiOpportunity: "Multi-agent orchestration across domains is the interesting technical problem here, more than any single model.",
    mvp: ["The four agents already built in this platform, wired to a real customer's data", "A single chat surface routing across all four"],
    technicalArchitecture: ["Shared data warehouse", "Per-domain agent modules behind one router", "Unified chat UI"],
    monetization: "Platform-tier SaaS pricing, positioned above single-purpose point tools.",
    goToMarket: "Only credible after the narrower products (reconciliation, churn) each have reference customers — this is the expansion play, not the wedge.",
    risks: {
      technical: "Scope creep — four domains is a lot to keep coherent as each grows independently.",
      regulatory: "Aggregates sensitive financial data across domains, raising the access-control bar.",
      market: "Competing with well-funded vertical SaaS incumbents once the value is proven.",
      data: "Requires all four data domains to be present and well-modeled — a real integration lift.",
      security: "Broadest data surface of any opportunity here; needs the strongest access model.",
    },
    complexity: "High",
  },
  {
    slug: "merchant-growth-automation",
    name: "Merchant Growth Automation",
    tagline: "Detect a cross-sell/upsell signal and act on it — not just report it.",
    scores: { marketNeed: 82, technicalFit: 82, aiOpportunity: 70, paymentRelevance: 85, competitiveGap: 65, implementationFeasibility: 80 },
    problem:
      "Growth opportunities (a merchant using service A heavily but never trying service B) are usually discovered manually by an analyst pulling a report, if at all — most networks leave this value uncaptured.",
    targetCustomer: "Growth/BD teams at merchant networks with more than one revenue-generating service to cross-sell.",
    currentAlternatives: "Ad hoc analyst-run queries, or no systematic cross-sell process at all.",
    proposedProduct: "The Opportunity Engine pattern in this platform (cross-sell/upsell/reactivation/credit/partner detection) plus one-click campaign drafting, packaged as a standalone growth tool.",
    whyArutva: "A direct, low-risk extension of the platform's existing, already-working Opportunity Engine.",
    aiOpportunity: "Today it's rule-based detection; the AI angle is in eventually ranking opportunities by predicted conversion likelihood.",
    mvp: ["The 5 opportunity types already built", "A campaign draft action per opportunity", "Basic before/after measurement"],
    technicalArchitecture: ["Rule engine over the transaction warehouse", "Opportunity + campaign tables", "A queue/worker to (in production) actually send campaigns"],
    monetization: "Success-fee model (a cut of incremental commission generated) or flat SaaS — success-fee is the more defensible pitch given it's directly measurable.",
    goToMarket: "Easiest of the five to demo with a concrete dollar number attached — good first conversation with a growth lead.",
    risks: {
      technical: "Rule thresholds need tuning per business to avoid noisy/irrelevant suggestions.",
      regulatory: "None directly, assuming campaigns comply with standard consent/opt-out rules.",
      market: "Any competent data team could build a version of this in-house given enough time.",
      data: "Needs multi-service transaction history to have cross-sell signal at all.",
      security: "Lower sensitivity than reconciliation/risk — mostly aggregate behavioural data.",
    },
    complexity: "Low",
  },
  {
    slug: "webhook-reliability-layer",
    name: "Payment Webhook Reliability Layer",
    tagline: "Idempotency and replay-safe webhook handling as a drop-in layer for smaller fintech teams.",
    scores: { marketNeed: 70, technicalFit: 88, aiOpportunity: 30, paymentRelevance: 95, competitiveGap: 60, implementationFeasibility: 90 },
    problem:
      "Smaller fintech engineering teams routinely under-invest in idempotency and webhook replay handling until a duplicate-charge incident forces the issue — well-understood patterns that keep getting re-built badly under time pressure.",
    targetCustomer: "Engineering teams at early/growth-stage fintechs without a dedicated payments-infrastructure specialist.",
    currentAlternatives: "Rolling it themselves (inconsistently), or inheriting whatever a payment SDK happens to provide.",
    proposedProduct: "A drop-in idempotency-key + webhook-event-log layer (as demonstrated in this platform's developer tools) other teams could adopt rather than re-build.",
    whyArutva: "The least AI-flavored of the six, but the most immediately shippable — useful for demonstrating fintech engineering rigor specifically.",
    aiOpportunity: "Minimal — this one is a reliability/engineering play, not an AI play, and is included for completeness rather than AI fit.",
    mvp: ["Idempotency-key middleware for a transaction-creation endpoint", "A webhook event log with replay-safety"],
    technicalArchitecture: ["A unique constraint on (account, idempotency_key)", "An events table with processing-status tracking"],
    monetization: "Open-source with a hosted/managed tier, in the style of infrastructure tools like Stripe's own idempotency docs made concrete.",
    goToMarket: "Developer-marketing led (blog post + open-source repo) rather than direct sales.",
    risks: {
      technical: "Low — this is well-trodden ground with known correct patterns.",
      regulatory: "None beyond standard PCI-adjacent data-handling hygiene.",
      market: "Weakest business case of the six — more a credibility signal than a standalone product.",
      data: "N/A — infrastructure layer, not a data product.",
      security: "Must not itself become a new attack surface (e.g. replay of a captured idempotency key).",
    },
    complexity: "Low",
  },
];

export function getRadarOpportunity(slug: string): RadarOpportunity | undefined {
  return RADAR_OPPORTUNITIES.find((o) => o.slug === slug);
}

export function rankedOpportunities(): (RadarOpportunity & { fitScore: number })[] {
  return RADAR_OPPORTUNITIES.map((o) => ({ ...o, fitScore: computeFitScore(o.scores) })).sort((a, b) => b.fitScore - a.fitScore);
}
