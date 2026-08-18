export type AgentName = "analyst" | "growth" | "risk" | "bd";

export type AgentContext = {
  lastMerchantIds?: string[];
  lastMerchantId?: string;
  lastListLabel?: string;
  lastCampaignObjective?: string;
};

export type AgentResult = {
  agent: AgentName;
  reply: string;
  data?: unknown;
  context: AgentContext;
};
