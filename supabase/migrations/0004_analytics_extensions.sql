-- Small set of additional analytics RPCs: total historical monthly commission
-- for a set of merchants (used to size simulated campaign results against
-- real transaction history), and a z-score based per-transaction outlier
-- detector (a statistically distinct signal from the existing aggregate
-- volume-spike detection in the Risk Engine).

create or replace function public.get_merchants_total_avg_monthly_commission(p_merchant_ids uuid[])
returns numeric language sql stable set search_path = public as $$
  with monthly as (
    select merchant_id, date_trunc('month', txn_date) as month, sum(commission) as commission
    from transactions
    where merchant_id = any(p_merchant_ids) and status = 'success'
    group by 1, 2
  ),
  avg_per_merchant as (
    select merchant_id, avg(commission) as avg_monthly
    from monthly
    group by merchant_id
  )
  select coalesce(sum(avg_monthly), 0) from avg_per_merchant;
$$;

create or replace function public.get_transaction_amount_outliers(p_days int default 30, p_z_threshold numeric default 3)
returns table (
  transaction_id uuid,
  merchant_id uuid,
  name text,
  service_code text,
  amount numeric,
  mean_amount numeric,
  stddev_amount numeric,
  zscore numeric,
  txn_date date
) language sql stable set search_path = public as $$
  with stats as (
    select merchant_id, service_code, avg(amount) as mean_amt, stddev_pop(amount) as sd_amt
    from transactions
    where status = 'success'
    group by merchant_id, service_code
    having count(*) >= 5 and stddev_pop(amount) > 0
  )
  select t.id, t.merchant_id, m.name, t.service_code, t.amount, s.mean_amt, s.sd_amt,
    round((t.amount - s.mean_amt) / s.sd_amt, 2) as zscore,
    t.txn_date
  from transactions t
  join stats s on s.merchant_id = t.merchant_id and s.service_code = t.service_code
  join merchants m on m.id = t.merchant_id
  where t.status = 'success'
    and t.txn_date >= (current_date - (p_days || ' days')::interval)::date
    and abs((t.amount - s.mean_amt) / s.sd_amt) >= p_z_threshold
  order by abs((t.amount - s.mean_amt) / s.sd_amt) desc
  limit 50;
$$;
