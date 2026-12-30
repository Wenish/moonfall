# Barrier gates

Status: done
Created: 2026-12-30 · Updated: 2026-12-30
Next step: none

## Goal

Give every barrier a matching gate whose top flips up, like the counter gates of Habbo.

## Done when

- [x] Each barrier has a gate that opens and closes and lets guests through while open
- [x] The `verify` skill is green

## Constraints

- Same look as the barriers, drawn with `build()`.

## Work packages

### WP-1 Barrier gates [x]
Agent: inline
Files: `src/shared/furniture.ts`, `src/shared/furnitureSets.ts`, `src/shared/store.ts`, `src/client/furniture/barriers.ts`, `src/client/furnitureTiles.ts`, `src/client/home.ts`, tests, docs
Do: A `gate: "flap"` for each barrier.
Check: `test/home.test.ts`, `test/art.test.ts`, pictures
Result: Done and checked in the browser.

## Decisions

- 2026-12-30: The top flips up and a lower panel swings aside, so the closed gate still fills the barrier.
