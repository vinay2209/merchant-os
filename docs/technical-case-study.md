# Technical Case Study

*Architecture and implementation notes for MerchantOS — written to answer
the technical-interview questions this project is likely to prompt.*

## Architecture

Next.js 16 App Router (TypeScript, Tailwind) talking directly to Supabase
Postgres via `@supabase/ssr` — no separate backend service. Three request
shapes:

1. **Server Components** read data directly (`createClient()` from
   `src/lib/supabase/server.ts`, cookie-bound to the user's session).
2. **Server Actions** (`"use server"` functions) handle form-driven writes
   (status changes, campaign creation) without a dedicated API route.
3. **API routes** (`src/app/api/**`) handle anything a client component
   needs to call imperatively — chat, CSV import, engine runs, the
   idempotency/webhook demo endpoints.

All three use the *same* session-bound Supabase client. There is no
service-role/admin client anywhere in this codebase — every write, in every
code path, is subject to Row Level Security.

## Database & multi-tenancy

Every domain table (`merchants`, `transactions`, `opportunities`,
`risk_alerts`, `campaigns`, `provider_settlements`, `reconciliation_results`,
`webhook_events`) carries an `org_id` and an RLS policy of the shape:

```sql
using (org_id in (select org_id from profiles where id = auth.uid()))
```

Because the app never uses a service-role key, this isn't a defense-in-depth
nicety — it's the *only* tenant-isolation mechanism, enforced by Postgres
itself regardless of what the application code does or forgets to filter
by. SQL functions (the analytics RPCs) are declared without
`SECURITY DEFINER`, so they execute as the calling role and inherit the same
RLS filtering inside the function body — `select count(*) from merchants`
inside an RPC only ever sees the caller's org.

One place RLS alone isn't enough: an `insert` into `transactions` with a
`merchant_id` pointing at a *different* org's merchant would pass RLS's
`org_id` check (the new row's `org_id` matches the caller) even though the
referenced merchant belongs to someone else — a foreign key only requires
the row to exist, not that it belongs to the same tenant. The demo
transaction endpoint (`/api/demo/transactions`) explicitly re-verifies
merchant ownership before insert for this reason; see "Security" below.

## Transaction model

`transactions(id, org_id, merchant_id, service_code, amount, commission,
status, txn_date, idempotency_key, created_at)`. `status` is `success` or
`failed` (kept intentionally small — this is a demo, not a real settlement
system with `pending`/`reversed`/`refunded` states). `idempotency_key` has a
partial unique index — `unique (org_id, idempotency_key) where
idempotency_key is not null` — so most rows (bulk CSV import) pay no
uniqueness-check cost, while the demo transaction API gets real replay
protection.

## Idempotency

`POST /api/demo/transactions` looks up an existing row by
`(org_id, idempotency_key)` before inserting. On a hit, it returns the
*original* transaction with `duplicate_prevented: true` instead of creating
a new one — the standard idempotency-key pattern (as used by Stripe and
most payment APIs), demonstrated end-to-end with a UI that lets you fire the
same request twice and watch the second one get deduplicated.

## Webhook simulation

`POST /api/webhooks/payment` accepts `{ transaction_id, event_type }`,
logs every event to `webhook_events`, and — for `payment_success` /
`payment_failed` — updates the transaction's status. This models the shape
of a real provider webhook handler (log first, then apply the side effect)
without a real provider on the other end.

## Reconciliation engine

Two-phase, deliberately mirroring how real reconciliation works when a
settlement file carries your own reference ID (as most payment gateways'
`notes`/`merchant_order_id` fields do):

1. **Generate** (`src/lib/reconciliationEngine.ts::generateSettlements`) —
   for a sample of real transactions, produce a synthetic settlement row
   carrying that transaction's own id as its reference, deliberately
   varying amount/status/timing/duplication per a fixed case-weight table.
2. **Match** (`runReconciliationMatch`) — an independent pass that looks up
   each transaction's settlement(s) by that shared reference and diffs the
   fields. This is the actual reconciliation logic; phase 1 only decided
   which case each row would end up demonstrating.

A subtle bug caught during development: phase 2 originally re-queried
transactions independently (`select ... limit 800`, no explicit order),
which could return a *different* 800-row sample than phase 1's
`order by txn_date desc limit 800` — Postgres doesn't guarantee a stable
row order without a fully deterministic `ORDER BY`, and ties at the date
boundary meant the two queries didn't always agree. The fix: phase 1 now
returns the exact transaction list it used, and phase 2 takes it as a
parameter instead of re-querying. (A good example of why "just re-run the
same query" is a real footgun without a deterministic sort.)

## Analytics layer

~30 SQL functions in `supabase/migrations/`, each `language sql stable` with
`set search_path = public` pinned (closing a real Postgres security-linter
finding — an unpinned `search_path` on a function is a hijacking vector).
`src/lib/analytics.ts` wraps every RPC in a typed function and — important —
**coerces every numeric/bigint field back to a JS number**. PostgREST
serializes `numeric`/`bigint` columns as JSON strings to avoid float
precision loss; this is silently masked wherever the app does arithmetic on
the value (`n / 100000` auto-coerces a string) but breaks anything handed
the raw value directly, like a chart library. This shipped as a real bug —
a chart rendering one giant spike instead of a smooth trend — caught during
manual browser verification, not by the type checker (TypeScript trusted
the RPC's declared return type, which was wrong).

## Risk / anomaly detection

Four rule-based signals (volume drop, failure-rate spike, aggregate volume
spike, all-failure pattern) plus a z-score-based per-transaction outlier
detector — a statistically distinct signal from the aggregate volume-spike
rule (that one compares a merchant+service's daily *total* against its own
baseline; the z-score check compares individual transaction *amounts*
against that merchant+service's own historical distribution). Layered on
top: a deterministic churn score (`src/lib/churn.ts`) combining recency,
30-day volume trend, and service concentration into a weighted 0–100 score
with a factor-level explanation — explicitly *not* a trained model, by
design (see "Scalability" below on why).

## Agent architecture

Four agent modules (`src/lib/agents/{analyst,growth,risk,bd}.ts`) behind a
single deterministic router (`router.ts`) that pattern-matches the incoming
message and dispatches to a handler. Each handler runs one or more real
queries and assembles a templated natural-language response; conversational
context (the last shown merchant list, for "create a campaign for them")
threads through a small `AgentContext` object round-tripped between client
and server. No LLM API is called anywhere in this path — the entire
"agentic" behavior is intent routing + query composition + templating.

## Scalability considerations

- The Opportunity/Risk engines fire their independent sub-queries via
  `Promise.all` rather than sequentially — this mattered concretely: the
  Reset Demo Data flow originally took 16 seconds end-to-end (a chain of
  ~40 sequential round-trips), which risks exceeding a serverless
  function's execution timeout. Parallelizing the independent reads cut it
  to ~6 seconds.
- Bulk writes (CSV import, reconciliation settlement generation) are
  chunked (500–1000 rows per insert) to stay within request-size and
  connection-pool limits on Supabase's free tier.
- The churn-rescoring pass updates `merchants.risk_score` in batches of 20
  concurrent requests rather than one giant `Promise.all`, to avoid opening
  hundreds of simultaneous connections against a free-tier connection
  pooler.
- Deterministic scoring (churn, opportunity detection) was chosen over a
  trained model specifically because it requires no training data, no
  inference cost, and no model-drift monitoring — the right tradeoff for a
  portfolio-scale dataset, revisited explicitly in the product case study's
  roadmap section once real outcome data exists to validate a model against.

## Security

- RLS on every table, no service-role key anywhere in the app (see above).
- Every SQL function pins `search_path`; the one `SECURITY DEFINER` function
  (`handle_new_user`, the signup trigger) has `EXECUTE` revoked from `anon`
  and `authenticated` so it can only run via its trigger, not be called
  directly over the API.
- `findMerchantByRef` (used by the chat agent to resolve "Merchant #1301"
  from free text) strips everything but alphanumerics/space/`#`/`-` before
  interpolating into a PostgREST `.or()` filter string — that filter syntax
  treats `,` and `()` as structural, so an unsanitized value could inject
  additional filter clauses.
- `/api/demo/transactions` explicitly verifies the given `merchant_id`
  belongs to the caller's org before inserting — see "Database &
  multi-tenancy" above for why RLS alone doesn't catch this class of bug.
- No `.env*.local` file is committed; `.env.example` documents only public,
  safe-to-share variable names.

## Known limitations

- The deterministic agents cover a fixed set of question shapes — genuinely
  open-ended questions fall through to a generic overview response rather
  than a tailored answer. This is a deliberate scope choice (see the
  product case study's roadmap), not an oversight.
- The synthetic reconciliation model assumes a single payment provider;
  real networks often reconcile against several with different settlement
  cadences.
- Free-tier Supabase projects pause after a period of inactivity — reopen
  from the dashboard if the live demo appears unreachable.
