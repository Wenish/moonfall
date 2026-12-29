# Laser gate that opens

Status: done
Created: 2026-12-30 · Updated: 2026-12-30
Next step: none

## Goal

Let the owner open and close the laser gate, rebuilding its model if walking through needs it.

## Done when

- [x] Guests walk through the laser gate while its lasers are off and are stopped while they're on
- [x] The `verify` skill is green

## Constraints

- Keep the id `laser-gate` and its 2x1 size. Saved gates have `on: true` with lasers shining.

## Work packages

### WP-1 Laser gate [x]
Agent: inline
Files: `src/shared/furniture.ts`, `src/shared/furnitureSets.ts`, `src/shared/home.ts`, `src/shared/store.ts`, client, tests, docs
Do: Make it a gate whose closed state is the shining lasers.
Check: `test/home.test.ts`, `test/art.test.ts`
Result: Done. 449 tests and the smoke test pass.

## Decisions

- 2026-12-30: `on` keeps meaning the lasers shine, so saved laser gates look as before.
