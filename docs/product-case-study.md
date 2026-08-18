# From Merchant Network to Intelligent Network

*A product case study for MerchantOS — a portfolio prototype. Presented as
independent research and a design hypothesis, not a claim that Pay1 or
Arutva requested, endorsed, or plans to build this.*

## 1. Problem

A distributed merchant network — thousands of small retailers, kirana
stores, CSCs, and mobile-recharge outlets each running DMT, AEPS, bill
payments, and a handful of other services — produces enormous transaction
volume. The operational question every such network asks is not "can we
process this?" (that's solved) but **"how do we make every merchant more
active, more profitable, and less likely to leave?"** That question is
usually answered manually: an analyst pulls a report when someone asks.

## 2. Observation

Three things are true of this kind of network, almost regardless of which
company runs it:

- The data to answer "why" already exists in the transaction table. It's
  rarely surfaced as *explanation*, only as *totals*.
- Growth opportunities (a merchant heavy on one service, absent on another)
  are visible in aggregate query results, not in any UI a growth team
  actually opens each morning.
- Reconciliation, risk monitoring, and growth reporting are usually three
  separate tools with three separate mental models, even though they're all
  reading the same underlying transactions.

## 3. Product hypothesis

**An agentic intelligence layer — one data model, four narrow deterministic
agents, and a rule-based opportunity/risk engine — captures most of the
value of a much heavier "AI platform" pitch, at a fraction of the
engineering and inference cost.** Deterministic doesn't mean unintelligent:
every agent response here is grounded in a real query, explainable end to
end, and costs nothing per call.

## 4. Merchant intelligence

The Analyst Agent answers "why did X change" by decomposing a metric into
its real contributors — service-level breakdown, state-level breakdown,
decliner-vs-grower counts — computed from the transaction table, not
approximated. Explainable KPIs on the Overview page make this the default
interaction, not a hidden feature: every number has a "Why?" link straight
into the same agent.

## 5. Risk

Two complementary anomaly signals: an aggregate one (a merchant+service's
daily volume vs. its own baseline) and a statistical one (individual
transaction amounts as z-score outliers against that merchant+service's own
distribution). Layered on top: a deterministic, three-factor churn score
(recency, volume trend, service concentration) that ships with its own
explanation, not just a number.

## 6. Growth

The Opportunity Engine turns five recognizable patterns — cross-sell,
reactivation, upsell, credit-readiness, partner/distribution gaps — into
concrete, reasoned records, each stating *why* a merchant qualifies and a
data-grounded estimate of the value at stake. Every "opportunity" traces
back to a specific SQL query result, not a hand-waved heuristic.

## 7. Reconciliation

Modeled as two independently-generated ledgers (internal transactions,
provider settlements) matched by shared reference and diffed field-by-field
— the same two-phase shape a real reconciliation system uses. Every mismatch
case a payments team actually encounters (missing either direction, amount
drift, status disagreement, duplicates, pending, late settlement) is
represented, each with a plain-language explanation and a recommended next
step.

## 8. Opportunity discovery

The same detect → explain → recommend loop, pointed outward: the Arutva
Opportunity Radar treats "what should an agentic-analytics company build
next" as a data problem, scored on a transparent, weighted rubric rather
than presented as an unranked idea list. A deterministic POC-plan generator
turns any radar entry into a structured, buildable brief in one click.

## 9. Technical architecture

See [`technical-case-study.md`](technical-case-study.md) for the full
write-up. In short: Next.js App Router, Supabase Postgres with Row Level
Security as the only tenant-isolation boundary, a thin analytics layer of
~30 SQL RPCs, and business logic (opportunity/risk/reconciliation engines,
agent router) in TypeScript on top.

## 10. Business model possibilities

If a company operating a real merchant network wanted to build something
like this: a bundled add-on to existing merchant-management tooling (seat-
or usage-based), a success-fee model on the Growth side (a cut of
incremental commission a campaign generates — directly measurable, so a
credible pitch), or a per-provider-connection pricing model on the
Reconciliation side, which tends to be the most acute, budget-visible pain
of the set.

## 11. Future roadmap (hypothetical)

- Replace the deterministic churn score with a trained classifier once
  enough real churn/retention outcome pairs exist to validate against.
- Real campaign-channel integrations (SMS/WhatsApp/email providers) behind
  the same `Campaign` data model already in place.
- Multi-provider reconciliation (today's synthetic model assumes one
  provider; real networks often reconcile against several).
- An opt-in LLM-backed narration layer *on top of* the existing deterministic
  agents for genuinely open-ended questions, keeping the deterministic path
  as the reliable, zero-cost default.
