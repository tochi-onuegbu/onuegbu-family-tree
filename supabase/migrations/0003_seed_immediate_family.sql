-- Immediate family as shared by Tochi on 4 December 2026 (mirrors src/data/seed.ts).
insert into lineage (id, name, description) values
  ('onuegbu', 'Onuegbu', 'Dad''s line, traced through his father.'),
  ('mums-family', 'Mum''s family', 'Mum''s line. Her family name and hometown are still to be added.');

insert into person (id, display_name, birth_date, birth_precision, birth_qualifier, is_living) values
  ('martin', 'Martin Chinalu Onuegbu', '1969-12-21', 'exact', 'on', true),
  ('ebere', 'Ebere Dorothy Onuegbu', '1968-12-13', 'exact', 'on', true),
  ('onyinyechi', 'Onyinyechi Tovia Onuegbu', '2000-01-01', 'year', 'about', true),
  ('tochi', 'Tochi Elvina Onuegbu', '2003-01-01', 'year', 'about', true),
  ('omasirichukwu', 'Omasirichukwu Juan Miracle Onuegbu', '2006-01-01', 'year', 'about', true),
  ('nwaezeigwe', 'Nwaezeigwe David Onuegbu', '2014-01-01', 'year', 'about', true);

insert into person_name (person_id, type, value, sort_order) values
  ('martin', 'christian', 'Martin', 0), ('martin', 'native', 'Chinalu', 1), ('martin', 'surname', 'Onuegbu', 2),
  ('ebere', 'native', 'Ebere', 0), ('ebere', 'christian', 'Dorothy', 1), ('ebere', 'married_surname', 'Onuegbu', 2),
  ('onyinyechi', 'native', 'Onyinyechi', 0), ('onyinyechi', 'christian', 'Tovia', 1), ('onyinyechi', 'surname', 'Onuegbu', 2),
  ('tochi', 'native', 'Tochi', 0), ('tochi', 'christian', 'Elvina', 1), ('tochi', 'surname', 'Onuegbu', 2),
  ('omasirichukwu', 'native', 'Omasirichukwu', 0), ('omasirichukwu', 'nickname', 'Oma', 1),
  ('omasirichukwu', 'christian', 'Juan', 2), ('omasirichukwu', 'christian', 'Miracle', 3), ('omasirichukwu', 'surname', 'Onuegbu', 4),
  ('nwaezeigwe', 'native', 'Nwaezeigwe', 0), ('nwaezeigwe', 'christian', 'David', 1), ('nwaezeigwe', 'surname', 'Onuegbu', 2);

insert into person_lineage (person_id, lineage_id) values
  ('martin', 'onuegbu'), ('ebere', 'mums-family'),
  ('onyinyechi', 'onuegbu'), ('onyinyechi', 'mums-family'),
  ('tochi', 'onuegbu'), ('tochi', 'mums-family'),
  ('omasirichukwu', 'onuegbu'), ('omasirichukwu', 'mums-family'),
  ('nwaezeigwe', 'onuegbu'), ('nwaezeigwe', 'mums-family');

insert into family_union (id, partner_a, partner_b) values ('martin-ebere', 'martin', 'ebere');

insert into parent_link (child_id, parent_id, union_id)
select c, p, 'martin-ebere'
from unnest(array['onyinyechi', 'tochi', 'omasirichukwu', 'nwaezeigwe']) as c
cross join unnest(array['martin', 'ebere']) as p;

insert into historical_era (id, name, start_date, end_date, note) values
  ('independence', 'Nigerian independence', '1960-10-01', '1960-10-01', 'Nigeria becomes independent from Britain.'),
  ('civil-war', 'Nigerian Civil War', '1967-07-06', '1970-01-15', 'The war over Biafra, fought largely across Igboland.'),
  ('fourth-republic', 'Return to civilian rule', '1999-05-29', '1999-05-29', 'Nigeria''s Fourth Republic begins.');
