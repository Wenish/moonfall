# First steps with furniture, in a new order

Status: done
Created: 2026-12-28 · Updated: 2026-12-28
Next step: None.

## Goal

Add buying furniture to the café's first steps and order them so a new guest wants to go on playing. The Long Night and the look were steps already.

## Done when

- [x] The list shows the new order and "Buy some furniture"
- [x] Clicking it leads over the lift to the store's catalog, and buying ticks it
- [x] The `verify` skill is green

## Constraints

- The server decides: only `finishStep()` on the server ticks a step.
- Saved step ids stay as they are.
- `GAME.md:23`: First steps.

## Context pointers

- `src/shared/collection.ts:66`: `STEPS`
- `src/homes.ts:98`: `buyFurniture()`
- `src/client/guide.ts`: names and list
- `src/client/index.ts:1151`: `followStep()`, `ride()` at 904, `updateFloor()` at 1212

## Work packages

### WP-1 Steps, guide and the way to the store [x]
Agent: inline
Depends on: none
Files: `src/shared/collection.ts`, `src/homes.ts`, `src/client/guide.ts`, `src/client/index.ts`, `test/homes.test.ts`, `test/NightRoom.test.ts`, `GAME.md`
Do: the plan's changes.
Check: `npm test`, and following the step in the browser.
Result: All files changed. `toStore` in `index.ts` is the lift errand that goes on to the store. verify green; followed the step and bought furniture in Chrome.

## Decisions

- 2026-12-28: Cards first, then the look, then The Long Night, then the room before the furniture for it, because each builds on the one before.
- 2026-12-28: Only buying in the store counts, as the user asked for buying furniture.

## Ruled out

## Open questions
