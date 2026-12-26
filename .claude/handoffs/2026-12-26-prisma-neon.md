# Prisma as the ORM, Neon Postgres in production

Status: done
Created: 2026-12-26 · Updated: 2026-12-26
Next step: none. Set `DATABASE_URL` where the server is hosted

## Goal

The user wants Prisma as the ORM and neon.com (project `delicate-math-88383708`, branch `production`) as the database in
production. Locally and in CI the game and the tests still run on an in-memory database, without any setup.

## Done when

- [x] `npm test` and `npm run smoke` pass without `DATABASE_URL`, on an in-memory database
- [x] With `DATABASE_URL` the built server saves to Neon and reads it back after a restart
- [x] No `node:sqlite` left in `src/`
- [x] The `verify` skill is green

## Constraints

- CLAUDE.md: profiles, `atomically()`, `swapCards()`: no card doubled or lost. Never drop or reset players' data.
- Keys, player ids and database URLs never in logs, room state or commits. `.env*` files are not to be read.
- Tests must never reach the Neon database, also when `.env.local` is there.

## Context pointers

- `src/storage.ts`, `src/profiles.ts`, `src/shop.ts`, `src/trades.ts`: all synchronous on SQLite before this
- `src/rooms/LobbyRoom.ts` (`change`, `account`, messages), `CafeRoom.ts:270-300`, `LessonRoom.ts`, `TacticsRoom.ts`
- `test/trading.test.ts`, `test/crash.ts`, `test/collection.test.ts`: use the database directly

## Work packages

### WP-1 Neon and Prisma set up, schema and migration [x]
Agent: inline
### WP-2 Storage, profiles, shop, trades and rooms on Prisma, with their tests [x]
Agent: inline (one change: sync to async goes through all of them)
### WP-3 Import of an old game.db, docs, CI [x]
Agent: inline
### WP-4 Prove it on Neon [x]
Agent: inline

## Decisions

- 2026-12-26: Prisma 7 and not 8, because 8 is 4 days old and nothing says it works with Neon's adapter or PGlite
- 2026-12-26: PGlite in memory and not SQLite, so tests run the same schema, migrations and SQL as Neon
- 2026-12-26: `.env.local` isn't read by the game, so `npm start` and tests can't reach Neon by accident

## Ruled out

- Opening the database with top-level `await`: breaks loading Colyseus in mocha

## Open questions

- Is there a live server with a `game.db`? Then `npm run db:import` once
