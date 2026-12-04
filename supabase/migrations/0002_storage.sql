-- Private bucket for photos, portraits and voice notes. Files are read
-- through signed URLs; only signed-in family members can upload.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('family-media', 'family-media', false, 20971520,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'audio/mpeg', 'audio/mp4', 'audio/webm'])
on conflict (id) do nothing;

create policy "members read family media" on storage.objects for select
  using (bucket_id = 'family-media' and public.my_role() is not null);
create policy "contributors upload family media" on storage.objects for insert
  with check (bucket_id = 'family-media' and public.my_role() in ('owner', 'admin', 'contributor'));
create policy "admins manage family media" on storage.objects for delete
  using (bucket_id = 'family-media' and public.my_role() in ('owner', 'admin'));
