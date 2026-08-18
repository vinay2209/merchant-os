"use client";

import { useState } from "react";
import { SERVICE_CODES, serviceLabel } from "@/lib/services";
import { RefreshCw, Send, Webhook, KeyRound } from "lucide-react";

type Merchant = { id: string; name: string };
type LogEntry = { title: string; detail: string; tone: "ok" | "warn" | "info" };

function randomKey() {
  return `idem_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

export function DeveloperTools({ merchants }: { merchants: Merchant[] }) {
  const [merchantId, setMerchantId] = useState(merchants[0]?.id || "");
  const [serviceCode, setServiceCode] = useState<string>(SERVICE_CODES[0]);
  const [amount, setAmount] = useState("1500");
  const [idemKey, setIdemKey] = useState(randomKey());
  const [txnLog, setTxnLog] = useState<LogEntry[]>([]);
  const [sending, setSending] = useState(false);

  const [transactionId, setTransactionId] = useState<string | null>(null);
  const [webhookLog, setWebhookLog] = useState<LogEntry[]>([]);
  const [webhookBusy, setWebhookBusy] = useState(false);
  const [txnStatus, setTxnStatus] = useState<string | null>(null);

  async function sendTransaction() {
    setSending(true);
    try {
      const res = await fetch("/api/demo/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ merchant_id: merchantId, service_code: serviceCode, amount: Number(amount), idempotency_key: idemKey }),
      });
      const json = await res.json();
      if (!res.ok) {
        setTxnLog((l) => [{ title: "Error", detail: json.error, tone: "warn" }, ...l]);
        return;
      }
      setTransactionId(json.transaction.id);
      setTxnStatus(json.transaction.status);
      if (json.duplicate_prevented) {
        setTxnLog((l) => [
          {
            title: "Duplicate request prevented by idempotency key",
            detail: `Returned the original transaction ${json.transaction.id.slice(0, 8)} (created ${json.transaction.created_at}) instead of creating a new one.`,
            tone: "info",
          },
          ...l,
        ]);
      } else {
        setTxnLog((l) => [
          { title: "Transaction created", detail: `${json.transaction.id.slice(0, 8)} — ₹${json.transaction.amount} ${serviceLabel(serviceCode)}`, tone: "ok" },
          ...l,
        ]);
      }
    } catch {
      setTxnLog((l) => [{ title: "Request failed", detail: "Could not reach the API.", tone: "warn" }, ...l]);
    } finally {
      setSending(false);
    }
  }

  async function sendWebhook(eventType: string) {
    if (!transactionId) return;
    setWebhookBusy(true);
    try {
      const res = await fetch("/api/webhooks/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transaction_id: transactionId, event_type: eventType }),
      });
      const json = await res.json();
      if (!res.ok) {
        setWebhookLog((l) => [{ title: "Error", detail: json.error, tone: "warn" }, ...l]);
        return;
      }
      setTxnStatus(json.transaction.status);
      setWebhookLog((l) => [
        { title: eventType.replace(/_/g, " "), detail: `Transaction status is now "${json.transaction.status}".`, tone: eventType === "payment_failed" ? "warn" : "ok" },
        ...l,
      ]);
    } finally {
      setWebhookBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <KeyRound size={15} className="text-brand" />
          Idempotency demo
        </h2>
        <p className="mt-1 text-xs text-neutral-500">
          POST /api/demo/transactions with the same idempotency_key twice — the second call returns the original
          transaction instead of creating a duplicate.
        </p>

        <div className="mt-3 space-y-2">
          <select value={merchantId} onChange={(e) => setMerchantId(e.target.value)} className="w-full rounded-md border border-neutral-300 bg-transparent px-2 py-1.5 text-sm dark:border-neutral-700">
            {merchants.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <select value={serviceCode} onChange={(e) => setServiceCode(e.target.value)} className="flex-1 rounded-md border border-neutral-300 bg-transparent px-2 py-1.5 text-sm dark:border-neutral-700">
              {SERVICE_CODES.filter((s) => s !== "OTHER").map((s) => (
                <option key={s} value={s}>
                  {serviceLabel(s)}
                </option>
              ))}
            </select>
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              type="number"
              className="w-24 rounded-md border border-neutral-300 bg-transparent px-2 py-1.5 text-sm dark:border-neutral-700"
            />
          </div>
          <div className="flex gap-2">
            <input
              value={idemKey}
              readOnly
              className="flex-1 rounded-md border border-neutral-300 bg-neutral-50 px-2 py-1.5 font-mono text-xs dark:border-neutral-700 dark:bg-neutral-900"
            />
            <button
              onClick={() => setIdemKey(randomKey())}
              title="New idempotency key"
              className="rounded-md border border-neutral-300 px-2 py-1.5 text-neutral-500 hover:text-brand dark:border-neutral-700"
            >
              <RefreshCw size={14} />
            </button>
          </div>
          <button
            onClick={sendTransaction}
            disabled={sending || !merchantId}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-brand px-3 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-60"
          >
            <Send size={14} />
            Send request
          </button>
          <p className="text-xs text-neutral-400">
            Click twice without changing the key to see the duplicate get prevented. Click the refresh icon for a new key.
          </p>
        </div>

        <div className="mt-3 space-y-1.5 text-xs">
          {txnLog.map((l, i) => (
            <div key={i} className={`rounded-md border px-2 py-1.5 ${l.tone === "warn" ? "border-red-200 text-red-700 dark:border-red-900 dark:text-red-400" : l.tone === "info" ? "border-blue-200 text-blue-700 dark:border-blue-900 dark:text-blue-400" : "border-green-200 text-green-700 dark:border-green-900 dark:text-green-400"}`}>
              <div className="font-medium">{l.title}</div>
              <div className="text-neutral-500">{l.detail}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <Webhook size={15} className="text-brand" />
          Webhook simulator
        </h2>
        <p className="mt-1 text-xs text-neutral-500">
          Simulates a payment provider calling back about the transaction created on the left. No real provider is
          contacted.
        </p>

        {!transactionId ? (
          <p className="mt-4 text-sm text-neutral-500">Send a transaction on the left first.</p>
        ) : (
          <>
            <div className="mt-3 rounded-md border border-neutral-200 px-3 py-2 text-xs dark:border-neutral-800">
              Transaction <span className="font-mono">{transactionId.slice(0, 8)}</span> — status: <span className="font-medium">{txnStatus}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {["payment_initiated", "provider_pending", "payment_success", "payment_failed"].map((e) => (
                <button
                  key={e}
                  onClick={() => sendWebhook(e)}
                  disabled={webhookBusy}
                  className="rounded-full border border-neutral-300 px-3 py-1 text-xs text-neutral-600 hover:border-brand hover:text-brand disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-400"
                >
                  {e.replace(/_/g, " ")}
                </button>
              ))}
            </div>
            <div className="mt-3 space-y-1.5 text-xs">
              {webhookLog.map((l, i) => (
                <div key={i} className={`rounded-md border px-2 py-1.5 ${l.tone === "warn" ? "border-red-200 text-red-700 dark:border-red-900 dark:text-red-400" : "border-green-200 text-green-700 dark:border-green-900 dark:text-green-400"}`}>
                  <div className="font-medium capitalize">{l.title}</div>
                  <div className="text-neutral-500">{l.detail}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
