-- A person's own story photo (the framed picture beside their chapters),
-- separate from their wall card and from the "Photos of X" gallery.
alter table person add column if not exists story_photo_path text;

-- Photos can be deleted by whoever uploaded them, by anyone who may edit a
-- person in the photo (themselves or their parents), and by admins.
create policy "uploader or subject deletes media" on media for delete using (
  uploaded_by = auth.uid()
  or my_role() in ('owner', 'admin')
  or exists (select 1 from media_person mp where mp.media_id = media.id and can_edit_person(mp.person_id))
);

-- The file itself: the uploader may remove what they uploaded (admins already can).
create policy "uploaders delete own files" on storage.objects for delete using (
  bucket_id = 'family-media' and owner_id = auth.uid()::text
);
