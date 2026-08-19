import { searchBdOpportunities } from "@/lib/bdData";
import type { AgentContext, AgentResult } from "./types";

export function bdResearch(query: string, ctx: AgentContext): AgentResult {
  const results = searchBdOpportunities(query).slice(0, 5);
  const lines = [
    "Here's what I found across a curated set of Indian fintech / retail-tech players (illustrative research for this portfolio demo, not live web data):",
    "",
  ];
  results.forEach((r, i) => {
    lines.push(`${i + 1}. ${r.company} — ${r.industry}`);
    lines.push(`   Gap: ${r.gap}`);
    lines.push(`   Growth opportunity: ${r.opportunity}`);
    lines.push(`   Potential product: ${r.potentialProduct}`);
    lines.push("");
  });
  lines.push("See the BD Explorer page for the full table, including \"Strategic fit\" and suggested outreach for each.");

  return { agent: "bd", reply: lines.join("\n"), data: { results }, context: ctx };
}
