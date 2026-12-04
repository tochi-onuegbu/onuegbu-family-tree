-- Onuegbu family tree: initial schema (phase 1).
-- One shared graph: people, unions and parent links, plus what describes them.
-- Apply with the Supabase CLI (`supabase db push`) or paste into the SQL editor.

create type date_precision as enum ('exact', 'month', 'year', 'decade', 'unknown');
create type date_qualifier as enum ('on', 'about', 'before', 'after');
create type name_type as enum ('native', 'christian', 'title', 'nickname', 'birth_surname', 'married_surname', 'surname');
create type union_type as enum ('traditional', 'church', 'court', 'unknown');
create type parent_link_type as enum ('biological', 'adopted', 'step', 'fostered', 'unknown');
create type member_role as enum ('owner', 'admin', 'contributor', 'viewer');
create type confidence as enum ('confirmed', 'likely', 'family_story', 'unknown');

create table lineage (
  id text primary key,
  name text not null,
  description text
);

create table place (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null check (kind in ('kindred', 'village', 'town', 'lga', 'state', 'country', 'other')),
  parent_id uuid references place(id)
);

create table person (
  id text primary key,
  display_name text not null,
  birth_date date,
  birth_precision date_precision not null default 'unknown',
  birth_qualifier date_qualifier not null default 'on',
  death_date date,
  death_precision date_precision,
  death_qualifier date_qualifier,
  is_living boolean not null default true,
  hometown_id uuid references place(id),
  birthplace_id uuid references place(id),
  bio text,
  portrait_path text,
  -- admin-only facts are hidden from contributors and viewers
  is_sensitive boolean not null default false,
  created_at timestamptz not null default now()
);

create table person_name (
  id uuid primary key default gen_random_uuid(),
  person_id text not null references person(id) on delete cascade,
  type name_type not null,
  value text not null,
  meaning text,
  sort_order int not null default 0
);

create table person_lineage (
  person_id text references person(id) on delete cascade,
  lineage_id text references lineage(id) on delete cascade,
  primary key (person_id, lineage_id)
);

create table family_union (
  id text primary key,
  partner_a text not null references person(id),
  partner_b text not null references person(id),
  types union_type[] not null default '{unknown}',
  start_date date,
  start_precision date_precision,
  end_date date,
  end_reason text check (end_reason in ('death', 'divorce', 'other')),
  wife_order int,
  story text
);

create table parent_link (
  child_id text references person(id) on delete cascade,
  parent_id text references person(id) on delete cascade,
  union_id text references family_union(id),
  type parent_link_type not null default 'biological',
  confidence confidence not null default 'confirmed',
  primary key (child_id, parent_id)
);

create table media (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null,
  caption text,
  date date,
  date_precision date_precision,
  uploaded_by uuid references auth.users(id),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table media_person (
  media_id uuid references media(id) on delete cascade,
  person_id text references person(id) on delete cascade,
  primary key (media_id, person_id)
);

create table story (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  told_by text,
  audio_path text,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table story_person (
  story_id uuid references story(id) on delete cascade,
  person_id text references person(id) on delete cascade,
  primary key (story_id, person_id)
);

create table historical_era (
  id text primary key,
  name text not null,
  start_date date not null,
  end_date date not null,
  note text
);

-- Who can sign in, their role, and which Person record is "me".
create table member (
  user_id uuid primary key references auth.users(id) on delete cascade,
  person_id text references person(id),
  role member_role not null default 'viewer'
);

-- Suggestions from contributors wait here for an admin.
create table suggestion (
  id uuid primary key default gen_random_uuid(),
  author uuid not null references auth.users(id),
  target_table text not null,
  target_id text,
  change jsonb not null,
  source text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  reviewed_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- Ancestors of a person, any depth.
create or replace function ancestors(start_id text)
returns table (person_id text, depth int) language sql stable set search_path = public as $$
  with recursive up as (
    select parent_id as person_id, 1 as depth from parent_link where child_id = start_id
    union
    select pl.parent_id, up.depth + 1 from parent_link pl join up on pl.child_id = up.person_id
  )
  select person_id, min(depth) from up group by person_id;
$$;

-- Row-level security: members only; admins write; people may update themselves.
create or replace function my_role() returns member_role language sql stable security definer set search_path = public as $$
  select role from member where user_id = auth.uid();
$$;

alter table person enable row level security;
create policy "members read people" on person for select
  using (my_role() is not null and (not is_sensitive or my_role() in ('owner', 'admin')));
create policy "admins write people" on person for all
  using (my_role() in ('owner', 'admin'));
create policy "members update themselves" on person for update
  using (id = (select person_id from member where user_id = auth.uid()));

alter table media enable row level security;
create policy "members read approved media" on media for select
  using (my_role() is not null and (approved or my_role() in ('owner', 'admin') or uploaded_by = auth.uid()));
create policy "contributors upload media" on media for insert
  with check (my_role() in ('owner', 'admin', 'contributor') and uploaded_by = auth.uid());
create policy "admins manage media" on media for update using (my_role() in ('owner', 'admin'));

alter table suggestion enable row level security;
create policy "contributors suggest" on suggestion for insert
  with check (my_role() in ('owner', 'admin', 'contributor') and author = auth.uid());
create policy "admins review" on suggestion for all using (my_role() in ('owner', 'admin'));
create policy "authors see own" on suggestion for select using (author = auth.uid());

-- The remaining tables follow the same pattern: members read, admins write.
do $$
declare t text;
begin
  foreach t in array array['lineage', 'place', 'person_name', 'person_lineage', 'family_union',
                           'parent_link', 'media_person', 'story', 'story_person', 'historical_era', 'member']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "members read" on %I for select using (my_role() is not null)', t);
    execute format('create policy "admins write" on %I for all using (my_role() in (''owner'', ''admin''))', t);
  end loop;
end $$;
