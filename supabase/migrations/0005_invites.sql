-- Invite-only membership: an admin adds an email here; when that person signs
-- in for the first time they become a member with the given role and are
-- linked to their own Person record.
create table invite (
  email text primary key check (email = lower(email)),
  role member_role not null default 'viewer',
  person_id text references person(id),
  created_at timestamptz not null default now()
);
alter table invite enable row level security;
create policy "admins manage invites" on invite for all using (my_role() in ('owner', 'admin'));

create or replace function public.claim_invite() returns trigger
language plpgsql security definer set search_path = public as $$
declare inv invite;
begin
  select * into inv from invite where email = lower(new.email);
  if found then
    insert into member (user_id, person_id, role) values (new.id, inv.person_id, inv.role)
    on conflict (user_id) do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.claim_invite() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.claim_invite();

-- Contributors may tag people in photos they uploaded themselves.
create policy "uploaders tag own media" on media_person for insert
  with check (exists (select 1 from media m where m.id = media_id and m.uploaded_by = auth.uid()));

-- Any member may upload a profile picture into portraits/; the person-table
-- policies decide whose record it can be attached to.
create policy "members upload portraits" on storage.objects for insert
  with check (bucket_id = 'family-media' and (storage.foldername(name))[1] = 'portraits' and public.my_role() is not null);
