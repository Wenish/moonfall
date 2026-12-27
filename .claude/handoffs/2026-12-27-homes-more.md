# Homes, part 2: worn cards on Windows, colors, sending guests out, trading furniture

Status: active
Created: 2026-12-27 · Updated: 2026-12-27
Next step: WP-4

## Goal

Cards with a grade below 10 no longer freeze Chrome on Windows. Owners color the walls and floor of their rooms and send guests out,
and players trade furniture like cards.

## Done when

- [x] A worn card shows within 2 seconds in Chrome on Windows with Direct3D, and looks as before
- [ ] Two browsers: a room in other colors, a guest sent out who can't come straight back, furniture for a card
- [ ] Tests for all three rules, `GAME.md`, `NOTES.md`, `CLAUDE.md`, `privacy.html`, `terms.html` are current
- [ ] The `verify` skill and `npm run discord` are green, pushed once at the end

## Constraints

- A push ends the matches being played: push once, at the end.
- The migration only adds columns with a default. Rooms saved before look as they did.
- No new assets: about 100 KB are left below 20 MB.

## Work packages

### WP-1 Worn cards: a shader Direct3D compiles quickly [x]
Files: `src/client/wear.ts`
Result: six layers in place of one shader, started while the game loads. In Chrome with Direct3D 21 worn cards show at once, and old and new
look the same side by side.

### WP-2 Colors of walls and floors [x]
Files: `prisma/`, `src/homes.ts`, `src/shared/home.ts`, `src/rooms/HomeRoom.ts`, `src/client/home.ts`, `src/client/furnish.ts`

### WP-3 Sending guests out [x]
Files: `src/rooms/HomeRoom.ts`, `src/lift.ts`, `src/client/index.ts`

### WP-4 Trading furniture [ ]
Files: `src/shared/trading.ts`, `src/trades.ts`, `src/profiles.ts`, `src/client/trade.ts`

### WP-5 Documents, pictures, the whole flow in two browsers, push [ ]

## Decisions

- 2026-12-27: Colors are free. Whoever is sent out can't come back for a while, or an open room would let them straight in again.
- 2026-12-27: Only furniture from the inventory can be traded: what stands in a room is packed up first.

## Ruled out

## Open questions
