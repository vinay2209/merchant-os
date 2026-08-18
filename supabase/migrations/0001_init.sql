-- MerchantOS schema: multi-tenant merchant intelligence & growth platform
-- Run this once against your Supabase project (SQL Editor or `supabase db push`).

create extension if not exists pgcrypto;

-- ---------- Tables ----------

create table if not exists orgs (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'My Network',
  created_at timestamptz not null default now()
);

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  org_id uuid not null references orgs(id) on delete cascade,
  full_name text,
  role text not null default 'owner',
  created_at timestamptz not null default now()
);

create table if not exists merchants (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  external_id text,
  name text not null,
  category text not null default 'General Store',
  state text not null default 'Unknown',
  city text,
  status text not null default 'active' check (status in ('active','inactive','churned')),
  risk_score numeric not null default 0,
  onboarded_date date not null default current_date,
  created_at timestamptz not null default now(),
  unique (org_id, external_id)
);

create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  merchant_id uuid not null references merchants(id) on delete cascade,
  service_code text not null check (service_code in (
    'DMT','AEPS','UTILITY_BILL','RECHARGE','INSURANCE','LENDING_REFERRAL',
    'FASTAG','CREDIT_CARD_REFERRAL','FOREX','TRAVEL_BOOKING','OTHER'
  )),
  amount numeric not null default 0,
  commission numeric not null default 0,
  status text not null default 'success' check (status in ('success','failed')),
  txn_date date not null,
  created_at timestamptz not null default now()
);

create table if not exists opportunities (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  merchant_id uuid references merchants(id) on delete cascade,
  type text not null check (type in ('cross_sell','reactivation','upsell','credit','partner')),
  title text not null,
  rationale text not null,
  estimated_value_low numeric,
  estimated_value_high numeric,
  region text,
  merchant_count int,
  status text not null default 'open' check (status in ('open','actioned','dismissed')),
  created_at timestamptz not null default now()
);

