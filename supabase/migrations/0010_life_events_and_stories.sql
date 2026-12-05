-- Life chronology entries each person (or their parents) can keep, and
-- stories any family member can tell about anyone.

create table life_event (
  id uuid primary key default gen_random_uuid(),
  person_id text not null references person(id) on delete cascade,
  event_date date not null,
  precision date_precision not null default 'year',
  title text not null check (length(title) between 1 and 140),
  note text check (length(note) <= 1000),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index life_event_person on life_event (person_id, event_date);
alter table life_event enable row level security;
create policy "members read life events" on life_event for select using (my_role() is not null);
create policy "self or parents write life events" on life_event for all
  using (can_edit_person(person_id)) with check (can_edit_person(person_id));
grant select on life_event to anon, authenticated;
grant insert, update, delete on life_event to authenticated;

alter table story add column if not exists author uuid default auth.uid() references auth.users(id) on delete set null;
alter table story alter column approved set default true;
create policy "members tell stories" on story for insert
  with check (auth.uid() is not null and (select role from member where user_id = auth.uid()) is not null and author = auth.uid());
create policy "authors edit own stories" on story for update using (author = auth.uid()) with check (author = auth.uid());
create policy "authors delete own stories" on story for delete using (author = auth.uid());
create policy "authors tag own stories" on story_person for insert
  with check (exists (select 1 from story s where s.id = story_id and s.author = auth.uid()));
create policy "authors untag own stories" on story_person for delete
  using (exists (select 1 from story s where s.id = story_id and s.author = auth.uid()));
