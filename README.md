# Christmas Tree for Two

A private 3D Christmas tree for two people. We decorate one tree with up to 50 ornaments. Any ornament can
carry a wish, and wish ornaments glow brighter than plain decorations. A letter ornament holds a letter to the
other person. Each ornament shows an S or G badge for who hung it.

Every wish and letter stays locked until **25 December**. The lock is enforced by the database, not the
browser, so neither of us can read the other's words early. On 25 December a list of every wish appears on the
right, and one tap opens it.

## Status

Working end to end with placeholder 3D (procedural tree, room and ornaments). Next: replace placeholders with
optimised glTF models.

- [x] 3D room and tree scene (React Three Fiber)
- [x] 50 fixed ornament slots, optimistic placing, S/G badge
- [x] Ornament picker, wish editor, letter ornament
- [x] Private login for two accounts only
- [x] Server-side lock until 25 Dec (Supabase row level security)
- [x] 25 Dec reveal: wish list panel on the right, tap to open
- [x] Background music with a mute toggle
- [ ] Real models (Sketchfab, optimised in Blender)
- [ ] Deploy

## Stack

Vite, React, TypeScript, React Three Fiber, Zustand, Supabase (Postgres, Auth, Realtime).

## Run it

```bash
npm install
cp .env.example .env     # fill in your Supabase URL and publishable key
npm run dev
```

Try the screens without logging in (dev server only, nothing is saved):

- `http://localhost:5173/?demo` shows the tree before 25 December
- `http://localhost:5173/?demo&reveal` shows the 25 December state
- the Decorate panel has three tabs: Ornaments, Lights (4 light styles) and Foot (gifts, train, cottage, snowmen). Lights and foot are shared and saved in the `tree_style` table
- `node scripts/make-light-path.mjs` re-lays the string of lights if the tree model changes
- add `&sample` to either to start with nine example ornaments; without it the demo tree is empty

## Backend

`supabase/migrations/` holds the schema. Apply it to a new Supabase project, then allow-list the two emails
from the SQL editor. The emails are never stored in this repository:

```sql
insert into public.allowed_emails (email, role) values
  ('first-person@example.com', 'S'),
  ('second-person@example.com', 'G');
```

Also turn off "Confirm email" under Authentication, Providers, Email, because Supabase's built-in mailer only
delivers to your own team. The allow-list still blocks everyone else.

The reveal moment is `settings.reveal_at` (default 25 Dec 2026, 00:00 India time). Change it with SQL.

## Music

Put an MP3 at `public/audio/song.mp3`. It is git-ignored so a copyrighted song is never published. The music
button stays disabled until the file exists.

## Privacy

This repository is public. It contains no secrets, no wishes and no email addresses. Keys live in `.env`
(ignored by git). Commits use the GitHub noreply address.

## 3D models

The tree, ornaments and room are glTF files in `public/models/`. They are exported from Blender as
`*.raw.glb` (gitignored) and compressed with:

```
npm run models
```

The 50 slot positions in `src/lib/slots.generated.json` were generated from the tree mesh in Blender.
Model authors are listed in [CREDITS.md](CREDITS.md).