create table if not exists risk_alerts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  merchant_id uuid not null references merchants(id) on delete cascade,
  alert_type text not null check (alert_type in ('volume_spike','volume_drop','failure_spike','suspicious_pattern')),
  severity text not null default 'medium' check (severity in ('low','medium','high')),
  description text not null,
  status text not null default 'open' check (status in ('open','investigating','resolved')),
  detected_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists campaigns (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  name text not null,
  objective text not null default 'reactivation' check (objective in ('reactivation','cross_sell','upsell','credit','partner','general')),
  channel text not null default 'sms' check (channel in ('sms','whatsapp','email','call')),
  message text not null,
  target_merchant_ids uuid[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','active','completed')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- Indexes ----------

create index if not exists idx_merchants_org on merchants(org_id);
create index if not exists idx_merchants_org_state on merchants(org_id, state);
create index if not exists idx_transactions_org_date on transactions(org_id, txn_date desc);
create index if not exists idx_transactions_merchant_date on transactions(merchant_id, txn_date desc);
create index if not exists idx_transactions_org_service on transactions(org_id, service_code);
create index if not exists idx_opportunities_org on opportunities(org_id, status);
create index if not exists idx_risk_alerts_org on risk_alerts(org_id, status);
create index if not exists idx_campaigns_org on campaigns(org_id);

-- ---------- New user -> org + profile ----------

create or replace function public.handle_new_user()
returns trigger as $$
declare
  new_org_id uuid;
begin
  insert into public.orgs (name)
  values (coalesce(new.raw_user_meta_data->>'org_name', 'My Network'))
  returning id into new_org_id;

  insert into public.profiles (id, org_id, full_name, role)
  values (new.id, new_org_id, new.raw_user_meta_data->>'full_name', 'owner');

  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------- RLS ----------

alter table orgs enable row level security;
alter table profiles enable row level security;
alter table merchants enable row level security;
alter table transactions enable row level security;
alter table opportunities enable row level security;
alter table risk_alerts enable row level security;
alter table campaigns enable row level security;

create policy "view own profile" on profiles
  for select using (id = auth.uid());

create policy "update own profile" on profiles
  for update using (id = auth.uid());

create policy "view own org" on orgs
  for select using (id in (select org_id from profiles where id = auth.uid()));

create policy "update own org" on orgs
  for update using (id in (select org_id from profiles where id = auth.uid()))
  with check (id in (select org_id from profiles where id = auth.uid()));

create policy "manage own merchants" on merchants
  for all using (org_id in (select org_id from profiles where id = auth.uid()))
  with check (org_id in (select org_id from profiles where id = auth.uid()));

create policy "manage own transactions" on transactions
  for all using (org_id in (select org_id from profiles where id = auth.uid()))
  with check (org_id in (select org_id from profiles where id = auth.uid()));

create policy "manage own opportunities" on opportunities
  for all using (org_id in (select org_id from profiles where id = auth.uid()))
  with check (org_id in (select org_id from profiles where id = auth.uid()));

create policy "manage own risk alerts" on risk_alerts
  for all using (org_id in (select org_id from profiles where id = auth.uid()))
  with check (org_id in (select org_id from profiles where id = auth.uid()));

create policy "manage own campaigns" on campaigns
  for all using (org_id in (select org_id from profiles where id = auth.uid()))
  with check (org_id in (select org_id from profiles where id = auth.uid()));

-- Note: the CSV import route and Opportunity/Risk engine routes write via the
-- Supabase service-role key (server-only) after verifying the caller's session
-- and org membership in the route handler itself, which bypasses RLS by
-- design for bulk writes.

-- ---------- Analytics RPCs ----------
-- Declared without SECURITY DEFINER so they run as the calling (authenticated)
-- role and respect the RLS policies above.

create or replace function public.get_overview_stats(p_start date, p_end date)
returns table (
  total_merchants bigint,
  active_merchants bigint,
  inactive_14d bigint,
  total_volume numeric,
  total_commission numeric,
  txn_count bigint,
  open_opportunities bigint,
  open_risk_alerts bigint
) language sql stable as $$
  select
    (select count(*) from merchants),
    (select count(distinct merchant_id) from transactions
      where txn_date between p_start and p_end and status = 'success'),
    (select count(*) from merchants m where not exists (
      select 1 from transactions t where t.merchant_id = m.id
        and t.txn_date >= (current_date - interval '14 days')::date
    )),
    coalesce((select sum(amount) from transactions where txn_date between p_start and p_end and status = 'success'), 0),
    coalesce((select sum(commission) from transactions where txn_date between p_start and p_end and status = 'success'), 0),
    coalesce((select count(*) from transactions where txn_date between p_start and p_end), 0),
    (select count(*) from opportunities where status = 'open'),
    (select count(*) from risk_alerts where status = 'open');
$$;

create or replace function public.get_daily_volume_series(p_start date, p_end date)
returns table (
  day date,
  volume numeric,
  commission numeric,
  txn_count bigint,
  active_merchants bigint
) language sql stable as $$
  with days as (
    select generate_series(p_start, p_end, interval '1 day')::date as day
  ),
  tx as (
    select txn_date as day,
      sum(amount) filter (where status = 'success') as volume,
      sum(commission) filter (where status = 'success') as commission,
      count(*) as txn_count,
      count(distinct merchant_id) as active_merchants
    from transactions
    where txn_date between p_start and p_end
    group by 1
  )
  select d.day, coalesce(tx.volume, 0), coalesce(tx.commission, 0),
    coalesce(tx.txn_count, 0), coalesce(tx.active_merchants, 0)
  from days d
  left join tx on tx.day = d.day
  order by d.day;
$$;

create or replace function public.get_service_breakdown(
  p_cur_start date, p_cur_end date, p_prev_start date, p_prev_end date
)
returns table (
  service_code text,
  cur_volume numeric,
  prev_volume numeric,
  delta numeric,
  delta_pct numeric,
  cur_txn_count bigint
) language sql stable as $$
  with cur as (
    select service_code, sum(amount) as volume, count(*) as txn_count
    from transactions
    where txn_date between p_cur_start and p_cur_end and status = 'success'
    group by 1
  ),
  prev as (
    select service_code, sum(amount) as volume
    from transactions
    where txn_date between p_prev_start and p_prev_end and status = 'success'
    group by 1
  )
  select
    coalesce(cur.service_code, prev.service_code) as service_code,
    coalesce(cur.volume, 0) as cur_volume,
    coalesce(prev.volume, 0) as prev_volume,
    coalesce(cur.volume, 0) - coalesce(prev.volume, 0) as delta,
    case when coalesce(prev.volume, 0) = 0 then null
      else round(((coalesce(cur.volume, 0) - prev.volume) / prev.volume) * 100, 1)
    end as delta_pct,
    coalesce(cur.txn_count, 0) as cur_txn_count
  from cur
  full outer join prev on prev.service_code = cur.service_code
  order by delta asc nulls last;
$$;

create or replace function public.get_state_breakdown(
  p_cur_start date, p_cur_end date, p_prev_start date, p_prev_end date
)
returns table (
  state text,
  cur_volume numeric,
  prev_volume numeric,
  delta numeric,
  delta_pct numeric,
  merchant_count bigint
) language sql stable as $$
  with cur as (
    select m.state, sum(t.amount) as volume
    from transactions t join merchants m on m.id = t.merchant_id
    where t.txn_date between p_cur_start and p_cur_end and t.status = 'success'
    group by 1
  ),
  prev as (
    select m.state, sum(t.amount) as volume
    from transactions t join merchants m on m.id = t.merchant_id
    where t.txn_date between p_prev_start and p_prev_end and t.status = 'success'
    group by 1
  ),
  mc as (
    select state, count(*) as merchant_count from merchants group by 1
  )
  select
    coalesce(cur.state, prev.state) as state,
    coalesce(cur.volume, 0) as cur_volume,
    coalesce(prev.volume, 0) as prev_volume,
    coalesce(cur.volume, 0) - coalesce(prev.volume, 0) as delta,
    case when coalesce(prev.volume, 0) = 0 then null
      else round(((coalesce(cur.volume, 0) - prev.volume) / prev.volume) * 100, 1)
    end as delta_pct,
    coalesce(mc.merchant_count, 0) as merchant_count
  from cur
  full outer join prev on prev.state = cur.state
  left join mc on mc.state = coalesce(cur.state, prev.state)
  order by delta asc nulls last;
$$;

create or replace function public.get_inactive_merchants(p_days int default 14)
returns table (
  merchant_id uuid,
  name text,
  state text,
  category text,
  last_txn_date date,
  days_inactive int,
  lifetime_volume numeric
) language sql stable as $$
  select m.id, m.name, m.state, m.category,
    (select max(t.txn_date) from transactions t where t.merchant_id = m.id) as last_txn_date,
    (current_date - coalesce((select max(t.txn_date) from transactions t where t.merchant_id = m.id), m.onboarded_date))::int as days_inactive,
    coalesce((select sum(t.amount) from transactions t where t.merchant_id = m.id and t.status = 'success'), 0) as lifetime_volume
  from merchants m
  where m.status != 'churned'
    and not exists (
      select 1 from transactions t where t.merchant_id = m.id
        and t.txn_date >= (current_date - (p_days || ' days')::interval)::date
    )
  order by lifetime_volume desc;
$$;

create or replace function public.get_merchant_trend(p_merchant_id uuid, p_months int default 6)
returns table (
  month date,
  volume numeric,
  commission numeric,
  txn_count bigint
) language sql stable as $$
  with months as (
    select date_trunc('month', generate_series(
      date_trunc('month', current_date) - ((p_months - 1) || ' months')::interval,
      date_trunc('month', current_date),
      interval '1 month'
    ))::date as month
  ),
  tx as (
    select date_trunc('month', txn_date)::date as month,
      sum(amount) filter (where status = 'success') as volume,
      sum(commission) filter (where status = 'success') as commission,
      count(*) as txn_count
    from transactions
    where merchant_id = p_merchant_id
    group by 1
  )
  select m.month, coalesce(tx.volume, 0), coalesce(tx.commission, 0), coalesce(tx.txn_count, 0)
  from months m
  left join tx on tx.month = m.month
  order by m.month;
$$;

create or replace function public.get_merchant_service_summary(p_merchant_id uuid)
returns table (
  service_code text,
  volume numeric,
  commission numeric,
  txn_count bigint,
  last_txn_date date
) language sql stable as $$
  select service_code, sum(amount) filter (where status = 'success') as volume,
    sum(commission) filter (where status = 'success') as commission,
    count(*) as txn_count, max(txn_date) as last_txn_date
  from transactions
  where merchant_id = p_merchant_id
  group by 1
  order by volume desc nulls last;
$$;

create or replace function public.get_merchant_ranking(p_start date, p_end date, p_limit int default 50)
returns table (
  merchant_id uuid,
  name text,
  state text,
  category text,
  cur_volume numeric,
  txn_count bigint,
  risk_score numeric
) language sql stable as $$
  select m.id, m.name, m.state, m.category,
    coalesce(sum(t.amount) filter (where t.status = 'success' and t.txn_date between p_start and p_end), 0) as cur_volume,
    coalesce(count(t.id) filter (where t.txn_date between p_start and p_end), 0) as txn_count,
    m.risk_score
  from merchants m
  left join transactions t on t.merchant_id = m.id
  group by m.id, m.name, m.state, m.category, m.risk_score
  order by cur_volume desc
  limit p_limit;
$$;

-- Merchants with meaningful recent volume in one service but zero transactions
-- ever in another — the basis for cross-sell opportunity detection.
create or replace function public.get_service_gap_merchants(
  p_have_service text, p_missing_service text, p_days int default 90, p_min_volume numeric default 3000
)
returns table (
  merchant_id uuid,
  name text,
  state text,
  category text,
  have_service_volume numeric
) language sql stable as $$
  select m.id, m.name, m.state, m.category, sub.volume
  from merchants m
  join (
    select merchant_id, sum(amount) as volume
    from transactions
    where service_code = p_have_service and status = 'success'
      and txn_date >= (current_date - (p_days || ' days')::interval)::date
    group by merchant_id
    having sum(amount) >= p_min_volume
  ) sub on sub.merchant_id = m.id
  where not exists (
    select 1 from transactions t2
    where t2.merchant_id = m.id and t2.service_code = p_missing_service
  )
  order by sub.volume desc;
$$;

-- ---------- Opportunity & risk detection RPCs ----------

-- Inactive merchants worth prioritising for reactivation, with their typical
-- historical monthly commission so the opportunity engine can size the ask.
create or replace function public.get_reactivation_candidates(
  p_inactive_days int default 14, p_min_lifetime_volume numeric default 3000, p_limit int default 100
)
returns table (
  merchant_id uuid,
  name text,
  state text,
  category text,
  days_inactive int,
  lifetime_volume numeric,
  avg_monthly_commission numeric
) language sql stable as $$
  with inactive as (
    select m.id, m.name, m.state, m.category,
      (current_date - coalesce((select max(t.txn_date) from transactions t where t.merchant_id = m.id), m.onboarded_date))::int as days_inactive,
      coalesce((select sum(t.amount) from transactions t where t.merchant_id = m.id and t.status = 'success'), 0) as lifetime_volume
    from merchants m
    where m.status != 'churned'
      and not exists (
        select 1 from transactions t where t.merchant_id = m.id
          and t.txn_date >= (current_date - (p_inactive_days || ' days')::interval)::date
      )
  ),
  monthly as (
    select merchant_id, date_trunc('month', txn_date) as month, sum(commission) as commission
    from transactions
    where status = 'success'
    group by 1, 2
  ),
  avg_comm as (
    select merchant_id, avg(commission) as avg_monthly_commission
    from monthly
    group by merchant_id
  )
  select i.id, i.name, i.state, i.category, i.days_inactive, i.lifetime_volume,
    coalesce(ac.avg_monthly_commission, 0) as avg_monthly_commission
  from inactive i
  left join avg_comm ac on ac.merchant_id = i.id
  where i.lifetime_volume >= p_min_lifetime_volume
  order by i.lifetime_volume desc
  limit p_limit;
$$;

-- Merchants in the top decile of recent transaction volume — upsell candidates.
create or replace function public.get_upsell_candidates(p_days int default 30, p_limit int default 15)
returns table (
  merchant_id uuid,
  name text,
  state text,
  category text,
  recent_volume numeric
) language sql stable as $$
  with recent as (
    select merchant_id, sum(amount) as volume
    from transactions
    where txn_date >= (current_date - (p_days || ' days')::interval)::date and status = 'success'
    group by merchant_id
  ),
  ranked as (
    select merchant_id, volume, percent_rank() over (order by volume) as pct
    from recent
  )
  select m.id, m.name, m.state, m.category, ranked.volume
  from ranked
  join merchants m on m.id = ranked.merchant_id
  where ranked.pct >= 0.9
  order by ranked.volume desc
  limit p_limit;
$$;

-- Merchants with sustained, low-variance monthly volume — candidates for a
-- working-capital / merchant cash-advance credit product.
create or replace function public.get_credit_candidates(
  p_months int default 6, p_min_active_months int default 4,
  p_max_cv numeric default 0.5, p_min_avg_volume numeric default 3000, p_limit int default 15
)
returns table (
  merchant_id uuid,
  name text,
  state text,
  category text,
  avg_monthly_volume numeric,
  active_months bigint
) language sql stable as $$
  with monthly as (
    select merchant_id, date_trunc('month', txn_date) as month, sum(amount) as volume
    from transactions
    where status = 'success'
      and txn_date >= (current_date - (p_months || ' months')::interval)::date
    group by 1, 2
  ),
  agg as (
    select merchant_id, count(*) as active_months, avg(volume) as avg_volume, stddev_pop(volume) as sd_volume
    from monthly
    group by merchant_id
  )
  select m.id, m.name, m.state, m.category, agg.avg_volume, agg.active_months
  from agg
  join merchants m on m.id = agg.merchant_id
  where agg.active_months >= p_min_active_months
    and agg.avg_volume >= p_min_avg_volume
    and (agg.sd_volume / agg.avg_volume) <= p_max_cv
  order by agg.avg_volume desc
  limit p_limit;
$$;

-- States where a given service has low penetration across a large enough
-- merchant base — the basis for partner / distribution opportunities.
create or replace function public.get_partner_gap_segments(
  p_service_code text, p_min_merchants int default 15, p_max_penetration numeric default 0.3
)
returns table (
  state text,
  total_merchants bigint,
  using_merchants bigint,
  penetration_pct numeric,
  eligible_merchants bigint
) language sql stable as $$
  with per_state as (
    select m.state,
      count(distinct m.id) as total_merchants,
      count(distinct t.merchant_id) as using_merchants
    from merchants m
    left join transactions t on t.merchant_id = m.id and t.service_code = p_service_code
    group by m.state
  )
  select state, total_merchants, using_merchants,
    round(using_merchants::numeric / total_merchants * 100, 1) as penetration_pct,
    total_merchants - using_merchants as eligible_merchants
  from per_state
  where total_merchants >= p_min_merchants
    and using_merchants::numeric / total_merchants <= p_max_penetration
  order by eligible_merchants desc;
$$;

-- Merchants whose recent 30-day volume has dropped sharply vs. the prior 30
-- days, but who are still transacting (distinct from full inactivity above).
create or replace function public.get_volume_drop_candidates(
  p_recent_days int default 30, p_min_prior_volume numeric default 2000, p_max_ratio numeric default 0.5
)
returns table (
  merchant_id uuid,
  name text,
  recent_volume numeric,
  prior_volume numeric,
  drop_pct numeric
) language sql stable as $$
  with recent as (
    select merchant_id, sum(amount) as volume
    from transactions
    where status = 'success'
      and txn_date >= (current_date - (p_recent_days || ' days')::interval)::date
    group by merchant_id
  ),
  prior as (
    select merchant_id, sum(amount) as volume
    from transactions
    where status = 'success'
      and txn_date >= (current_date - (p_recent_days * 2 || ' days')::interval)::date
      and txn_date < (current_date - (p_recent_days || ' days')::interval)::date
    group by merchant_id
  )
  select m.id, m.name, coalesce(recent.volume, 0), prior.volume,
    round((1 - coalesce(recent.volume, 0) / prior.volume) * 100, 1) as drop_pct
  from prior
  join merchants m on m.id = prior.merchant_id
  left join recent on recent.merchant_id = prior.merchant_id
  where prior.volume >= p_min_prior_volume
    and coalesce(recent.volume, 0) <= prior.volume * p_max_ratio
    and coalesce(recent.volume, 0) > 0
  order by drop_pct desc;
$$;

-- Per-merchant volume in two comparison windows — the basis for "how many
-- merchants actually drove the decline" style analysis.
create or replace function public.get_merchant_period_deltas(
  p_cur_start date, p_cur_end date, p_prev_start date, p_prev_end date
)
returns table (
  merchant_id uuid,
  name text,
  state text,
  cur_volume numeric,
  prev_volume numeric,
  delta numeric
) language sql stable as $$
  with cur as (
    select merchant_id, sum(amount) as volume
    from transactions
    where txn_date between p_cur_start and p_cur_end and status = 'success'
    group by merchant_id
  ),
  prev as (
    select merchant_id, sum(amount) as volume
    from transactions
    where txn_date between p_prev_start and p_prev_end and status = 'success'
    group by merchant_id
  )
  select m.id, m.name, m.state,
    coalesce(cur.volume, 0) as cur_volume,
    coalesce(prev.volume, 0) as prev_volume,
    coalesce(cur.volume, 0) - coalesce(prev.volume, 0) as delta
  from merchants m
  left join cur on cur.merchant_id = m.id
  left join prev on prev.merchant_id = m.id
  where coalesce(cur.volume, 0) > 0 or coalesce(prev.volume, 0) > 0
  order by delta asc;
$$;

-- Merchants with an unusually high failure rate in the recent window.
create or replace function public.get_failure_spike_candidates(
  p_recent_days int default 30, p_min_txns int default 5, p_min_failure_rate numeric default 0.25
)
returns table (
  merchant_id uuid,
  name text,
  txn_count bigint,
  failure_rate numeric
) language sql stable as $$
  with recent as (
    select merchant_id, count(*) as txn_count,
      count(*) filter (where status = 'failed') as failed_count
    from transactions
    where txn_date >= (current_date - (p_recent_days || ' days')::interval)::date
    group by merchant_id
  )
  select m.id, m.name, recent.txn_count,
    round(recent.failed_count::numeric / recent.txn_count, 2) as failure_rate
  from recent
  join merchants m on m.id = recent.merchant_id
  where recent.txn_count >= p_min_txns
    and recent.failed_count::numeric / recent.txn_count >= p_min_failure_rate
  order by failure_rate desc;
$$;

-- A merchant+service whose average daily volume in the last few days is a
-- large multiple of its own trailing baseline — a sudden, possibly
-- suspicious, spike.
create or replace function public.get_volume_spike_candidates(
  p_recent_days int default 3, p_baseline_days int default 30, p_min_multiple numeric default 5
)
returns table (
  merchant_id uuid,
  name text,
  service_code text,
  recent_daily_avg numeric,
  baseline_daily_avg numeric,
  multiple numeric
) language sql stable as $$
  with recent as (
    select merchant_id, service_code, sum(amount) / p_recent_days as daily_avg
    from transactions
    where status = 'success'
      and txn_date >= (current_date - (p_recent_days || ' days')::interval)::date
    group by merchant_id, service_code
  ),
  baseline as (
    select merchant_id, service_code, sum(amount) / p_baseline_days as daily_avg
    from transactions
    where status = 'success'
      and txn_date >= (current_date - ((p_recent_days + p_baseline_days) || ' days')::interval)::date
      and txn_date < (current_date - (p_recent_days || ' days')::interval)::date
    group by merchant_id, service_code
  )
  select m.id, m.name, recent.service_code, recent.daily_avg, baseline.daily_avg,
    round(recent.daily_avg / baseline.daily_avg, 1) as multiple
  from recent
  join baseline on baseline.merchant_id = recent.merchant_id and baseline.service_code = recent.service_code
  join merchants m on m.id = recent.merchant_id
  where baseline.daily_avg > 50
    and recent.daily_avg >= baseline.daily_avg * p_min_multiple
  order by multiple desc;
$$;

-- Merchants whose only recent activity is failed transactions — looks like
-- probing / fraud rather than an ordinary outage.
create or replace function public.get_suspicious_failure_only(p_days int default 7, p_min_txns int default 3)
returns table (
  merchant_id uuid,
  name text,
  txn_count bigint
) language sql stable as $$
  with recent as (
    select merchant_id, count(*) as txn_count,
      count(*) filter (where status = 'failed') as failed_count
    from transactions
    where txn_date >= (current_date - (p_days || ' days')::interval)::date
    group by merchant_id
  )
  select m.id, m.name, recent.txn_count
  from recent
  join merchants m on m.id = recent.merchant_id
  where recent.txn_count >= p_min_txns and recent.failed_count = recent.txn_count
  order by recent.txn_count desc;
$$;
