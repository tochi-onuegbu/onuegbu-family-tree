-- Who may edit a person's profile: owners/admins, the person themselves,
-- and that person's parents (so Mum or Dad can keep a child's page up to date).

create or replace function public.my_person_id() returns text
language sql stable security definer set search_path = public as $$
  select person_id from member where user_id = auth.uid();
$$;

create or replace function public.can_edit_person(pid text) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    (select role from member where user_id = auth.uid()) in ('owner', 'admin')
    or pid = my_person_id()
    or exists (select 1 from parent_link where child_id = pid and parent_id = my_person_id())
  );
$$;
revoke execute on function public.my_person_id() from public, anon;
revoke execute on function public.can_edit_person(text) from public, anon;
grant execute on function public.my_person_id() to authenticated;
grant execute on function public.can_edit_person(text) to authenticated;

drop policy if exists "members update themselves" on person;
create policy "self or parents update" on person for update
  using (can_edit_person(id)) with check (can_edit_person(id));

create policy "self or parents edit names" on person_name for all
  using (can_edit_person(person_id)) with check (can_edit_person(person_id));

-- Invites added after someone has already signed in still link them up.
create or replace function public.link_invite() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into member (user_id, person_id, role)
  select u.id, new.person_id, new.role from auth.users u where lower(u.email) = new.email
  on conflict (user_id) do update set person_id = coalesce(member.person_id, excluded.person_id);
  return new;
end $$;
revoke execute on function public.link_invite() from public, anon, authenticated;

drop trigger if exists on_invite_saved on invite;
create trigger on_invite_saved
  after insert or update on invite
  for each row execute function public.link_invite();
