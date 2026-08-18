-- Adds: payment reconciliation (provider settlements + match results),
-- transaction idempotency, a webhook event log, and a fuller campaign
-- lifecycle with simulated performance metrics. All demo/synthetic —
-- no real payment provider is ever contacted.

-- ---------- Idempotency ----------
-- A real transaction-creation API keyed by idempotency_key: replaying the
-- same key returns the original transaction instead of creating a new one.

alter table transactions add column if not exists idempotency_key text;

create unique index if not exists idx_transactions_org_idem
  on transactions(org_id, idempotency_key)
  where idempotency_key is not null;

-- ---------- Webhook simulator ----------

create table if not exists webhook_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  transaction_id uuid references transactions(id) on delete set null,
  event_type text not null check (event_type in (
    'payment_initiated', 'provider_pending', 'payment_success', 'payment_failed', 'reconciliation_matched'
  )),
  payload jsonb not null default '{}',
  processing_status text not null default 'processed' check (processing_status in ('received', 'processed', 'failed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_webhook_events_org on webhook_events(org_id, created_at desc);

alter table webhook_events enable row level security;

create policy "manage own webhook events" on webhook_events
  for all using (org_id in (select org_id from profiles where id = auth.uid()))
  with check (org_id in (select org_id from profiles where id = auth.uid()));

-- ---------- Payment reconciliation ----------

create table if not exists provider_settlements (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  provider_transaction_id text not null,
  merchant_id uuid references merchants(id) on delete set null,
  transaction_id uuid references transactions(id) on delete set null,
  amount numeric not null default 0,
  fee numeric not null default 0,
  net_amount numeric not null default 0,
  settlement_date date not null,
  settlement_status text not null default 'settled' check (settlement_status in ('settled', 'pending', 'failed')),
  provider_reference text,
  created_at timestamptz not null default now()
);

create index if not exists idx_provider_settlements_org on provider_settlements(org_id);
create index if not exists idx_provider_settlements_txn on provider_settlements(transaction_id);

alter table provider_settlements enable row level security;

create policy "manage own provider settlements" on provider_settlements
  for all using (org_id in (select org_id from profiles where id = auth.uid()))
  with check (org_id in (select org_id from profiles where id = auth.uid()));

create table if not exists reconciliation_results (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  merchant_id uuid references merchants(id) on delete set null,
  transaction_id uuid references transactions(id) on delete cascade,
  settlement_id uuid references provider_settlements(id) on delete cascade,
  match_status text not null check (match_status in (
    'matched', 'amount_mismatch', 'status_mismatch', 'missing_provider',
    'missing_internal', 'pending', 'duplicate', 'late_settlement'
  )),
  internal_amount numeric,
  provider_amount numeric,
  difference numeric,
  internal_status text,
  provider_status text,
  explanation text not null,
  recommended_action text not null,
  status text not null default 'open' check (status in ('open', 'investigating', 'resolved')),
  created_at timestamptz not null default now()
);

create index if not exists idx_reconciliation_results_org on reconciliation_results(org_id, match_status);

alter table reconciliation_results enable row level security;

create policy "manage own reconciliation results" on reconciliation_results
  for all using (org_id in (select org_id from profiles where id = auth.uid()))
  with check (org_id in (select org_id from profiles where id = auth.uid()));

-- ---------- Campaign lifecycle + simulated performance ----------

update campaigns set status = 'sent' where status = 'active';
update campaigns set status = 'converted' where status = 'completed';

alter table campaigns drop constraint if exists campaigns_status_check;
alter table campaigns add constraint campaigns_status_check
  check (status in ('draft', 'scheduled', 'sent', 'converted'));

alter table campaigns add column if not exists sent_count int;
alter table campaigns add column if not exists engaged_count int;
alter table campaigns add column if not exists reactivated_count int;
alter table campaigns add column if not exists estimated_value numeric;

-- ---------- Reconciliation summary RPC ----------

create or replace function public.get_reconciliation_summary()
returns table (
  match_status text,
  count bigint
) language sql stable set search_path = public as $$
  select match_status, count(*) from reconciliation_results group by 1;
$$;
