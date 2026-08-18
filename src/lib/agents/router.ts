import type { SupabaseClient } from "@supabase/supabase-js";
import type { AgentContext, AgentResult } from "./types";
import * as analyst from "./analyst";
import * as growth from "./growth";
import * as risk from "./risk";
import * as bd from "./bd";

function detectMerchantRef(message: string): string | null {
  const hashMatch = message.match(/merchant\s*#\s*(\d{3,6})/i);
  if (hashMatch) return `#${hashMatch[1]}`;
  const midMatch = message.match(/MID-\d+/i);
  if (midMatch) return midMatch[0];
  const numberOnly = message.match(/#\s*(\d{3,6})/);
  if (numberOnly) return `#${numberOnly[1]}`;
  return null;
}

function detectTopN(message: string): number | null {
  const m = message.match(/top\s*(\d{1,3})/i);
  return m ? parseInt(m[1], 10) : null;
}

// Intent router for the agent chat. Deterministic keyword/pattern matching —
// no external LLM call — dispatching to one of four agents, each of which
// runs real queries against the org's seeded/imported data.
export async function routeMessage(
  sb: SupabaseClient,
  orgId: string,
  userId: string | null,
  message: string,
  ctx: AgentContext
): Promise<AgentResult> {
  const lower = message.toLowerCase();

  // Small talk / greetings — answer briefly and redirect, rather than
  // dumping a full data snapshot for "hi" or "how are you".
  if (
    /^\s*(hi|hey|hello|yo|sup|hola|hii+|good (morning|afternoon|evening))\b/i.test(lower) ||
    /how('?s| is|are) (it going|you|things)|what'?s up|\bthanks?\b|thank you/i.test(lower)
  ) {
    return {
      agent: "analyst",
      reply:
        "I'm a set of data agents, not a general chatbot — I don't do small talk, but I'm ready for a real question about your merchant network. Try: \"Why did merchant activity fall this month?\", \"Show me the top 20 merchants to contact\", or \"Any risk alerts?\"",
      context: ctx,
    };
  }

  if (/\barutva\b|business development|bd opportunit|fintech compan/i.test(message)) {
    return bd.bdResearch(message, ctx);
  }

  const merchantRef = detectMerchantRef(message);
  if (merchantRef) {
    return growth.explainMerchant(sb, ctx, merchantRef);
  }

  if (/create.*campaign|draft.*campaign|launch.*campaign|start.*campaign/i.test(lower)) {
    return growth.createCampaign(sb, orgId, userId, ctx);
  }

  const topN = detectTopN(lower);
  if (topN && /(merchant|contact)/i.test(lower)) {
    return growth.topMerchantsToContact(sb, ctx, topN);
  }

  if (/inactive|dormant|haven.?t transacted|gone quiet/i.test(lower) && !/risk|fraud/i.test(lower)) {
    return growth.inactiveList(sb, ctx);
  }

  if (/\brisk\b|fraud|suspicious|anomal(y|ies)|failure rate|spike/i.test(lower)) {
    return risk.riskSummary(sb, orgId, ctx);
  }

  if (/cross.?sell|upsell|credit opportunit|partner opportunit|\bopportunit(y|ies)\b/i.test(lower)) {
    return growth.opportunitiesSummary(sb, orgId, ctx);
  }

  if (/which states?|top states?|best states?|states?.*perform|state.*best/i.test(lower)) {
    return analyst.statePerformance(sb, ctx);
  }

  if (/which services?|services?.*grow|growing services?|service.*perform/i.test(lower)) {
    return analyst.serviceGrowth(sb, ctx);
  }

  if (/why.*(fall|fell|drop|declin|down)|activity.*(fall|fell|drop)|revenue.*(fall|fell|drop|declin)/i.test(lower)) {
    return analyst.whyActivityFell(sb, ctx);
  }

  return analyst.genericOverview(sb, ctx);
}
