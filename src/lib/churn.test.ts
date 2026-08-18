import { describe, it, expect } from "vitest";
import { computeChurnScore } from "./churn";

describe("computeChurnScore", () => {
  it("scores a healthy, active, diversified merchant as low risk", () => {
    const result = computeChurnScore({
      daysSinceLastTxn: 1,
      cur30dVolume: 100000,
      prev30dVolume: 95000,
      topServiceShare: 0.3,
    });
    expect(result.label).toBe("Low");
    expect(result.score).toBeLessThan(30);
  });

  it("scores a long-dormant, sharply-declined, concentrated merchant as high risk", () => {
    const result = computeChurnScore({
      daysSinceLastTxn: 90,
      cur30dVolume: 0,
      prev30dVolume: 50000,
      topServiceShare: 1,
    });
    expect(result.label).toBe("High");
    expect(result.score).toBeGreaterThanOrEqual(60);
  });

  it("caps recency contribution at 60 days even if longer", () => {
    const at60 = computeChurnScore({ daysSinceLastTxn: 60, cur30dVolume: 0, prev30dVolume: 0, topServiceShare: 0 });
    const at600 = computeChurnScore({ daysSinceLastTxn: 600, cur30dVolume: 0, prev30dVolume: 0, topServiceShare: 0 });
    expect(at60.score).toBe(at600.score);
  });

  it("treats no prior volume as no decline (not a divide-by-zero blowup)", () => {
    const result = computeChurnScore({ daysSinceLastTxn: 0, cur30dVolume: 500, prev30dVolume: 0, topServiceShare: 0.5 });
    expect(Number.isFinite(result.score)).toBe(true);
    const trendFactor = result.factors.find((f) => f.label === "Volume trend");
    expect(trendFactor?.value).toBe(0);
  });

  it("is deterministic — same inputs always produce the same score", () => {
    const inputs = { daysSinceLastTxn: 22, cur30dVolume: 12000, prev30dVolume: 20000, topServiceShare: 0.6 };
    const a = computeChurnScore(inputs);
    const b = computeChurnScore(inputs);
    expect(a.score).toBe(b.score);
    expect(a.label).toBe(b.label);
  });

  it("weights sum to 1 across the three factors", () => {
    const result = computeChurnScore({ daysSinceLastTxn: 30, cur30dVolume: 1000, prev30dVolume: 1000, topServiceShare: 0.5 });
    const totalWeight = result.factors.reduce((s, f) => s + f.weight, 0);
    expect(totalWeight).toBeCloseTo(1, 5);
  });
});
