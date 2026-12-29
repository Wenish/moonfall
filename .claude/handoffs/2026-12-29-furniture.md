# Big furniture update

Status: done
Created: 2026-12-29 · Updated: 2026-12-29
Next step: none

## Goal

Add a collection of showpieces inspired by old-school Habbo Hotel classics and six themed sets, each furnishing a bedroom, living room and kitchen. Make the furniture store a large walk-through showroom and give the catalog sets and pages.

## Done when

- [x] 147 pieces of furniture, each with a model that passes `test/art.test.ts`
- [x] The store shows every piece along a winding path, and each can be reached
- [x] The catalog shows one set at a time, with pages
- [x] The `verify` skill is green

## Constraints

- `src/shared/` stays pure. Existing furniture ids stay.
- Original designs in Moonfall's Neon Cosmic Fantasy style (GAME.md "Art direction"). No Habbo names, logos or copied art.
- Models face +Z, stand on y = 0 around their middle, at most 1300 points.
- A tile is 0.9. Keep every point within `size * 0.45 - 0.03` of the middle (rugs: `size * 0.45`). Nothing below y = -0.02. Rugs below y = 0.02.
- Seats: nothing within 0.17 in x and z of a seat between `height + 0.03` and `height + 0.9`. The seat surface should end at `height`.
- Lamps: 1 to 14 glowing parts in `lights`, and a `pools` entry. Rugs: a `rolls` entry.
- Colors are graded darker when baked (`grade` in `src/client/style.ts`), so pick fairly bright colors. Glow is only for light sources.
- UI text: no middle dots, long dashes or semicolons.

## Context pointers

- `src/shared/furnitureSets.ts`: ids, names, sizes, seats. Themed ids are `<set>-<role>`.
- `src/client/furniture/kit.ts`: helpers and the `SetModels` shape.
- `src/client/homeParts.ts`: existing models to match in quality and scale.
- `scripts/art/sculpt.ts:186-238`: how parts are meshed. Box 24 points. Balls and rings are expensive. Tubes thinner than 0.02 are one-sided plates.
- `Documentation/ArtDirection/ART_DIRECTION_BIBLE.md:95-104`: the planets.

## Model packages

Every model package does the same: fill its file with a model for each id of its set, plus `lights` and `pools` for each lamp and `rolls` for its rug. Give the set one clear shape language, palette and recurring motif, so the 18 pieces read as one family. Each piece should be recognizable at a glance and have a few charming details (books, plants, plates, pots). Kitchen pieces should line up: stove, sink and counter share a worktop height of about 0.5. Fridges and wardrobes are about 1.2 to 1.5 tall, tables about 0.45, coffee tables about 0.25.
Check: `npx tsx scripts/art/sculpt.ts check <set>` exits 0, then `node scripts/art/gallery/furniture.mjs .smoke/furniture-<set> set:<set>` and look at `set.png` and the sheets. Fix what looks off.

### WP-1 Shared data and kit [x]
Agent: inline
Files: `src/shared/furniture.ts`, `src/shared/furnitureSets.ts`, `src/client/furniture/kit.ts`, `src/client/homeParts.ts`
Result: Done.

### WP-2 Legends [x]
Agent: task-worker
Files: `src/client/furniture/legends.ts`
Do: The 15 showpieces of set `legends`. Make them the most impressive pieces. The parasol's canopy must be above y = 1.2 over the seats. The laser gate is a solid arch. The fan's light can be glowing blades or a ring.
Result: All 15 modeled. Check passes, largest 1290 points.

### WP-3 Retro Pop [x]
Agent: task-worker
Files: `src/client/furniture/pop.ts`
Do: Set `pop`. Round 70s plastic, ball chairs, tulip feet, orange and cyan with cream.
Result: All 18 modeled. Check passes, largest 1290 points.

### WP-4 Steel Loft [x]
Agent: task-worker
Files: `src/client/furniture/loft.ts`
Do: Set `loft`. Chrome pipes, dark cushions, glass, concrete, a teal accent.
Result: All 18 modeled. Check passes, largest 1102 points.

### WP-5 Mosshara Cabin [x]
Agent: task-worker
Files: `src/client/furniture/cabin.ts`
Do: Set `cabin`. Rough wood, logs, barrels, moss and small glowing mushrooms.
Result: All 18 modeled. Check passes, largest 1281 points.

### WP-6 Vitrix Frost [x]
Agent: task-worker
Files: `src/client/furniture/frost.ts`
Do: Set `frost`. Clean minimal lines, pale ice blue and white, crystal accents.
Result: All 18 modeled. Check passes, largest 1235 points.

### WP-7 Cindra Manor [x]
Agent: task-worker
Files: `src/client/furniture/manor.ts`
Do: Set `manor`. Dark polished wood, red leather, brass, ember glow. The decor is a fireplace.
Result: All 18 modeled. Check passes, largest 1248 points.

### WP-8 Nocthra Castle [x]
Agent: task-worker
Files: `src/client/furniture/castle.ts`
Do: Set `castle`. Gothic stone, pointed arches, candles, violet velvet. The bed's canopy must stay above y = 1.3 over the seats.
Result: All 18 modeled. Check passes, largest 1262 points.

### WP-9 Store, performance, catalog [x]
Agent: inline
Files: `src/shared/store.ts`, `src/shared/home.ts`, `src/client/storeHall.ts`, `src/client/home.ts`, `src/client/store.ts`, `src/client/floors.ts`, `src/client/lights.ts`, `src/rooms/StoreRoom.ts`
Result: Done. Walls lowered and no reaching through them after the browser check.

### WP-10 Tests, gallery, docs [x]
Agent: inline
Files: `test/home.test.ts`, `test/art.test.ts`, `scripts/art/gallery/states.mjs`, `GAME.md`, docs
Result: typecheck ok, 446 tests passing, smoke ok, browser check on desktop and phone. Assets 23.6 of 28 MB.

## Decisions

- 2026-12-29: 15 legends, because the plan lists 15.
- 2026-12-29: Themed sets share fixed sizes and seats, so models can be made in parallel.
- 2026-12-29: No commits, because the user didn't ask for one.
