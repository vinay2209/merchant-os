export type Merchant = {
  id: string;
  org_id: string;
  external_id: string | null;
  name: string;
  category: string;
  state: string;
  city: string | null;
  status: "active" | "inactive" | "churned";
  risk_score: number;
  onboarded_date: string;
  created_at: string;
};

export type Transaction = {
  id: string;
  org_id: string;
  merchant_id: string;
  service_code: string;
  amount: number;
  commission: number;
  status: "success" | "failed";
  txn_date: string;
  created_at: string;
};

export type OpportunityType = "cross_sell" | "reactivation" | "upsell" | "credit" | "partner";

export type Opportunity = {
  id: string;
  org_id: string;
  merchant_id: string | null;
  type: OpportunityType;
  title: string;
  rationale: string;
  estimated_value_low: number | null;
  estimated_value_high: number | null;
  region: string | null;
  merchant_count: number | null;
  status: "open" | "actioned" | "dismissed";
  created_at: string;
};

export type RiskAlert = {
  id: string;
  org_id: string;
  merchant_id: string;
  alert_type: "volume_spike" | "volume_drop" | "failure_spike" | "suspicious_pattern";
  severity: "low" | "medium" | "high";
  description: string;
  status: "open" | "investigating" | "resolved";
  detected_at: string;
  created_at: string;
};

export type Campaign = {
  id: string;
  org_id: string;
  name: string;
  objective: string;
  channel: "sms" | "whatsapp" | "email" | "call";
  message: string;
  target_merchant_ids: string[];
  status: "draft" | "active" | "completed";
  created_at: string;
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  agent?: "analyst" | "growth" | "risk" | "bd";
  data?: unknown;
};
