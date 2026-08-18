-- Batch inputs for the deterministic churn/risk score (see src/lib/churn.ts).
-- One query for every merchant (or a single merchant via p_merchant_id) —
-- no N+1 loop needed when the Risk Engine rescoes the whole network.

create or replace function public.get_merchant_churn_inputs(p_merchant_id uuid default null)
returns table (
  merchant_id uuid,
  days_since_last_txn int,
  cur_30d_volume numeric,
  prev_30d_volume numeric,
  top_service_share numeric
) language sql stable set search_path = public as $$
  with last_txn as (
    select merchant_id, max(txn_date) as last_date from transactions group by merchant_id
  ),
  cur as (
    select merchant_id, sum(amount) as volume from transactions
    where status = 'success' and txn_date >= current_date - interval '30 days'
    group by merchant_id
  ),
  prev as (
    select merchant_id, sum(amount) as volume from transactions
    where status = 'success' and txn_date >= current_date - interval '60 days' and txn_date < current_date - interval '30 days'
    group by merchant_id
  ),
  service_totals as (
    select merchant_id, service_code, sum(amount) as svc_volume
    from transactions where status = 'success' group by merchant_id, service_code
  ),
  merchant_totals as (
    select merchant_id, sum(svc_volume) as total_volume from service_totals group by merchant_id
  ),
  top_service as (
    select st.merchant_id, max(st.svc_volume) as max_svc_volume
    from service_totals st group by st.merchant_id
  )
  select m.id,
    coalesce((current_date - lt.last_date)::int, 9999),
    coalesce(cur.volume, 0),
    coalesce(prev.volume, 0),
    case when mt.total_volume > 0 then round(ts.max_svc_volume / mt.total_volume, 3) else 0 end
  from merchants m
  left join last_txn lt on lt.merchant_id = m.id
  left join cur on cur.merchant_id = m.id
  left join prev on prev.merchant_id = m.id
  left join merchant_totals mt on mt.merchant_id = m.id
  left join top_service ts on ts.merchant_id = m.id
  where p_merchant_id is null or m.id = p_merchant_id;
$$;
