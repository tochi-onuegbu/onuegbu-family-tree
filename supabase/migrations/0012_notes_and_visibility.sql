-- 1) Family notes: anyone in the family can flag something that may not be
--    accurate on a person's page. 2) Who sees whom: each relative sees their
--    own bloodline (ancestors, everyone descended from them, and those
--    people's partners). Admins see everyone, and can show or hide a whole
--    side for one member. Enforced here, in the database, for every table.

-- ---- Per-member side overrides (admin managed) ----------------------------
-- Keyed by the member's card, so it can be set before they first sign in.
create table if not exists member_lineage_access (
  person_id text not null references person(id) on delete cascade,
  lineage_id text not null references lineage(id) on delete cascade,
  access text not null check (access in ('show', 'hide')),
  primary key (person_id, lineage_id)
);
alter table member_lineage_access enable row level security;
create policy "admins manage side access" on member_lineage_access for all
  using (my_role() in ('owner', 'admin')) with check (my_role() in ('owner', 'admin'));
create policy "members read own side access" on member_lineage_access for select using (person_id = my_person_id());
grant select, insert, update, delete on member_lineage_access to authenticated;

-- ---- Who the signed-in person may see -------------------------------------
create or replace function public.visible_person_ids() returns text[]
language plpgsql stable security definer set search_path = public as $$
declare
  r member_role;
  me text;
  ids text[];
begin
  select role, person_id into r, me from member where user_id = auth.uid();
  if r in ('owner', 'admin') then
    return array(select id from person);
  end if;
  if r is null then
    -- Not a member: only the (normally off) public preview sees anything.
    if site_is_public() then return array(select id from person); end if;
    return '{}';
  end if;
  if me is null then return '{}'; end if;

  with recursive up(id) as (
      select me
      union
      select pl.parent_id from parent_link pl join up on pl.child_id = up.id
    ),
    down(id) as (
      select id from up
      union
      select pl.child_id from parent_link pl join down on pl.parent_id = down.id
    ),
    partners as (
      select case when u.partner_a = d.id then u.partner_b else u.partner_a end as id
      from family_union u join down d on d.id in (u.partner_a, u.partner_b)
    ),
    base as (select id from down union select id from partners),
    shown as (
      select pl.person_id as id from person_lineage pl
      join member_lineage_access a on a.lineage_id = pl.lineage_id and a.person_id = me and a.access = 'show'
    ),
    -- Hiding a side hides people who belong only to hidden sides (children
    -- of both sides stay), never yourself.
    hidden as (
      select pl.person_id as id from person_lineage pl
      where pl.person_id <> me
      group by pl.person_id
      having bool_and(exists (
        select 1 from member_lineage_access a
        where a.lineage_id = pl.lineage_id and a.person_id = me and a.access = 'hide'))
    )
  select array_agg(distinct id) into ids
  from (select id from base union select id from shown) v
  where id is not null and id not in (select id from hidden);
  return coalesce(ids, '{}');
end $$;
revoke execute on function public.visible_person_ids() from public, anon;
-- anon too: it returns nothing unless the public preview is switched on.
grant execute on function public.visible_person_ids() to anon, authenticated;

create or replace function public.can_see_person(pid text) returns boolean
language sql stable security definer set search_path = public as $$
  select pid = any(visible_person_ids());
$$;
revoke execute on function public.can_see_person(text) from public, anon;
grant execute on function public.can_see_person(text) to authenticated;

-- Tagged-people checks that see past row security (so a hidden tag still counts).
create or replace function public.tags_visible(kind text, item uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case kind
    when 'story' then not exists (select 1 from story_person where story_id = item and not (person_id = any(visible_person_ids())))
    when 'media' then not exists (select 1 from media_person where media_id = item and not (person_id = any(visible_person_ids())))
  end;
$$;
revoke execute on function public.tags_visible(text, uuid) from public, anon;
grant execute on function public.tags_visible(text, uuid) to anon, authenticated;

-- ---- Read policies: replace "any member" with "people you can see" -------
drop policy if exists "members read people" on person;
create policy "members read people" on person for select using (
  my_role() is not null and id = any((select visible_person_ids()))
  and (not is_sensitive or my_role() in ('owner', 'admin'))
);
drop policy if exists "members read" on person_name;
create policy "members read" on person_name for select using (person_id = any((select visible_person_ids())));
drop policy if exists "members read" on person_lineage;
create policy "members read" on person_lineage for select using (person_id = any((select visible_person_ids())));
drop policy if exists "members read" on parent_link;
create policy "members read" on parent_link for select using (
  child_id = any((select visible_person_ids())) and parent_id = any((select visible_person_ids())));
drop policy if exists "members read" on family_union;
create policy "members read" on family_union for select using (
  partner_a = any((select visible_person_ids())) and partner_b = any((select visible_person_ids())));
drop policy if exists "members read life events" on life_event;
create policy "members read life events" on life_event for select using (person_id = any((select visible_person_ids())));

-- Stories and photos: shown only if everyone tagged in them is visible.
drop policy if exists "members read" on story_person;
create policy "members read" on story_person for select using (person_id = any((select visible_person_ids())));
drop policy if exists "members read" on story;
create policy "members read" on story for select using (my_role() is not null and tags_visible('story', id));
drop policy if exists "members read" on media_person;
create policy "members read" on media_person for select using (person_id = any((select visible_person_ids())));
drop policy if exists "members read approved media" on media;
create policy "members read approved media" on media for select using (
  my_role() is not null
  and (approved or my_role() in ('owner', 'admin') or uploaded_by = auth.uid())
  and tags_visible('media', id));

-- Files: readable only if a row you can see points at them.
drop policy if exists "members read family media" on storage.objects;
create policy "members read family media" on storage.objects for select using (
  bucket_id = 'family-media' and my_role() is not null and (
    my_role() in ('owner', 'admin')
    or exists (select 1 from public.media m where m.storage_path = name)
    or exists (select 1 from public.person p where p.portrait_path = name or p.story_photo_path = name)
  )
);

-- ---- Family notes ---------------------------------------------------------
create table if not exists note (
  id uuid primary key default gen_random_uuid(),
  person_id text not null references person(id) on delete cascade,
  topic text not null default 'other' check (topic in ('name', 'date', 'place', 'story', 'photo', 'other')),
  body text not null check (length(body) between 1 and 2000),
  author uuid default auth.uid() references auth.users(id) on delete set null,
  author_name text,
  status text not null default 'open' check (status in ('open', 'fixed')),
  created_at timestamptz not null default now()
);
create index if not exists note_person_idx on note(person_id);
alter table note enable row level security;
create policy "read notes on visible people" on note for select using (my_role() is not null and person_id = any((select visible_person_ids())));
create policy "members add notes" on note for insert with check (
  my_role() is not null and author = auth.uid() and person_id = any((select visible_person_ids())));
create policy "author or page editors update notes" on note for update using (author = auth.uid() or can_edit_person(person_id));
create policy "author or page editors delete notes" on note for delete using (author = auth.uid() or can_edit_person(person_id));
grant select, insert, update, delete on note to authenticated;

-- ---- Tidy-ups from the security check --------------------------------------
revoke execute on function public.my_person_id() from anon;
create policy "nobody reads settings directly" on site_setting for select using (false);
