# See where effects go: lines, rings and signs on the table

Status: done
Created: 2027-01-02 · Updated: 2027-01-02
Next step: none

## Goal

Without reading, everyone sees whom an effect hits and what it does there: before you play, while the other player aims, and after it
happened. The table stays calm, without new texts.

## Done when

- [x] Every event of an effect says whom it touched, and the forecast gives the same before it's played
- [x] The other player, spectators and a partner see live what somebody aims at, never the card
- [x] Lines, rings and signs on the table, looked at on a desktop, as a spectator and in a window the size of a phone
- [x] The `verify` skill is green

## Constraints

- No new texts in a match. One sign for each monster at most, none where the forecast has a cross or a number.
- Rules and balance don't change, bots stay as fast: nothing is compared in trials (`match.trial`).
- Before the change: `scripts/balance.ts 40` took 2m55s for 5760 games.

## Context pointers

- `src/shared/rules.ts`: `perform()`, `activate()`, `resolveTop()`, `fire*()`
- `src/shared/forecast.ts`: `viewOf()`, `playOut()`
- `src/rooms/CafeRoom.ts`: `matchMessages`, `schedule()`
- `src/client/index.ts`: `drawAim()`, `drawCause()`, `drawShowdown()`, `showCauses()`

## Work packages

### WP-1 Rules and forecast [x]
Agent: inline
Files: `src/shared/rules.ts`, `src/shared/forecast.ts`, tests
Check: `test/rules.test.ts`, `test/forecast.test.ts`

### WP-2 Aiming live [x]
Agent: inline
Files: `src/rooms/CafeRoom.ts`, `test/CafeRoom.test.ts`

### WP-3 Client [x]
Agent: inline
Depends on: WP-1, WP-2
Files: `src/client/reach.ts`, `index.ts`, `played.ts`, `actions.ts`, `forecast.ts`, `scripts/art/gallery/states.mjs`
Check: `states.mjs <folder> aims`

### WP-4 Documentation [x]
Agent: inline
Files: `GAME.md`, `Documentation/NOTES.md`, `CLAUDE.md`

## Decisions

- 2027-01-02: the user wants aiming to be seen live by everyone, and a line, a ring and a small sign at whoever is hit

## Ruled out

- `scripts/balance.ts 14` once ran out of memory after 6.5 minutes (normally about one). It didn't happen again in over 20,000 games, with
  and without this change. The cause is unknown: if it comes back, look for a match or a trial that never ends.

## Open questions

- Not looked at in pictures: The Long Night for two, the Actions panel, and touch on a real phone
