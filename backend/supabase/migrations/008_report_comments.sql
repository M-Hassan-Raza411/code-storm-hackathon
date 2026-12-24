-- Community discussion attached to civic reports. Writes are authenticated through the API.
create table if not exists public.report_comments (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 2 and 60),
  body text not null check (char_length(body) between 2 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists report_comments_report_created_idx on public.report_comments(report_id, created_at asc);
alter table public.report_comments enable row level security;
revoke all on public.report_comments from anon, authenticated;
grant all on public.report_comments to service_role;
