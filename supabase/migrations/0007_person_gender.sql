-- Optional gender, used only for relationship words (Mother, Father, Sister...).
-- Left empty unless the family has said; the app falls back to Parent / Sibling.
alter table person add column if not exists gender text check (gender in ('female', 'male'));
update person set gender = 'male' where id = 'martin';
update person set gender = 'female' where id = 'ebere';
