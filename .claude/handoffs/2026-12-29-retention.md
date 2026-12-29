# Three ways to keep people playing

Status: done
Created: 2026-12-29 · Updated: 2026-12-29
Next step: none

## Goal

Give players daily goals, lasting collection goals with titles, and a way to play with a specific person.

## Done when

- [x] Today's orders count, pay and swap
- [x] Milestones can be claimed and titles worn
- [x] Challenges seat both guests and invite codes bring a friend to the same café
- [x] `npm run discord` and the `together` gallery pass
- [x] The `verify` skill is green

## Constraints

- Server decides; `src/shared/` stays pure
- Saved on the profile or in memory: no Prisma migration, no new asset files

## Context pointers

- `src/rooms/CafeRoom.ts`: match rewards
- `src/nights.ts`: Night rewards
- `src/rooms/FloorRoom.ts`: seating
- `src/client/guide.ts`, `src/client/playerCard.ts`: UI entry points

## Work packages

### WP-1 Today's orders [x]
Agent: inline
Depends on: none
Files: `src/shared/orders.ts`, `src/shared/collection.ts`, `src/profiles.ts`, `src/rooms/CafeRoom.ts`, `src/nights.ts`, `src/rooms/FloorRoom.ts`, `src/client/guide.ts`, `src/client/index.ts`, `src/client/night.ts`, `test/orders.test.ts`
Do: daily orders, tracking, swap, UI
Check: `test/orders.test.ts`
Result: done, 8 passing

### WP-2 Milestones [x]
Agent: inline
Depends on: WP-1
Files: `src/shared/milestones.ts`, `src/shared/playerCard.ts`, `src/client/milestones.ts`, `test/milestones.test.ts`
Do: claimable milestones and titles
Check: `test/milestones.test.ts`
Result: done, 7 passing

### WP-3 Play together [x]
Agent: inline
Depends on: WP-2
Files: `src/invites.ts`, `src/challenges.ts`, `src/rooms/FloorRoom.ts`, `src/rooms/LobbyRoom.ts`, `src/client/playerCard.ts`, `src/client/invite.ts`, `src/client/index.ts`, `test/together.test.ts`
Do: challenges and invite codes
Check: `test/together.test.ts`, gallery `together`
Result: done, 9 passing

### WP-4 Docs and verification [x]
Agent: inline
Depends on: WP-3
Files: `GAME.md`, `Documentation/NOTES.md`, `public/privacy.html`, `scripts/art/gallery/states.mjs`
Do: document and verify
Check: verify skill, `npm run discord`
Result: typecheck ok, 398 tests passing, smoke ok, discord ok, `together` gallery ok

## Decisions

- 2026-12-29: Inline packages, because all three share `FloorRoom` and `index.ts`
- 2026-12-29: Holding moons, monsters and showdowns replace Gear and Actions orders, as starter decks have neither
- 2026-12-29: Orders and milestones start with the starter deck

## Ruled out

## Open questions
