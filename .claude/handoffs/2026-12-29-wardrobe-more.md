# Wardrobe: fixed clothes and 33 new things

Status: done
Created: 2026-12-29 · Updated: 2026-12-29
Next step: none

## Goal

Fix the few clothes whose construction makes no sense, such as an open jacket with a closed collar. Then add 6 hairstyles, 6 tops, 4 pants, 4 shoes, 3 hats and 10 accessories, four of which have small animated effects.

## Done when

- [x] The six fixed pieces look right from all sides
- [x] All 33 new things are in the catalog, built, and pass `npm run avatars:check`
- [x] The four effect accessories animate in the café and the wardrobe
- [x] The `verify` skill is green

## Constraints

- Read `Documentation/AvatarArt/ART_DIRECTION.md` and `MAKING_AN_ITEM.md` before modeling. Look at the nearest existing item.
- Never change `scripts/avatars/kit/` or `build.py`. Never rename or remove an id.
- Paint exactly the channels the catalog lists for an id.
- Open clothes must be open at the collar too. Every piece should be built the way the real garment is.
- Build only your own ids: `npm run avatars <id> <id> -- --jobs 2`. Check with `npm run avatars:check -- <id>`.
- Look at each item with `npm run avatars:look -- .smoke/av/<your-wp>-<name>.png slot <slot> <id>,<existing id>` and improve it at least once. Check it in white and black, walking, sitting and with arms up where it matters. Pictures are PNG.
- No commits. Don't run `npm run smoke`.

## Context pointers

- `src/shared/wardrobe.ts`: the catalog. New ids are at the end of each slot.
- `scripts/avatars/items/<slot>/`: models. Helpers in `_shared.py`.
- `scripts/art/gallery/avatars.mjs`: top comment lists the kinds of pictures.
- `src/client/avatars.ts`: merges a look. `src/client/avatarMotion.ts`: poses.

## Work packages

### WP-1 Catalog and budget [x]
Agent: inline
Files: `src/shared/wardrobe.ts`, `test/art.test.ts`, `scripts/avatars/check.ts`, docs naming 23 MB
Do: Add the 33 entries. Assets may take 24 MB, avatars 3000 KB.
Check: `npm run typecheck`
Result: 33 entries added. Limit 24 MB, avatars 3000 KB.

