import type { RadarOpportunity } from "@/lib/opportunityRadar";

export type PocPlan = {
  objective: string;
  user: string;
  problem: string;
  mvpFeatures: string[];
  architecture: string[];
  apisRequired: string[];
  databaseRequirements: string[];
  aiRequirements: string;
  securityConsiderations: string[];
  developmentPhases: { phase: string; description: string }[];
  successMetrics: string[];
};

// Deterministic — the same opportunity always produces the same plan.
// No external AI call; every field is derived from the opportunity's own
// data (see src/lib/opportunityRadar.ts).
export function generatePocPlan(o: RadarOpportunity): PocPlan {
  return {
    objective: `Validate whether "${o.name}" reduces manual effort or surfaces value for ${o.targetCustomer.toLowerCase()} within a 4-6 week pilot.`,
    user: o.targetCustomer,
    problem: o.problem,
    mvpFeatures: o.mvp,
    architecture: o.technicalArchitecture,
    apisRequired: [
      "Read access to the pilot customer's transaction/settlement data (CSV import or API, matching this platform's own import pattern)",
      "A single query/chat or scoring API route exposing the MVP feature set",
      o.complexity === "High" ? "An orchestration layer routing across multiple sub-domains" : "No orchestration layer needed for v1",
    ],
    databaseRequirements: [
      "A transactions (or equivalent event) table with merchant/account, amount, status, and timestamp",
      "A results table for whatever the MVP produces (scores, matches, or opportunities)",
      "Row-level isolation per pilot customer if multi-tenant from day one",
    ],
    aiRequirements: o.aiOpportunity,
    securityConsiderations: [
      "Row Level Security or equivalent tenant isolation from the first pilot onward",
      "No real payment credentials or PII beyond what the pilot strictly needs",
      o.risks.security,
    ],
    developmentPhases: [
      { phase: "Phase 0 — Data", description: "Ingest one pilot customer's historical data (CSV or read replica); validate volume and shape." },
      { phase: "Phase 1 — Core logic", description: `Build the deterministic core: ${o.mvp[0]?.toLowerCase() || "the primary MVP feature"}.` },
      { phase: "Phase 2 — Surface", description: "Expose it through a minimal UI or API the pilot customer's team can actually use." },
      { phase: "Phase 3 — Validate", description: "Measure against the success metrics below with the pilot customer for 2-4 weeks." },
    ],
    successMetrics: [
      "Time-to-answer or time-to-detect reduced vs. the pilot customer's current manual process",
      "At least one concrete, attributable outcome (a caught mismatch, a saved merchant, a closed opportunity)",
      "Pilot customer willing to expand scope or pay for continued access",
    ],
  };
}
