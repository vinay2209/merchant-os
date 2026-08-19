import { describe, it, expect } from "vitest";
import { searchBdOpportunities, BD_OPPORTUNITIES } from "./bdData";

describe("searchBdOpportunities", () => {
  it("returns everything for a query with no useful terms (all stopwords)", () => {
    const results = searchBdOpportunities("find opportunities for the indian fintech");
    expect(results).toHaveLength(BD_OPPORTUNITIES.length);
  });

  it("ranks results containing the search term above those that don't", () => {
    const results = searchBdOpportunities("insurance");
    const haystack = `${results[0].company} ${results[0].industry} ${results[0].problem} ${results[0].gap} ${results[0].opportunity} ${results[0].tags.join(" ")}`.toLowerCase();
    expect(haystack).toMatch(/insurance/);
  });

  it("falls back to returning everything when no row matches at all", () => {
    const results = searchBdOpportunities("zzz_no_such_term_zzz");
    expect(results).toHaveLength(BD_OPPORTUNITIES.length);
  });

  it("every curated row has all required narrative fields non-empty", () => {
    for (const o of BD_OPPORTUNITIES) {
      expect(o.company.length).toBeGreaterThan(0);
      expect(o.problem.length).toBeGreaterThan(0);
      expect(o.gap.length).toBeGreaterThan(0);
      expect(o.opportunity.length).toBeGreaterThan(0);
      expect(o.suggestedOutreach.length).toBeGreaterThan(0);
    }
  });
});
