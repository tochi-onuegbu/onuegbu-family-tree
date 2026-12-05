-- This project does not grant the API roles table access by default, so every
-- read was refused before row-level security even ran. RLS stays the gatekeeper.
grant select on family_union, historical_era, lineage, media, media_person, member,
  parent_link, person, person_lineage, person_name, place, story, story_person
  to anon, authenticated;
grant select, insert, update, delete on family_union, historical_era, lineage, media, media_person, member,
  parent_link, person, person_lineage, person_name, place, story, story_person, suggestion, invite
  to authenticated;
-- Signed-out visitors (public preview) never need the member list.
revoke select on member from anon;
