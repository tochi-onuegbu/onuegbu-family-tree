# Onuegbu Family House

A private, museum-style web app for the Onuegbu family: Dad's line, Mum's line,
and everyone in between. Phase 1 of the architecture proposal.

## What works now

- **The Obi (home):** welcome hall, the family tree (Martin and Ebere with their
  four children), and the two lineages.
- **Person rooms** (`/people/<id>`): portrait, names with their types and
  meanings, a life timeline, photos, stories, and relatives with Igbo terms.
- **Profile pictures:** set from any person's room.
- **Photo uploads:** several at once, with caption, rough year and who is in
  them. Photos show in each tagged person's room, the gallery and the timeline.
- **Timeline** (`/timeline`): family births and photos set against Nigerian
  history.
- Works on phones; the tree stacks on small screens.

## Run it

Needs Node.js 20 or newer.

```bash
cp .env.example .env.local
npm install
npm run dev
# open http://localhost:3000 and sign in with an invited email
```

## Data and privacy

- Everything lives in Supabase (project `onuegbu-family-tree`): tables, photos
  (private `family-media` bucket, served through short-lived signed links) and
  sign-in.
- Sign-in is by emailed magic link. Only invited emails become members: add a
  row to the `invite` table (email, role, and their Person id) before they sign
  in for the first time.
- Roles: owner and admin edit everything and approve photos; contributors upload
  photos (held for approval); viewers browse. Everyone can set their own
  profile picture.
- Row-level security in the database enforces all of this, so the app never
  sees data a member is not allowed to see.
- Schema and seed are in `supabase/migrations/`, already applied.

## Assumptions to confirm

- Birth years: Martin 1969 and Ebere 1968 (from ages 56 and 57 on 4 Dec 2026,
  with December birthdays still to come). Children's years are "about":
  Onyinyechi 2000, Tochi 2003, Omasirichukwu 2006, Nwaezeigwe 2014.
- Mum's family name, maiden name and hometown are not entered yet.
- Igbo terms (Nnọọ, Nne na nna, Ụmụnne, Ụmụaka, Di na nwunye) and the uli-style
  motifs are placeholders until the family confirms them.

## Next steps

1. Deploy to Vercel and add its address to Supabase Auth redirect URLs.
2. An admin screen for invites and editing people.
3. Grandparents on both sides, then stories and voice notes.

## Layout

```
src/app/              pages: home, people/[id], timeline, photos, login
src/components/       tree, person card, portrait, uli motifs, upload forms
src/lib/              types, family helpers, Supabase data store
src/proxy.ts          sends signed-out visitors to /login
supabase/migrations/  schema, privacy rules, storage and family seed
```
