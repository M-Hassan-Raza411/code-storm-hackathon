drop policy if exists "Public can request tankers" on public.tanker_requests;
create policy "Public can request tankers" on public.tanker_requests for insert to anon,authenticated with check (status='queued' and driver_name is null and truck_number is null and estimated_arrival is null);
