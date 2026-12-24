-- Public report API uses the publishable key with RLS policies as the access boundary.
grant select, insert on public.reports to anon, authenticated;
grant select, insert on public.report_media to anon, authenticated;
grant select on public.report_status_history to anon, authenticated;
