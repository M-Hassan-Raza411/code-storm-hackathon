-- Community verification signals for active waterlogging reports.
-- One latest check per browser-generated voter key and report; no personal data is stored.
create table if not exists public.report_water_checks (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  voter_key text not null check (char_length(voter_key) between 16 and 100),
  condition text not null check (condition in ('still_flooded','receding','clear')),
  checked_at timestamptz not null default now(),
  unique (report_id, voter_key)
);
create index if not exists report_water_checks_report_idx on public.report_water_checks(report_id, checked_at desc);
alter table public.report_water_checks enable row level security;
revoke all on public.report_water_checks from anon, authenticated;
revoke all on public.report_water_checks from public;
grant all on public.report_water_checks to service_role;
