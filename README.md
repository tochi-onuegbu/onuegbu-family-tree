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
npm install
npm run dev
# open http://localhost:3000
```

## Where the data lives

- `src/data/seed.ts`: the family as entered so far. Edit this to add people,
  unions and parent links.
- `data/local.json` and `data/uploads/`: created when someone uploads a
  picture. Personal family data, so both are git-ignored.
- `supabase/migrations/0001_init.sql`: the full database schema with
  row-level security, ready for the move to Supabase.

All reads and writes go through `src/lib/store.ts`, so moving to Supabase means
re-implementing that one file.

## Assumptions to confirm

- Birth years: Martin 1969 and Ebere 1968 (from ages 56 and 57 on 4 Dec 2026,
  with December birthdays still to come). Children's years are "about":
  Onyinyechi 2000, Tochi 2003, Omasirichukwu 2006, Nwaezeigwe 2014.
- Mum's family name, maiden name and hometown are not entered yet.
- Igbo terms (Nnọọ, Nne na nna, Ụmụnne, Ụmụaka, Di na nwunye) and the uli-style
  motifs are placeholders until the family confirms them.

## Next steps

1. Create a Supabase project, apply the migration, and swap `store.ts` over.
2. Add sign-in (magic links) and invite siblings as admins.
3. Deploy to Vercel on a private domain.
4. Add grandparents on both sides, then stories and voice notes.

## Layout

```
src/app/            pages: home, people/[id], timeline, photos, media route
src/components/     tree, person card, portrait, uli motifs, upload forms
src/lib/            types, family helpers, data store
src/data/seed.ts    the family data
supabase/           database schema
```
