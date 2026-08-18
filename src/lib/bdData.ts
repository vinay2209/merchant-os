// Curated, illustrative business-development research for the Business
// Development Agent demo. Company names are real, publicly known Indian
// fintech / retail-tech players, referenced only as industry-segment
// examples — the Problem/Existing solution/Gap columns are simplified,
// directional industry patterns for portfolio-demo purposes, not verified
// claims about any specific company's internal systems or shortcomings.
// This is a static dataset (not live web research) that the BD Agent
// queries and filters.

export type BdOpportunity = {
  company: string;
  industry: string;
  problem: string;
  existingSolution: string;
  gap: string;
  opportunity: string;
  potentialProduct: string;
  whyArutva: string;
  suggestedOutreach: string;
  tags: string[];
};

export const BD_OPPORTUNITIES: BdOpportunity[] = [
  {
    company: "BharatPe",
    industry: "Merchant payments & merchant lending",
    problem:
      "Large QR/UPI merchant networks generate huge transaction volume, but turning that into proactive merchant health and growth signals — not just historical dashboards — is a shared industry-wide challenge.",
    existingSolution: "Merchant-facing transaction dashboards and underwriting models for merchant loans.",
    gap:
      "An always-on agentic layer that flags churn risk, cross-sell readiness, and answers RM/growth-team questions in natural language is not yet a common off-the-shelf product.",
    opportunity: "Pilot an agentic merchant-intelligence layer on top of existing transaction data for a regional RM team.",
    potentialProduct: "\"Merchant Copilot\" — an agent-driven growth & retention layer for field RM teams.",
    whyArutva: "Arutva's positioning centers on AI-ready analytics and agentic systems, a direct fit for this problem shape.",
    suggestedOutreach: "Growth/Analytics leadership — propose a pilot on one regional merchant cohort with a clear commission-uplift KPI.",
    tags: ["merchant network", "lending", "payments"],
  },
  {
    company: "Pine Labs",
    industry: "POS infrastructure & merchant financial services",
    problem:
      "POS networks sit on rich SKU- and transaction-level data across thousands of merchants, but most merchant-facing reporting stays descriptive rather than prescriptive.",
    existingSolution: "Merchant analytics dashboards and financing/EMI products bundled with POS terminals.",
    gap: "No conversational layer lets merchant success or sales teams ask free-form questions across the merchant base and get an actionable answer.",
    opportunity: "Embed an agent that lets Pine Labs' merchant success team query performance and get ranked action lists.",
    potentialProduct: "\"Terminal Intelligence\" — an agent layer over POS + financing data for merchant success teams.",
    whyArutva: "Directly maps to Arutva's agentic-analytics focus rather than a generic BI dashboard build.",
    suggestedOutreach: "Merchant success / financial-services product leads — lead with a churn-prediction pilot.",
    tags: ["pos", "merchant network", "financing"],
  },
  {
    company: "OkCredit / KhataBook-style bookkeeping apps",
    industry: "Digital ledger / bookkeeping for small merchants",
    problem:
      "Ledger apps capture rich receivables and payment-collection behaviour for millions of small merchants but largely stop at bookkeeping rather than growth intelligence.",
    existingSolution: "Digital khata (ledger) with payment reminders and basic collection analytics.",
    gap: "No layer translates ledger + collection patterns into merchant-level credit-worthiness or growth signals a lending/BD team could act on.",
    opportunity: "Build a credit-signal and growth-opportunity layer on top of ledger data for embedded-lending partners.",
    potentialProduct: "\"LedgerSignal\" — a risk & credit-readiness scoring agent for ledger platforms.",
    whyArutva: "Fits an agentic-analytics-as-a-service model Arutva could productize across multiple ledger apps.",
    suggestedOutreach: "Partnerships/lending teams exploring embedded credit — pitch score-as-a-service.",
    tags: ["bookkeeping", "credit", "sme"],
  },
  {
    company: "Setu (API infrastructure for embedded finance)",
    industry: "Banking-as-a-service / embedded finance APIs",
    problem:
      "Banks and NBFCs consuming embedded-finance APIs get transaction and account data but often lack in-house AI teams to turn it into agentic decisioning.",
    existingSolution: "API infrastructure for payments, lending, and account aggregation.",
    gap: "There's a gap between raw API data access and an agent layer that end-customers (banks/NBFCs) can query directly.",
    opportunity: "Offer an agentic-analytics add-on that Setu's bank/NBFC customers could enable on their own data.",
    potentialProduct: "\"Decisioning Copilot\" — a white-labelled agent layer for Setu's downstream financial institutions.",
    whyArutva: "Positions Arutva as an AI-agent specialist partner to API infra players who don't want to build agents in-house.",
    suggestedOutreach: "Setu's partnerships team — propose a joint offering for their bank/NBFC customer base.",
    tags: ["embedded finance", "api infra", "banking"],
  },
  {
    company: "Jumbotail / Udaan-style B2B commerce marketplaces",
    industry: "B2B kirana/retail commerce",
    problem:
      "B2B marketplaces onboard large numbers of kirana retailers whose ordering behaviour signals churn, upsell, and credit risk in ways similar to a merchant payment network.",
    existingSolution: "Retailer-facing ordering apps and basic seller/buyer analytics.",
    gap: "Ordering-pattern intelligence (frequency drop, category concentration, credit stress signals) is rarely surfaced as a proactive, queryable layer for category and credit teams.",
    opportunity: "Apply the same opportunity-engine pattern (cross-sell/reactivation/credit) to B2B ordering data instead of payment transactions.",
    potentialProduct: "\"Retailer Growth Engine\" — opportunity + churn detection for B2B commerce category teams.",
    whyArutva: "Demonstrates the merchant-intelligence pattern generalizes beyond payments to any high-frequency merchant dataset.",
    suggestedOutreach: "Category management / credit risk teams — pitch a pilot on one product category.",
    tags: ["b2b commerce", "retail", "credit"],
  },
  {
    company: "Turtlemint-style insurance distribution platforms",
    industry: "Insurance distribution via retail/agent networks",
    problem:
      "Insurance penetration through retail and agent networks stays low relative to the size of the underlying merchant/agent base, and identifying which agents/merchants are ready to cross-sell is largely manual.",
    existingSolution: "Agent-facing apps for policy issuance and commission tracking.",
    gap: "No systematic model flags which merchants/agents in a network are statistically primed for insurance cross-sell based on their existing transaction mix.",
    opportunity: "License a cross-sell propensity agent that scores a partner network's merchants/agents for insurance readiness.",
    potentialProduct: "\"Cross-sell Copilot\" — propensity scoring + agent-drafted outreach for insurance distribution networks.",
    whyArutva: "Nearly identical mechanism to the DMT → insurance cross-sell pattern already built in this platform's Opportunity Engine.",
    suggestedOutreach: "Distribution/partnerships leadership — demonstrate with a look-alike model on a sample network.",
    tags: ["insurance", "cross-sell", "distribution"],
  },
  {
    company: "Tier-2/3 district cooperative banks & NBFC merchant lenders",
    industry: "Regional cooperative banking & merchant lending",
    problem:
      "Smaller regional lenders hold detailed merchant transaction and repayment histories but typically lack any in-house data science or AI capability to act on them.",
    existingSolution: "Manual credit committees and spreadsheet-based portfolio reviews.",
    gap: "No accessible, low-cost agentic layer exists for institutions too small to build their own analytics/AI teams.",
    opportunity: "Offer a packaged, low-touch agentic risk & growth layer specifically sized for smaller regional lenders.",
    potentialProduct: "\"Portfolio Copilot\" — a lightweight agent for regional lenders' merchant loan books.",
    whyArutva: "A clear underserved-segment play: institutions priced out of building this in-house are exactly Arutva's addressable market.",
    suggestedOutreach: "Regional lender associations / NBFC networks — offer a no-cost pilot on anonymized portfolio data.",
    tags: ["nbfc", "lending", "regional"],
  },
  {
    company: "ONDC-network sellers & logistics partners",
    industry: "Open commerce network (ONDC) participants",
    problem:
      "ONDC's open-network model means many small sellers and logistics partners plug into a shared protocol without a unifying intelligence layer across their own performance data.",
    existingSolution: "Individual seller-app dashboards from whichever ONDC-compatible buyer/seller app they use.",
    gap: "No cross-cutting agent exists to help a seller network operator understand performance, risk, and growth across the whole participant base.",
    opportunity: "Offer network operators an agentic intelligence layer spanning their entire seller/logistics participant base.",
    potentialProduct: "\"Network Copilot\" — an agentic layer for ONDC seller-network operators.",
    whyArutva: "Positions Arutva early in a still-forming ecosystem where the \"intelligence layer\" role is not yet claimed by an incumbent.",
    suggestedOutreach: "ONDC network participant/seller-app operators — propose a design partnership given the ecosystem's early stage.",
    tags: ["ondc", "open commerce", "logistics"],
  },
];

export function searchBdOpportunities(query: string): BdOpportunity[] {
  const q = query.toLowerCase();
  const terms = q
    .split(/\s+/)
    .filter((t) => t.length > 2 && !["the", "for", "and", "arutva", "opportunities", "find", "in", "indian", "fintech"].includes(t));

  if (terms.length === 0) return BD_OPPORTUNITIES;

  const scored = BD_OPPORTUNITIES.map((o) => {
    const haystack = `${o.company} ${o.industry} ${o.problem} ${o.gap} ${o.opportunity} ${o.tags.join(" ")}`.toLowerCase();
    const score = terms.reduce((acc, t) => acc + (haystack.includes(t) ? 1 : 0), 0);
    return { o, score };
  });

  const matched = scored.filter((s) => s.score > 0);
  if (matched.length === 0) return BD_OPPORTUNITIES;
  return matched.sort((a, b) => b.score - a.score).map((s) => s.o);
}
