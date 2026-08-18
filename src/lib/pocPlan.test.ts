import { describe, it, expect } from "vitest";
import { generatePocPlan } from "./pocPlan";
import { RADAR_OPPORTUNITIES } from "./opportunityRadar";

describe("generatePocPlan", () => {
  it("is deterministic — the same opportunity always produces an identical plan", () => {
    const o = RADAR_OPPORTUNITIES[0];
    const a = generatePocPlan(o);
    const b = generatePocPlan(o);
    expect(a).toEqual(b);
  });

  it("produces a complete plan for every curated opportunity", () => {
    for (const o of RADAR_OPPORTUNITIES) {
      const plan = generatePocPlan(o);
      expect(plan.objective.length).toBeGreaterThan(0);
      expect(plan.mvpFeatures.length).toBeGreaterThan(0);
      expect(plan.architecture.length).toBeGreaterThan(0);
      expect(plan.developmentPhases.length).toBeGreaterThan(0);
      expect(plan.successMetrics.length).toBeGreaterThan(0);
    }
  });

  it("names the opportunity in the objective", () => {
    const o = RADAR_OPPORTUNITIES.find((x) => x.slug === "ai-payment-operations-agent")!;
    const plan = generatePocPlan(o);
    expect(plan.objective).toContain(o.name);
  });
});