### WP-2 Fix tops [x]
Agent: task-worker
Depends on: WP-1
Files: `scripts/avatars/items/top/_shared.py`, `top-zip-hoodie.py`, `top-denim.py`, `top-cardigan.py`, `top-bomber.py` and their `.bin`
Do:
- Create `top/_shared.py` with `front_cut(points, r=0.004)`, `front(field, x, y, out=0.0)` and `open_collar(whole, ...)`, a collar that goes around the back of the neck and ends on both edges of an opening.
- zip hoodie: its own open hood whose two ends run into the zip edges. Open the hood's inside in front too.
- denim: stand and wings become one continuous collar lying open.
- cardigan: the band runs smoothly around the neck into the V. The shirt below sits lower.
- bomber: the lining fills the opening up to the neck, and the collar follows the opening.
Check: pictures of all four, `avatars:check`
Result: New `top/_shared.py` with `front_cut`, `front` and `open_collar` (plus `around` and `facing`).
Zip hoodie has its own open hood whose ends run into the zips, with the hood's inside open in front.
Denim's collar is one piece from the back of the neck into the pointed wings. Cardigan's band runs smoothly into the V, shirt lower.
Bomber's lining fills the opening up to the neck and its ribbed collar follows the opening's edges.
`avatars:check` All good for all four. Pictures in `.smoke/av/wp2-tops.png`, also white, black and poses.
Quick verify: typecheck ok, all tests passing (health's Windows exit assertion cleared on rerun).

### WP-3 Fix chinos and space boots [x]
Agent: inline
Files: `pants-chinos.py`, `shoes-space.py` and their `.bin`
Do: A short belt end lying on the waistband. Straps only over the instep.
Check: pictures
Result: Belt end lies along the waistband with a buckle. Straps lie over the instep. Both checked in pictures.

### WP-4 New tops [x]
Agent: task-worker
Depends on: WP-1
Files: `scripts/avatars/items/top/top-{polo,flannel,puffer,duffel,raincoat,sailor}.py` and `.bin`
Do: Model these six. `top/_shared.py` is being written by WP-2 at the same time, so don't use or change it. Keep helpers local.
Check: pictures, `avatars:check`
Result: All six modeled with local helpers only; scripts in `scripts/avatars/items/top/` and `.bin` in `public/assets/avatars/`.
Polo: folded pointed collar, placket, banded short sleeves. Flannel: open over a shirt with an open collar, checks, shirttail, rolled cuffs.
Puffer: stacked cushions, dark yoke, high collar, straight zip. Duffel: boxy wool, lined hood, yoke, three toggles.
Raincoat: flared bell, pointed hood, snaps, lined cuffs. Sailor: square collar behind, V in front, knotted scarf.
`avatars:check` on the six: All good (2800 to 3300 triangles each).
Pictures: `.smoke/av/wp4-final.png`, `wp4-white.png`, `wp4-black.png`, `wp4-poses.png`, looked at.
verify quick: typecheck ok, all tests passing (regulars and milestones rerun after a port clash and a libuv exit).

### WP-5 New pants and shoes [x]
Agent: task-worker
Depends on: WP-1
Files: `pants/pants-{flared,corduroy,parachute,basketball}.py`, `shoes/shoes-{rain,loafers,clogs,slippers}.py` and `.bin`
Do: Model them. Don't change the existing `_shared.py` files.
Check: pictures, `avatars:check`
Result: All eight modeled and built: bell-bottom jeans, corduroy with broad wales, balloon parachute pants with straps, long basketball shorts, rain boots, buckled loafers, foam clogs with a heel strap, and plush Moon slippers.
Files: the eight scripts in `scripts/avatars/items/pants/` and `shoes/` and their `.bin` in `public/assets/avatars/`.
Checks: `avatars:check` on the eight says All good. `verify` quick is green. Pictures in `.smoke/av/wp5-*.png`, including shorts, white, black, walking and sitting.
Open: nothing.

### WP-6 New hair and hats [x]
Agent: task-worker
Depends on: WP-1
Files: `hair/hair-{top-knot,twintails,mullet,curtain,locs,half-up}.py`, `headwear/hat-{cat,sun,top-hat}.py` and `.bin`
Do: Model them. Look at hair under a beanie and hats on several hairstyles.
Check: pictures, `avatars:check`
Result: Six hairstyles and three closed hats modeled and built, scripts in `scripts/avatars/items/hair/` and `headwear/`, models in `public/assets/avatars/`.
Top knot, twintails and half-up move their knot or tails lower under a hat. The mullet keeps its long back under a hat.
`avatars:check` for all nine: All good. `verify` quick: typecheck ok, all tests passing.
Pictures in `.smoke/av/WP-6-*.png`: beside existing items, under a beanie, hats on three hairstyles, white and black, poses.
Open: the sun hat's brim hides the eyes seen from above, as the bucket hat does.

### WP-7 New accessories [x]
Agent: task-worker
Depends on: WP-1
Files: `clip/clip-{bow,comet}.py`, `eyes/glasses-heart.py`, `ears/ears-muffs.py`, `neck/neck-{tie,star}.py`, `hand/hand-beads.py`, `back/back-{cape,planet,jetpack}.py` and `.bin`
Do: Model them. Don't change existing `_shared.py` files. For the four with effects, report the anchor points in model coordinates (the 1-tall space of the scripts):
- clip-comet: the end of its tail
- neck-star: the middle of the star
- back-planet: a small base on the back that uses both `primary` and `secondary`. The orbiting planet itself is drawn by the effect, so don't model it.
- back-jetpack: the bottom middle of each of its two nozzles. `primary` is the flame's color: use it for small glowing details on the pack, and leave the flames to the effect.
Check: pictures, `avatars:check`
Result: All ten modeled and built (the scripts listed above and their `.bin` in `public/assets/avatars/`).
Anchors in model coordinates: clip-comet tail end (0.165, 0.956, 0.137), bone head. neck-star middle (0, 0.432, 0.098), bone chest.
back-planet base (0, 0.430, -0.094), bone back. back-jetpack nozzles (±0.068, 0.300, -0.118), bone back.
The game scales these by 0.93 and moves them with `fitted()`.
`avatars:check` for the ten: All good. Pictures in `.smoke/av/wp7-*.png`: white and black, eight tops, poses.
`verify quick`: typecheck ok, only failure is `top-puffer` (WP-4, broken normal).
Open: the tie's knot sits a little below the collar so it lies on the chest of every top.

### WP-8 Effects [x]
Agent: inline
Depends on: WP-7
Files: `src/client/avatarEffects.ts`, `avatars.ts`, `guests.ts`, `wardrobe.ts`, `portraits.ts`, `scripts/art/gallery/avatars.ts`
Do: Small glowing animated shapes that follow the bones.
Check: pictures
Result: `avatarEffects.ts` draws them, `avatars.ts` attaches them. `WITH_EFFECT` in `wardrobe.ts` lists the ids. Checked in poses.

### WP-9 Finish [x]
Agent: inline
Files: `test/look.test.ts`, `GAME.md`, `Documentation/AvatarArt/*`, `Documentation/NOTES.md`
Check: `verify`, `states.mjs avatars wardrobe journey`
Result: verify green, states passed. journey now turns the page of extras. Assets 23.1 of 24 MB.

## Decisions

- 2026-12-29: Effects are drawn in code, keyed by id on the client, so the model format and `kit/` stay as they are.

## Ruled out

## Open questions
