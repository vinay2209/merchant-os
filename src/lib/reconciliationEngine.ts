import type { SupabaseClient } from "@supabase/supabase-js";
import { fmtMoney } from "@/lib/analytics";

// A realistic, two-phase payment reconciliation demo:
//   1. Generate synthetic provider settlement records for a sample of real
//      transactions, deliberately injecting the eight cases below — each
//      settlement carries the real transaction's id as its own reference,
//      exactly how a payment gateway's settlement file carries back your
//      own order/merchant reference (e.g. Razorpay's notes.order_id).
//   2. Match settlements against transactions by that shared reference and
//      diff amount/status independently — the actual reconciliation logic.
// All settlement data is synthetic. No real payment provider is contacted.

type Case =
  | "matched"
  | "amount_mismatch"
  | "status_mismatch"
  | "missing_provider"
  | "pending"
  | "duplicate"
  | "late_settlement";

const CASE_WEIGHTS: [Case, number][] = [
  ["matched", 0.78],
  ["amount_mismatch", 0.04],
  ["status_mismatch", 0.03],
  ["missing_provider", 0.04],
  ["pending", 0.04],
  ["duplicate", 0.02],
  ["late_settlement", 0.02],
  // remainder (~0.03) also lands on "matched" via the fallback below
];

function pickCase(): Case {
  const r = Math.random();
  let acc = 0;
  for (const [c, w] of CASE_WEIGHTS) {
    acc += w;
    if (r <= acc) return c;
  }
  return "matched";
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

type TxnRow = { id: string; merchant_id: string; amount: number; commission: number; status: string; txn_date: string };

type SettlementInsert = {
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
};

// Phase 1 — generate a synthetic settlement file against a sample of the
// org's real transactions (most recent 800), plus a handful of stray
// "missing internal transaction" settlements with no real backing order.
// Returns the exact transaction sample used, so phase 2 reconciles against
// the *same* set rather than re-querying (which, without a fully
// deterministic order, could pull a different 800-row sample and make
// everything look "missing").
export async function generateSettlements(
  sb: SupabaseClient,
  orgId: string
): Promise<{ count: number; transactions: TxnRow[] }> {
  await sb.from("reconciliation_results").delete().eq("org_id", orgId);
  await sb.from("provider_settlements").delete().eq("org_id", orgId);

  const { data: transactions, error } = await sb
    .from("transactions")
    .select("id, merchant_id, amount, commission, status, txn_date")
    .eq("status", "success")
    .order("txn_date", { ascending: false })
    .limit(800);
  if (error) throw error;

  const rows: SettlementInsert[] = [];

  for (const t of (transactions || []) as TxnRow[]) {
    const c = pickCase();
    const fee = Math.max(1, Math.round(t.amount * 0.0035));
    const base: SettlementInsert = {
      org_id: orgId,
      provider_transaction_id: `PSP-${t.id.slice(0, 8)}`,
      merchant_id: t.merchant_id,
      transaction_id: t.id,
      amount: t.amount,
      fee,
      net_amount: t.amount - fee,
      settlement_date: addDays(t.txn_date, 1),
      settlement_status: "settled",
      provider_reference: t.id,
    };

    if (c === "missing_provider") continue; // no settlement generated at all

    if (c === "amount_mismatch") {
      const drift = Math.round(t.amount * (0.01 + Math.random() * 0.03)); // 1-4% drift
      rows.push({ ...base, amount: base.amount - drift, net_amount: base.amount - drift - fee });
    } else if (c === "status_mismatch") {
      rows.push({ ...base, settlement_status: "failed" });
    } else if (c === "pending") {
      rows.push({ ...base, settlement_status: "pending", settlement_date: addDays(t.txn_date, 0) });
    } else if (c === "late_settlement") {
      rows.push({ ...base, settlement_date: addDays(t.txn_date, 12 + Math.floor(Math.random() * 8)) });
    } else if (c === "duplicate") {
      rows.push(base, { ...base, provider_transaction_id: `${base.provider_transaction_id}-DUP` });
    } else {
      rows.push(base);
    }
  }

  // A few stray settlements with no corresponding internal transaction.
  const { data: merchants } = await sb.from("merchants").select("id").eq("org_id", orgId).limit(30);
  const strayCount = Math.min(15, merchants?.length ?? 0);
  for (let i = 0; i < strayCount; i++) {
    const m = merchants![Math.floor(Math.random() * merchants!.length)];
    const amount = Math.round(500 + Math.random() * 8000);
    rows.push({
      org_id: orgId,
      provider_transaction_id: `PSP-STRAY-${i}-${Date.now()}`,
      merchant_id: m.id,
      transaction_id: null,
      amount,
      fee: Math.round(amount * 0.0035),
      net_amount: amount - Math.round(amount * 0.0035),
      settlement_date: addDays(new Date().toISOString().slice(0, 10), -Math.floor(Math.random() * 20)),
      settlement_status: "settled",
      provider_reference: null,
    });
  }

  if (rows.length > 0) {
    const CHUNK = 500;
    for (let i = 0; i < rows.length; i += CHUNK) {
      const { error: insErr } = await sb.from("provider_settlements").insert(rows.slice(i, i + CHUNK));
      if (insErr) throw insErr;
    }
  }
  return { count: rows.length, transactions: (transactions || []) as TxnRow[] };
}

// Phase 2 — match settlements to transactions by their shared reference and
// diff the independent fields. This is the actual reconciliation logic;
// phase 1 only decided which case each row would end up demonstrating.
// `transactions` must be the exact sample generateSettlements used.
export async function runReconciliationMatch(sb: SupabaseClient, orgId: string, transactions: TxnRow[]): Promise<number> {
  const { data: settlements, error: sErr } = await sb.from("provider_settlements").select("*").eq("org_id", orgId);
  if (sErr) throw sErr;

  const txnById = new Map(transactions.map((t) => [t.id, t]));
  const settlementsByTxnId = new Map<string, typeof settlements>();
  for (const s of settlements || []) {
    if (!s.transaction_id) continue;
    const list = settlementsByTxnId.get(s.transaction_id) || [];
    list.push(s);
    settlementsByTxnId.set(s.transaction_id, list);
  }

  type ResultInsert = {
    org_id: string;
    merchant_id: string | null;
    transaction_id: string | null;
    settlement_id: string | null;
    match_status: string;
    internal_amount: number | null;
    provider_amount: number | null;
    difference: number | null;
    internal_status: string | null;
    provider_status: string | null;
    explanation: string;
    recommended_action: string;
  };

  const results: ResultInsert[] = [];

  for (const t of transactions) {
    const matches = settlementsByTxnId.get(t.id) || [];

    if (matches.length === 0) {
      results.push({
        org_id: orgId,
        merchant_id: t.merchant_id,
        transaction_id: t.id,
        settlement_id: null,
        match_status: "missing_provider",
        internal_amount: t.amount,
        provider_amount: null,
        difference: null,
        internal_status: t.status,
        provider_status: null,
        explanation: `Internal transaction of ${fmtMoney(t.amount)} on ${t.txn_date} has no corresponding provider settlement record.`,
        recommended_action: "Check with the payment provider for a delayed or dropped settlement file entry.",
      });
      continue;
    }

    if (matches.length > 1) {
      const s = matches[0];
      results.push({
        org_id: orgId,
        merchant_id: t.merchant_id,
        transaction_id: t.id,
        settlement_id: s.id,
        match_status: "duplicate",
        internal_amount: t.amount,
        provider_amount: s.amount,
        difference: 0,
        internal_status: t.status,
        provider_status: s.settlement_status,
        explanation: `${matches.length} provider settlement records reference the same transaction (${t.id.slice(0, 8)}) — likely a duplicate settlement file entry.`,
        recommended_action: "Confirm with the provider which record is authoritative and request a correction on the other.",
      });
      continue;
    }

    const s = matches[0];
    const diff = Math.round((s.amount - t.amount) * 100) / 100;

    if (s.settlement_status === "pending") {
      results.push({
        org_id: orgId,
        merchant_id: t.merchant_id,
        transaction_id: t.id,
        settlement_id: s.id,
        match_status: "pending",
        internal_amount: t.amount,
        provider_amount: s.amount,
        difference: diff,
        internal_status: t.status,
        provider_status: s.settlement_status,
        explanation: `Settlement for this ${fmtMoney(t.amount)} transaction is still pending provider confirmation.`,
        recommended_action: "No action yet — recheck after the provider's next settlement cycle.",
      });
    } else if (s.settlement_status === "failed") {
      results.push({
        org_id: orgId,
        merchant_id: t.merchant_id,
        transaction_id: t.id,
        settlement_id: s.id,
        match_status: "status_mismatch",
        internal_amount: t.amount,
        provider_amount: s.amount,
        difference: diff,
        internal_status: t.status,
        provider_status: s.settlement_status,
        explanation: `Internal record shows this transaction as "${t.status}", but the provider reports settlement status "${s.settlement_status}".`,
        recommended_action: "Investigate whether the transaction should be reversed internally or the provider status is stale.",
      });
    } else if (Math.abs(diff) > 0.5) {
      results.push({
        org_id: orgId,
        merchant_id: t.merchant_id,
        transaction_id: t.id,
        settlement_id: s.id,
        match_status: "amount_mismatch",
        internal_amount: t.amount,
        provider_amount: s.amount,
        difference: diff,
        internal_status: t.status,
        provider_status: s.settlement_status,
        explanation: `Amount mismatch of ${fmtMoney(Math.abs(diff))}. Internal transaction is ${fmtMoney(t.amount)} while provider settlement is ${fmtMoney(
          s.amount
        )}. The difference may represent an unrecorded fee or a settlement adjustment. (Demo/synthetic interpretation.)`,
        recommended_action: "Reconcile the fee schedule with the provider or adjust the internal ledger entry.",
      });
    } else if (s.settlement_date > addDays(t.txn_date, 5)) {
      const daysLate = Math.round((new Date(s.settlement_date).getTime() - new Date(t.txn_date).getTime()) / 86400000);
      results.push({
        org_id: orgId,
        merchant_id: t.merchant_id,
        transaction_id: t.id,
        settlement_id: s.id,
        match_status: "late_settlement",
        internal_amount: t.amount,
        provider_amount: s.amount,
        difference: diff,
        internal_status: t.status,
        provider_status: s.settlement_status,
        explanation: `Settlement arrived ${daysLate} days after the transaction date — later than the usual 1-2 day cycle.`,
        recommended_action: "Flag with the provider if this pattern recurs for this merchant.",
      });
    } else {
      results.push({
        org_id: orgId,
        merchant_id: t.merchant_id,
        transaction_id: t.id,
        settlement_id: s.id,
        match_status: "matched",
        internal_amount: t.amount,
        provider_amount: s.amount,
        difference: diff,
        internal_status: t.status,
        provider_status: s.settlement_status,
        explanation: "Transaction and provider settlement match on amount, status, and timing.",
        recommended_action: "No action needed.",
      });
    }
  }

  // Stray settlements with no matching internal transaction.
  for (const s of settlements || []) {
    if (s.transaction_id && txnById.has(s.transaction_id)) continue;
    results.push({
      org_id: orgId,
      merchant_id: s.merchant_id,
      transaction_id: null,
      settlement_id: s.id,
      match_status: "missing_internal",
      internal_amount: null,
      provider_amount: s.amount,
      difference: null,
      internal_status: null,
      provider_status: s.settlement_status,
      explanation: `Provider settlement of ${fmtMoney(s.amount)} on ${s.settlement_date} has no corresponding internal transaction record.`,
      recommended_action: "Check for an unlogged transaction or a settlement file entry belonging to a different merchant/period.",
    });
  }

  if (results.length === 0) return 0;
  const CHUNK = 500;
  for (let i = 0; i < results.length; i += CHUNK) {
    const { error } = await sb.from("reconciliation_results").insert(results.slice(i, i + CHUNK));
    if (error) throw error;
  }
  return results.length;
}
