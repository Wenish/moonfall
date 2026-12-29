# Store loop, sky and barriers

Status: done
Created: 2026-12-30 · Updated: 2026-12-30
Next step: none

## Goal

Put the planet behind the furniture store again, make the way through the store end at the counter, and sell the store's low walls as furniture that looks the same.

## Done when

- [x] The planet stands behind the store's back wall
- [x] The arrows lead from the lift past every showroom back to the counter
- [x] The store's barriers can be bought and placed
- [x] The `verify` skill is green

## Constraints

- The lift is at the back of the layout. `PieceState` keeps x and z as int8.
- Barriers look like the store's low walls.

## Context pointers

- `src/client/scene.ts:890-965`: planet and sky dome
- `src/shared/store.ts`: layout
- `src/client/storeHall.ts`: walls and arrows

## Work packages

### WP-1 Barriers [x]
Agent: inline
Files: `src/shared/furniture.ts`, `src/shared/furnitureSets.ts`, `src/client/furniture/barriers.ts`, `src/client/homeParts.ts`, `src/client/furnitureTiles.ts`
Do: One barrier per set and the plain one, drawn with the same parts as the store's walls.
Check: `npm run art:models -- check`, `test/art.test.ts`
Result: Done and checked in the browser.

### WP-2 Loop and sky [x]
Agent: inline
Depends on: WP-1
Files: `src/shared/store.ts`, `src/client/storeHall.ts`, `src/client/home.ts`, `src/client/scene.ts`, `test/home.test.ts`, docs
Do: Two wings, down the left and up the right, back to the counter. Planet behind the store.
Check: `test/home.test.ts`, pictures of the store
Result: Done and checked in the browser.

## Decisions

- 2026-12-30: Barriers are drawn with `build()`, as the store's walls are, so they look exactly alike.
