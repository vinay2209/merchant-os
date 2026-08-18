-- Harden functions flagged by the Supabase security linter: pin a fixed
-- search_path on every SQL RPC (prevents search_path hijacking), and stop
-- the new-user trigger function from being directly callable over the API.

alter function public.get_overview_stats(date, date) set search_path = public;
alter function public.get_daily_volume_series(date, date) set search_path = public;
alter function public.get_service_breakdown(date, date, date, date) set search_path = public;
alter function public.get_state_breakdown(date, date, date, date) set search_path = public;
alter function public.get_inactive_merchants(int) set search_path = public;
alter function public.get_merchant_trend(uuid, int) set search_path = public;
alter function public.get_merchant_service_summary(uuid) set search_path = public;
alter function public.get_merchant_ranking(date, date, int) set search_path = public;
alter function public.get_service_gap_merchants(text, text, int, numeric) set search_path = public;
alter function public.get_reactivation_candidates(int, numeric, int) set search_path = public;
alter function public.get_upsell_candidates(int, int) set search_path = public;
alter function public.get_credit_candidates(int, int, numeric, numeric, int) set search_path = public;
alter function public.get_partner_gap_segments(text, int, numeric) set search_path = public;
alter function public.get_volume_drop_candidates(int, numeric, numeric) set search_path = public;
alter function public.get_merchant_period_deltas(date, date, date, date) set search_path = public;
alter function public.get_failure_spike_candidates(int, int, numeric) set search_path = public;
alter function public.get_volume_spike_candidates(int, int, numeric) set search_path = public;
alter function public.get_suspicious_failure_only(int, int) set search_path = public;

alter function public.handle_new_user() set search_path = public;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
