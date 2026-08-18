import { describe, it, expect } from "vitest";
import { computeFitScore, rankedOpportunities, RADAR_OPPORTUNITIES, SCORE_WEIGHTS } from "./opportunityRadar";

describe("computeFitScore", () => {
  it("returns 100 when every factor scores 100", () => {
    const score = computeFitScore({
      marketNeed: 100,
      technicalFit: 100,
      aiOpportunity: 100,
      paymentRelevance: 100,
      competitiveGap: 100,
      implementationFeasibility: 100,
    });
    expect(score).toBe(100);
  });

  it("returns 0 when every factor scores 0", () => {
    const score = computeFitScore({
      marketNeed: 0,
      technicalFit: 0,
      aiOpportunity: 0,
      paymentRelevance: 0,
      competitiveGap: 0,
      implementationFeasibility: 0,
    });
    expect(score).toBe(0);
  });

  it("weights market need and technical fit most heavily (25% each)", () => {
    const withMarketNeed = computeFitScore({
      marketNeed: 100,
      technicalFit: 0,
      aiOpportunity: 0,
      paymentRelevance: 0,
      competitiveGap: 0,
      implementationFeasibility: 0,
    });
    const withFeasibility = computeFitScore({
      marketNeed: 0,
      technicalFit: 0,
      aiOpportunity: 0,
      paymentRelevance: 0,
      competitiveGap: 0,
      implementationFeasibility: 100,
    });
    expect(withMarketNeed).toBeGreaterThan(withFeasibility);
  });

  it("scoring weights sum to 1", () => {
    const total = Object.values(SCORE_WEIGHTS).reduce((s, w) => s + w, 0);
    expect(total).toBeCloseTo(1, 5);
  });
});

describe("rankedOpportunities", () => {
  it("returns every curated opportunity sorted by fit score descending", () => {
    const ranked = rankedOpportunities();
    expect(ranked).toHaveLength(RADAR_OPPORTUNITIES.length);
    for (let i = 1; i < ranked.length; i++) {
      expect(ranked[i - 1].fitScore).toBeGreaterThanOrEqual(ranked[i].fitScore);
    }
  });

  it("every opportunity has a unique slug", () => {
    const slugs = RADAR_OPPORTUNITIES.map((o) => o.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
