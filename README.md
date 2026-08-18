# MerchantOS — Agentic Intelligence Platform for Distributed Retail & Fintech Networks

> A portfolio prototype inspired by the merchant-network and payment infrastructure
> model of [Pay1](https://pay1.in) — **not** an official Pay1 product, and not
> affiliated with or endorsed by Pay1.

Most merchant-network dashboards answer "can we process this merchant's
transactions?" MerchantOS is built around a bigger question: **how do we make
every merchant more active, more profitable, and less likely to leave?**

Instead of a KPI tile that says "Merchant A — ₹42,000 transactions," it
produces:

> Merchant A's transactions dropped 31% this month. Main reason: DMT usage
> declined. Merchant has high utility-payment activity. Opportunity:
> introduce X service. Estimated additional monthly commission:
> ₹2,100–₹3,000. Risk: high churn probability. Recommended action: send a
> targeted reactivation campaign.

## The killer feature: talk to your merchant network

Open **Agent Chat** and ask real questions — the agents run live SQL against
your imported data and answer in natural language, then let you drill down:

> **You:** Why did merchant activity fall this month?
> **Analyst Agent:** Total transaction volume is down 6.9% month-over-month
> (₹92.7L vs ₹99.6L the prior 30 days). 110 merchants had lower volume this
> period than last, accounting for ₹19.8L in gross decline... The biggest
> contributor was Domestic Money Transfer, which fell 9.0%... Maharashtra and
> Madhya Pradesh contributed 61% of the state-level decline... 43 merchants
> have been inactive for more than 14 days. I've identified 42 high-value
> merchants worth prioritising for reactivation.
>
> **You:** Show me the top 20 merchants to contact.
> **Merchant Growth Agent:** *(real ranked list, by lifetime value)*
>
> **You:** Why should we contact Merchant #1361?
> **Merchant Growth Agent:** *(that merchant's real trend, service mix, and gaps)*
>
> **You:** Create a reactivation campaign.
> **Merchant Growth Agent:** Draft campaign created and saved to Campaigns.

**Important:** these agents are deterministic — they route your message to a
handler that runs real Postgres queries (see `src/lib/analytics.ts` and
`supabase/migrations/0001_init.sql`) and generate the narration with
templates, not an external LLM call. That was a deliberate choice for a
portfolio build: zero API cost, fully offline-capable, and every number in
every response is traceable to a query you can read.

## Four specialized agents

| Agent | Answers |
|---|---|
| **Analyst** | "Why did revenue drop?", "Which states are performing best?", "Which services are growing?" |
| **Merchant Growth** | Inactive merchants, top merchants to contact, cross-sell/reactivation/upsell/credit opportunity summaries, drafting campaigns |
| **Risk** | Volume drops, failure-rate spikes, sudden volume spikes, suspicious all-failure patterns |
| **Business Development** | "Find opportunities for Arutva in Indian fintech" — queries a curated static dataset of Indian fintech/retail-tech players and where an agentic-analytics layer could plug in |

## The Opportunity Engine

A rule-based scan (`src/lib/opportunityEngine.ts`) over every merchant's
transaction behaviour, service usage, and location, producing five kinds of
opportunity — all backed by real SQL, none hardcoded:

- **Cross-sell** — heavy usage of one service, zero usage of a related one
  (e.g. high DMT volume, no Utility Bill Payments)
- **Reactivation** — inactive 14+ days with meaningful lifetime value
- **Upsell** — top-decile recent transaction volume
- **Credit** — sustained, low-variance monthly volume (a working-capital
  underwriting signal)
- **Partner** — states where a given service has low penetration across a
  large enough merchant base (a distribution-partnership opportunity)

A companion **Risk Engine** (`src/lib/riskEngine.ts`) flags volume drops,
failure-rate spikes, sudden volume spikes, and all-failure patterns.

## Stack

Next.js 16 (App Router, TypeScript, Tailwind) + Supabase (Postgres, Auth, Row
Level Security). No separate backend service, no paid infrastructure, no
external AI API key required.

## Local setup

1. **Create a Supabase project** at [supabase.com](https://supabase.com) (free tier).
2. **Run the schema** — open the SQL Editor and run
   [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql),
   then [`supabase/migrations/0002_harden_functions.sql`](supabase/migrations/0002_harden_functions.sql).
3. **Copy env vars** — Project Settings → API → copy the Project URL and
   `anon public` key into `.env.local` (see [`.env.example`](.env.example)).
4. **Install & run**:

   ```bash
   npm install
   npm run dev
   ```

5. Sign up, then go to **Import Data**. If email confirmations are enabled on
   your Supabase project, confirm the account (or disable confirmations for
   local testing) before logging in.

## Seeing it live in under a minute

There's no live Pay1 connector here — this is a portfolio prototype. Instead:

1. Go to **Import Data**.
2. Download and import the bundled sample dataset, in order:
   [`public/sample-data/merchants_sample.csv`](public/sample-data/merchants_sample.csv)
   then
   [`public/sample-data/transactions_sample.csv`](public/sample-data/transactions_sample.csv)
   — 200 synthetic merchants across India and ~20,000 synthetic transactions,
   generated by [`scripts/generate-sample-data.mjs`](scripts/generate-sample-data.mjs)
   with deliberately engineered patterns: a DMT decline concentrated in
   Maharashtra/Gujarat, inactive high-value merchants, cross-sell gaps,
   upsell/credit candidates, low-penetration "partner" segments, and a few
   seeded risk anomalies.
3. Click **Run scan** to generate opportunities and risk alerts.
4. Open **Agent Chat** and try the quick prompts, or bring your own CSVs
   (templates are on the Import Data page) to explore your own data.

## Using your own data

CSV columns:

- `merchants.csv`: `external_id, name, category, state, city, status, onboarded_date`
- `transactions.csv`: `merchant_external_id, service_code, amount, commission, status, txn_date`

Valid `service_code` values: `DMT, AEPS, UTILITY_BILL, RECHARGE, INSURANCE,
LENDING_REFERRAL, FASTAG, CREDIT_CARD_REFERRAL, FOREX, TRAVEL_BOOKING, OTHER`.

## Multi-tenancy

Every signup gets its own workspace (org), isolated with Postgres Row Level
Security — the same pattern used for reselling this kind of platform to
multiple customers from one deployment.

## Project structure

```
src/app/dashboard/          Overview, Merchants, Opportunities, Risk, Campaigns,
                             Agent Chat, BD Explorer, Import Data, Settings
src/app/api/import/          CSV import routes (merchants, transactions)
src/app/api/engine/run/      Triggers the Opportunity + Risk engines
src/app/api/agents/chat/     Agent chat endpoint (router → 4 agent modules)
src/lib/agents/              analyst.ts, growth.ts, risk.ts, bd.ts, router.ts
src/lib/analytics.ts         Typed wrappers around the SQL analytics RPCs
src/lib/opportunityEngine.ts Rule-based opportunity generation
src/lib/riskEngine.ts        Rule-based anomaly detection
src/lib/bdData.ts            Curated BD research dataset
scripts/generate-sample-data.mjs   Regenerate the bundled synthetic dataset
supabase/migrations/          Schema, RLS policies, and ~20 analytics/detection RPCs
```
