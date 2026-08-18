import { createClient } from "@/lib/supabase/server";
import { DeveloperTools } from "@/components/DeveloperTools";
import { Code2 } from "lucide-react";

type Endpoint = {
  method: string;
  path: string;
  purpose: string;
  auth: string;
  request: string;
  response: string;
  errors: string;
};

const ENDPOINTS: Endpoint[] = [
  {
    method: "POST",
    path: "/api/demo/transactions",
    purpose: "Create a demo transaction, honoring an idempotency_key — replaying the same key returns the original transaction.",
    auth: "Session cookie (signed-in user). Scoped to the caller's org.",
    request: `{ merchant_id, service_code, amount, idempotency_key }`,
    response: `{ transaction, duplicate_prevented: boolean }`,
    errors: "400 missing/invalid fields, 401 not authenticated, 500 database error.",
  },
  {
    method: "GET",
    path: "/api/demo/transactions/:id",
    purpose: "Fetch one transaction by id.",
    auth: "Session cookie.",
    request: "—",
    response: `{ transaction }`,
    errors: "401 not authenticated, 404 not found.",
  },
  {
    method: "POST",
    path: "/api/webhooks/payment",
    purpose: "Simulate a payment-provider webhook callback for a transaction (initiated/pending/success/failed).",
    auth: "Session cookie.",
    request: `{ transaction_id, event_type }`,
    response: `{ event, transaction }`,
    errors: "400 invalid event_type, 401 not authenticated, 404 transaction not found.",
  },
  {
    method: "POST",
    path: "/api/reconciliation/run",
    purpose: "Regenerate a synthetic settlement file against the org's transactions and run the reconciliation match.",
    auth: "Session cookie.",
    request: "—",
    response: `{ settlements: number, results: number }`,
    errors: "401 not authenticated, 500 engine failure.",
  },
  {
    method: "POST",
    path: "/api/engine/run",
    purpose: "Run the Opportunity Engine and Risk Engine against the org's current data.",
    auth: "Session cookie.",
    request: "—",
    response: `{ opportunities: number, riskAlerts: number }`,
    errors: "401 not authenticated, 500 engine failure.",
  },
  {
    method: "POST",
    path: "/api/agents/chat",
    purpose: "Route a chat message to one of the four deterministic agents (Analyst/Growth/Risk/BD) and return its reply.",
    auth: "Session cookie.",
    request: `{ message: string, context?: object }`,
    response: `{ agent, reply, data?, context }`,
    errors: "400 missing message, 401 not authenticated, 500 agent failure.",
  },
  {
    method: "POST",
    path: "/api/import/merchants",
    purpose: "Bulk-upsert merchant rows parsed from a CSV.",
    auth: "Session cookie.",
    request: `{ rows: MerchantRow[] }`,
    response: `{ inserted: number, errors: string[] }`,
    errors: "400 no/invalid rows, 401 not authenticated.",
  },
  {
    method: "POST",
    path: "/api/import/transactions",
    purpose: "Bulk-insert transaction rows parsed from a CSV, resolved against existing merchants by external_id.",
    auth: "Session cookie.",
    request: `{ rows: TransactionRow[] }`,
    response: `{ inserted: number, errors: string[] }`,
    errors: "400 no/invalid rows, 401 not authenticated.",
  },
];

export default async function DeveloperPage() {
  const supabase = await createClient();
  const { data: merchants } = await supabase.from("merchants").select("id, name").order("name").limit(15);

  return (
    <div>
      <div className="flex items-center gap-2">
        <Code2 size={20} className="text-brand" />
        <h1 className="text-xl font-semibold">Developer</h1>
      </div>
      <p className="mt-1 max-w-2xl text-sm text-neutral-500">
        Every route below is real and exercised by this app itself — nothing here is a mock for the docs page. No
        secrets are exposed; all requests use the caller&apos;s own session cookie, scoped to their org by Row Level
        Security.
      </p>

      <div className="mt-6 overflow-x-auto rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-100 text-left text-xs uppercase text-neutral-500 dark:border-neutral-900">
              <th className="px-4 py-2 font-medium">Endpoint</th>
              <th className="px-4 py-2 font-medium">Purpose</th>
              <th className="px-4 py-2 font-medium">Request</th>
              <th className="px-4 py-2 font-medium">Response</th>
              <th className="px-4 py-2 font-medium">Errors</th>
            </tr>
          </thead>
          <tbody>
            {ENDPOINTS.map((e) => (
              <tr key={e.path + e.method} className="border-b border-neutral-50 align-top last:border-0 dark:border-neutral-900">
                <td className="px-4 py-3">
                  <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs font-mono font-medium dark:bg-neutral-800">{e.method}</span>
                  <div className="mt-1 font-mono text-xs">{e.path}</div>
                </td>
                <td className="px-4 py-3 text-neutral-600 dark:text-neutral-400">{e.purpose}</td>
                <td className="px-4 py-3 font-mono text-xs text-neutral-500">{e.request}</td>
                <td className="px-4 py-3 font-mono text-xs text-neutral-500">{e.response}</td>
                <td className="px-4 py-3 text-xs text-neutral-500">{e.errors}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-8 text-sm font-medium">Try it live</h2>
      <p className="mt-1 text-sm text-neutral-500">
        These two widgets call the real endpoints above against your own data — no simulation of the simulation.
      </p>
      <div className="mt-3">
        <DeveloperTools merchants={merchants || []} />
      </div>
    </div>
  );
}
