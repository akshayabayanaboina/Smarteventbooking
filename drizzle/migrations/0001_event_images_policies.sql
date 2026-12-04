
create policy "Organisers upload own event images" on storage.objects for insert to authenticated
  with check (bucket_id = 'event-images' and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.has_role((select auth.uid()), 'organiser')));
create policy "Owners read own event images" on storage.objects for select to authenticated
  using (bucket_id = 'event-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
