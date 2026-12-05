# Christmas Tree for Two

A private 3D Christmas tree for two people. Each of us decorates our own tree with up to 50 ornaments.
Any ornament can carry a wish. Wish ornaments glow brighter than plain decorations. A special letter ornament
holds a letter to the other person.

Every wish and letter stays locked until **25 December**. The lock is enforced by the database, not the browser,
so neither of us can read the other's words early.

## Status

Work in progress. See the roadmap below.

## Roadmap

- [ ] 3D room and tree scene (React Three Fiber)
- [ ] 50 fixed ornament slots per tree, marked S or G
- [ ] Ornament picker, wish editor, letter ornament
- [ ] Private login for two accounts only
- [ ] Server-side lock until 25 Dec (Supabase row level security)
- [ ] 25 Dec reveal: wish list panel on the right, tap to open
- [ ] Background Christmas music with a mute toggle

## Stack

Vite, React, TypeScript, React Three Fiber, Supabase.

## Privacy

This repository is public. It contains no secrets and no wishes. Keys live in `.env` (ignored by git);
see `.env.example`.
