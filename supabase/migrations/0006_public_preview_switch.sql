-- One switch to open the house to anyone with the link (read-only), for previews.
-- Turn off:  update site_setting set value = false where key = 'public_preview';
create table site_setting (
  key text primary key,
  value boolean not null
);
alter table site_setting enable row level security;
insert into site_setting (key, value) values ('public_preview', true);

create or replace function public.site_is_public() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select value from site_setting where key = 'public_preview'), false);
$$;

-- While the preview is on, signed-out visitors read as viewers (no uploads).
create or replace function public.my_role() returns member_role
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select role from member where user_id = auth.uid()),
    case when site_is_public() then 'viewer'::member_role end
  );
$$;

grant execute on function public.my_role() to anon, authenticated;
grant execute on function public.site_is_public() to anon, authenticated;
