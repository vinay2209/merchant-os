# MerchantOS

**Turn merchant transaction data into decisions, opportunities, and actions.**

> A portfolio prototype inspired by the merchant-network and payment
> infrastructure model of [Pay1](https://pay1.in) and the AI-agent
> positioning of Arutva Technologies — **not** an official Pay1 or Arutva
> product, and not affiliated with or endorsed by either.

## Problem

A network of thousands of merchants generates a firehose of transaction data.
Most tooling stops at "can we process it?" — a KPI tile that says
`Merchant A — ₹42,000 transactions`. It doesn't answer the harder question:
**how do we make every merchant more active, more profitable, and less
likely to leave?**

## Solution

MerchantOS is an agentic intelligence layer over a merchant network's
transaction data. It runs the loop **detect → explain → recommend → act →
measure**, and on the business-development side, **research → validate →
monetize** — end to end, not as separate disconnected tools.

Instead of a dashboard tile, it produces:

> Merchant #1301's transactions dropped 31% this month. Main driver: DMT
> usage declined. Merchant has high utility-payment activity but has never
> used Insurance. Estimated additional monthly commission: ₹2,100–₹3,000.
> Risk: medium (recency + volume trend + service concentration). Recommended
> action: send a targeted reactivation campaign.

## The killer feature: talk to your merchant network

Agent Chat runs real SQL against your data and answers in natural language:

> **You:** Why did merchant activity fall this month?
> **Analyst Agent:** Total transaction volume is down 6.9% month-over-month...
> 110 merchants had lower volume this period than last... The biggest
> contributor was Domestic Money Transfer, which fell 9.0%... 43 merchants
> have been inactive for more than 14 days.
>
> **You:** Show me the top 20 merchants to contact. → *(real ranked list)*
> **You:** Why should we contact Merchant #1361? → *(that merchant's real data)*
> **You:** Create a reactivation campaign. → *(saved to Campaigns)*

These agents are **deterministic** — a router maps your message to a handler
that runs a real Postgres query and narrates the result with templates, not
an external LLM call. Zero API cost, fully explainable, every number
traceable to a query you can read.

## Features

| Area | What it does |
|---|---|
| **Agent Chat** | Analyst / Merchant Growth / Risk / Business Development agents over real data |
| **Opportunity Engine** | Cross-sell, reactivation, upsell, credit, and partner opportunities, each with a stated reason |
| **Arutva Opportunity Radar** | 6-factor scored product-opportunity hypotheses, each with a "Generate POC Plan" |
| **Payment Reconciliation** | Synthetic settlement generation + matching across 8 real-world mismatch cases |
| **Risk & Anomaly Center** | Volume drops/spikes, failure-rate spikes, z-score transaction outliers, and an explainable churn score |
| **Merchant 360** | Per-merchant trend, service mix, derived timeline, and an Action Center for at-risk merchants |
| **Campaign measurement** | Draft → simulate results (sent/engaged/reactivated, grounded in the merchant's real historical commission) |
| **Explainable KPIs** | Every Overview number has a "Why?" that asks the Analyst Agent directly |
| **Developer tools** | Idempotency-key demo, webhook simulator, and a live API reference — all against real endpoints |
| **Demo controls** | Demo Mode banner, one-click Reset, and scenario shortcuts for a reliable interview demo |

## Architecture

```mermaid
flowchart TD
    User[User] --> UI[Next.js App Router UI]
    UI --> API[API routes / Server Actions]
    API --> Auth[Supabase Auth + RLS]
    API --> Engines[Business logic layer]
    Engines --> Opp[Opportunity Engine]
    Engines --> Risk[Risk Engine + Churn Score]
    Engines --> Recon[Reconciliation Engine]
    Engines --> Agents[4 deterministic Agents]
    Opp --> DB[(Postgres / Supabase)]
    Risk --> DB
    Recon --> DB
    Agents --> DB
    Auth --> DB
```

Every table is protected by Postgres Row Level Security scoped to the
caller's org — the business-logic layer never bypasses it with a
service-role key (there isn't one in this app).

## Tech stack

Next.js 16 (App Router, TypeScript, Tailwind) + Supabase (Postgres, Auth,
Row Level Security). No separate backend service, no paid infrastructure,
no external AI API key required.

## Demo

1. Sign up, then go to **Import Data** and import the bundled sample dataset
   (or your own CSVs — templates provided).
2. Click **Run scan** to generate opportunities and risk alerts.
3. Open **Agent Chat** and try the quick prompts.
4. Explore **Reconciliation**, **Opportunity Radar**, and **Developer**.
5. Use **Settings → Reset Demo Data** any time you want a clean run.

See [`docs/product-case-study.md`](docs/product-case-study.md) for the full
narrative and [`docs/technical-case-study.md`](docs/technical-case-study.md)
for architecture/implementation detail.

## Business opportunity

The **Opportunity Radar** (`/dashboard/radar`) is this platform turned
outward: the same detect → explain → recommend pattern applied to "where
could an agentic-analytics company find its next product," scored
transparently and backed by a deterministic POC-plan generator. It's
independent research and a portfolio hypothesis, not a claim about anyone's
roadmap.

## Security

- Every table uses Postgres Row Level Security scoped to the org derived
  from the authenticated session — never a client-supplied value.
- No service-role key exists anywhere in this app; all writes go through
  the same RLS-scoped client a normal user session uses.
- All SQL functions pin `search_path` and run as the invoking role (no
  `SECURITY DEFINER` bypass except the one new-user trigger, which is
  locked down to not be directly callable).
- Every write endpoint independently verifies that referenced records
  (e.g. a merchant_id) belong to the caller's own org — RLS on the insert
  target alone doesn't guarantee that.
- See [`docs/technical-case-study.md`](docs/technical-case-study.md) for
  the full security write-up, including known limitations.

## Synthetic data disclaimer

**Everything in this app is synthetic or user-imported.** There is no live
connection to Pay1, Arutva, or any real payment provider. The bundled sample
dataset, the Reset Demo Data generator, and the reconciliation settlement
file are all generated locally. See the in-app "Demo Mode" banner.

## Local setup

1. Create a free [Supabase](https://supabase.com) project.
2. Run the migrations in `supabase/migrations/` in order (SQL Editor or
   `supabase db push`).
3. Copy `.env.example` to `.env.local` and fill in your Project URL and
   `anon public` key.
4. `npm install && npm run dev`.

Free-tier notes: if your Supabase project pauses after a period of
inactivity (a free-tier limitation), just reopen it from the Supabase
dashboard — no data is lost.

## Project structure

```
src/app/dashboard/            Overview, Merchants, Opportunities, Risk,
                               Reconciliation, Campaigns, Opportunity Radar,
                               Agent Chat, BD Explorer, Developer, Import,
                               Settings
src/app/api/                  Demo transactions/idempotency, webhooks,
                               reconciliation, engine runs, agent chat,
                               CSV import, demo reset
src/lib/agents/                analyst.ts, growth.ts, risk.ts, bd.ts, router.ts
src/lib/analytics.ts           Typed wrappers over ~30 SQL analytics RPCs
src/lib/opportunityEngine.ts   Rule-based opportunity generation
src/lib/riskEngine.ts          Anomaly detection + churn rescoring
src/lib/reconciliationEngine.ts  Synthetic settlement generation + matching
src/lib/churn.ts                Deterministic, explainable churn score
src/lib/opportunityRadar.ts     Scored BD opportunity dataset
src/lib/pocPlan.ts              Deterministic POC plan generator
src/lib/demoReset.ts            Fast synthetic reseed for Reset Demo Data
supabase/migrations/            Schema, RLS policies, and all SQL RPCs
scripts/generate-sample-data.mjs  Regenerate the bundled sample dataset
docs/                           Product and technical case studies
```
