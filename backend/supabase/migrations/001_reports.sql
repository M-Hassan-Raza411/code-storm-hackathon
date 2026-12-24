create table public.reports (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('waterlogging','water_shortage','drain_blockage')),
  description text not null check (char_length(description) between 5 and 500),
  area_label text not null check (char_length(area_label) between 2 and 90),
  latitude double precision not null check (latitude between 24.5 and 25.7),
  longitude double precision not null check (longitude between 66.5 and 67.8),
  severity text not null check (severity in ('low','medium','high')),
  status text not null default 'submitted'
    check (status in ('submitted','under_review','verified','resolved','rejected')),
  source text not null default 'community' check (source in ('community','admin','demo')),
  image_path text,
  ai_category text,
  ai_summary text,
  ai_confidence real check (ai_confidence between 0 and 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  verified_at timestamptz
);

create index reports_created_at_idx on public.reports (created_at desc);
create index reports_status_idx on public.reports (status);
create index reports_type_idx on public.reports (type);

alter table public.reports enable row level security;

-- Public roles can write only the input columns and read only public-safe columns.
revoke all on public.reports from anon, authenticated;
grant insert (type, description, area_label, latitude, longitude, severity)
  on public.reports to anon, authenticated;
grant select (id, type, description, area_label, latitude, longitude, severity, status, source, created_at)
  on public.reports to anon, authenticated;

create policy reports_public_read on public.reports
  for select to anon, authenticated using (status <> 'rejected');
create policy reports_public_insert on public.reports
  for insert to anon, authenticated
  with check (status = 'submitted' and source = 'community');

-- Global flood guard: also covers direct calls made with the publishable key.
create function public.limit_report_rate() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.reports where created_at > now() - interval '1 minute') >= 30 then
    raise exception 'rate_limited';
  end if;
  new.created_at := now();
  return new;
end $$;

create trigger reports_rate_limit before insert on public.reports
  for each row execute function public.limit_report_rate();
