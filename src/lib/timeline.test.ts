import { describe, it, expect } from "vitest";
import { buildMerchantTimeline } from "./timeline";

describe("buildMerchantTimeline", () => {
  it("always includes an onboarding event first", () => {
    const events = buildMerchantTimeline("2025-01-01", [], [], null, false);
    expect(events[0].kind).toBe("onboarding");
    expect(events[0].date).toBe("2025-01-01");
  });

  it("flags a growth month when volume jumps 50%+ month over month", () => {
    const trend = [
      { month: "2025-01-01", volume: 10000 },
      { month: "2025-02-01", volume: 20000 },
    ];
    const events = buildMerchantTimeline("2024-12-01", trend, [], null, false);
    expect(events.some((e) => e.kind === "growth")).toBe(true);
  });

  it("flags a decline month when volume drops 40%+ month over month", () => {
    const trend = [
      { month: "2025-01-01", volume: 20000 },
      { month: "2025-02-01", volume: 8000 },
    ];
    const events = buildMerchantTimeline("2024-12-01", trend, [], null, false);
    expect(events.some((e) => e.kind === "decline")).toBe(true);
  });

  it("does not flag growth/decline from a zero-volume prior month (avoids divide by zero)", () => {
    const trend = [
      { month: "2025-01-01", volume: 0 },
      { month: "2025-02-01", volume: 5000 },
    ];
    const events = buildMerchantTimeline("2024-12-01", trend, [], null, false);
    expect(events.some((e) => e.kind === "growth" || e.kind === "decline")).toBe(false);
  });

  it("includes an inactivity event only when currently inactive", () => {
    const activeEvents = buildMerchantTimeline("2025-01-01", [], [], "2025-06-01", false);
    expect(activeEvents.some((e) => e.kind === "inactivity")).toBe(false);

    const inactiveEvents = buildMerchantTimeline("2025-01-01", [], [], "2025-06-01", true);
    expect(inactiveEvents.some((e) => e.kind === "inactivity")).toBe(true);
  });

  it("includes one campaign event per campaign, sorted chronologically with the rest", () => {
    const events = buildMerchantTimeline(
      "2025-01-01",
      [],
      [
        { created_at: "2025-03-01T00:00:00Z", name: "Reactivation A", status: "draft" },
        { created_at: "2025-02-01T00:00:00Z", name: "Reactivation B", status: "sent" },
      ],
      null,
      false
    );
    const campaignEvents = events.filter((e) => e.kind === "campaign");
    expect(campaignEvents).toHaveLength(2);
    expect(events[0].date <= events[1].date).toBe(true);
  });
});
