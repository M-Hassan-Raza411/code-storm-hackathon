-- Paani Alert civic operations: urgency, votes, proof-of-fix, tanker queue.
do $$ declare c record; begin
  for c in select conname from pg_constraint where conrelid='public.reports'::regclass and contype='c' and pg_get_constraintdef(oid) ilike '%type%' loop execute format('alter table public.reports drop constraint %I', c.conname); end loop;
  alter table public.reports add constraint reports_type_civic_check check (type in ('waterlogging','water_shortage','drain_blockage','pipe_leak','open_manhole'));
end $$;
alter table public.reports add column if not exists urgency_score smallint check (urgency_score between 1 and 10);
alter table public.reports add column if not exists water_depth text check (water_depth in ('ankle','knee','submerged'));
alter table public.reports add column if not exists upvote_count integer not null default 0;
alter table public.reports add column if not exists ai_flag text check (ai_flag in ('spam','irrelevant','possible_duplicate'));
alter table public.reports add column if not exists duplicate_of uuid references public.reports(id) on delete set null;
alter table public.report_media add column if not exists photo_stage text not null default 'initial' check (photo_stage in ('initial','before_fix','after_fix'));

create table if not exists public.report_votes (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  voter_key text not null,
  created_at timestamptz not null default now(),
  unique(report_id, voter_key)
);
create index if not exists report_votes_report_id_idx on public.report_votes(report_id);

create table if not exists public.tanker_requests (
  id uuid primary key default gen_random_uuid(),
  requester_name text not null,
  phone text not null,
  neighborhood text not null,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  capacity_gallons integer not null check (capacity_gallons in (1000,2000)),
  group_order boolean not null default false,
  group_code text,
  group_size integer not null default 1 check (group_size between 1 and 20),
  status text not null default 'queued' check (status in ('queued','assigned','en_route','arrived','completed','cancelled')),
  queue_position integer,
  estimated_arrival timestamptz,
  driver_name text,
  truck_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tanker_queue_idx on public.tanker_requests(status, created_at);
create index if not exists tanker_group_idx on public.tanker_requests(group_code) where group_code is not null;

alter table public.report_votes enable row level security;
alter table public.tanker_requests enable row level security;
revoke all on public.report_votes from anon, authenticated;
revoke all on public.tanker_requests from anon, authenticated;
revoke all on public.report_votes from anon, authenticated;
grant insert (report_id, voter_key) on public.report_votes to anon, authenticated;
revoke all on public.tanker_requests from anon, authenticated;
grant select (id, neighborhood, latitude, longitude, capacity_gallons, group_order, group_code, group_size, status, queue_position, estimated_arrival, driver_name, truck_number, created_at, updated_at) on public.tanker_requests to anon, authenticated;
grant insert (requester_name, phone, neighborhood, latitude, longitude, capacity_gallons, group_order, group_code, group_size) on public.tanker_requests to anon, authenticated;
create policy "Public can create report votes" on public.report_votes for insert to anon, authenticated with check (true);
create policy "Public can read tanker queue" on public.tanker_requests for select to anon, authenticated using (true);
create policy "Public can request tankers" on public.tanker_requests for insert to anon, authenticated with check (true);

create or replace function public.refresh_report_upvote_count() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if TG_OP = 'DELETE' then
    update public.reports set upvote_count = (select count(*) from public.report_votes where report_id = old.report_id) where id = old.report_id;
    return old;
  else
    update public.reports set upvote_count = (select count(*) from public.report_votes where report_id = new.report_id) where id = new.report_id;
    return new;
  end if;
end; $$;
drop trigger if exists report_votes_count_insert on public.report_votes;
create trigger report_votes_count_insert after insert on public.report_votes for each row execute function public.refresh_report_upvote_count();
drop trigger if exists report_votes_count_delete on public.report_votes;
create trigger report_votes_count_delete after delete on public.report_votes for each row execute function public.refresh_report_upvote_count();

-- Public clients may only insert; privileged service role owns queue dispatch and report moderation.

create or replace function public.assign_tanker_queue_position() returns trigger language plpgsql security definer set search_path = public as $$
declare existing_position integer;
begin
  perform pg_advisory_xact_lock(hashtext('paani-tanker-queue'));
  if new.group_order and new.group_code is not null then
    select queue_position into existing_position from public.tanker_requests where group_code = new.group_code and status in ('queued','assigned','en_route') order by created_at limit 1;
  end if;
  if existing_position is not null then
    new.queue_position := existing_position;
    update public.tanker_requests set group_size = least(20, group_size + new.group_size), updated_at = now() where group_code = new.group_code and status in ('queued','assigned','en_route');
  else
    select coalesce(max(queue_position),0)+1 into new.queue_position from public.tanker_requests where status in ('queued','assigned','en_route');
  end if;
  new.status := 'queued';
  new.estimated_arrival := null;
  new.driver_name := null;
  new.truck_number := null;
  return new;
end; $$;
drop trigger if exists tanker_queue_position_before_insert on public.tanker_requests;
create trigger tanker_queue_position_before_insert before insert on public.tanker_requests for each row execute function public.assign_tanker_queue_position();
