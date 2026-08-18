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
  idempotency_key: string | null;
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

export type CampaignStatus = "draft" | "scheduled" | "sent" | "converted";

export type Campaign = {
  id: string;
  org_id: string;
  name: string;
  objective: string;
  channel: "sms" | "whatsapp" | "email" | "call";
  message: string;
  target_merchant_ids: string[];
  status: CampaignStatus;
  sent_count: number | null;
  engaged_count: number | null;
  reactivated_count: number | null;
  estimated_value: number | null;
  created_at: string;
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  agent?: "analyst" | "growth" | "risk" | "bd";
  data?: unknown;
};

export type MatchStatus =
  | "matched"
  | "amount_mismatch"
  | "status_mismatch"
  | "missing_provider"
  | "missing_internal"
  | "pending"
  | "duplicate"
  | "late_settlement";

export type ReconciliationResult = {
  id: string;
  org_id: string;
  merchant_id: string | null;
  transaction_id: string | null;
  settlement_id: string | null;
  match_status: MatchStatus;
  internal_amount: number | null;
  provider_amount: number | null;
  difference: number | null;
  internal_status: string | null;
  provider_status: string | null;
  explanation: string;
  recommended_action: string;
  status: "open" | "investigating" | "resolved";
  created_at: string;
};

export type ProviderSettlement = {
  id: string;
  org_id: string;
  provider_transaction_id: string;
  merchant_id: string | null;
  transaction_id: string | null;
  amount: number;
  fee: number;
  net_amount: number;
  settlement_date: string;
  settlement_status: "settled" | "pending" | "failed";
  provider_reference: string | null;
  created_at: string;
};

export type WebhookEvent = {
  id: string;
  org_id: string;
  transaction_id: string | null;
  event_type: "payment_initiated" | "provider_pending" | "payment_success" | "payment_failed" | "reconciliation_matched";
  payload: Record<string, unknown>;
  processing_status: "received" | "processed" | "failed";
  created_at: string;
};
