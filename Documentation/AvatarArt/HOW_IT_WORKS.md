# How it works

From a Python script to a guest who waves at others in the café.

## From script to model

`npm run avatars` (`scripts/avatars/make.mjs`) starts Blender 5 without a window, several at once, each with `build.py`:

1. An item's `build()` returns pieces: distance fields from `scripts/avatars/kit/`, with a paint, a finish and weights for the bones.
2. Each field is meshed with Blender's own `openvdb`, reduced to its number of triangles, and gets exact normals and shade from the field.
3. `kit/fit.py` measures how far hair, hats and tops stand off the bare body.
4. All of it goes into `public/assets/avatars/<id>.bin`, zipped, 18 KB on average and 48 at most.

Only what changed is made again. A change in `kit/` or `build.py` makes everything again, which takes about a minute with `-- --jobs 12`.
`src/client/avatarRig.ts` (bones, paints, finishes) is written by the same command: never change it by hand.

## The file

`src/client/avatarFile.ts` reads it, for the game, the tests and the checks alike. After a length comes a header in JSON, then the numbers.

| In the header | Means |
|---|---|
| `hides` | Parts of the body nobody sees under it. They're left out |
| `fit` | How headwear sits: `closed`, `top` or `all` |
| `push` | How far hoods and bags move long hair back |
| `band`, `flat` | Headphones with a band over the head. Things on the neck that stay flat in front |
| `lift ear hatEar lobe hatLobe clip clipUp`, `collar front back shoulder cuff` | Measured by `kit/fit.py`, never written by hand |

Each point has a place, a normal, two bones, a shade, a paint and a finish. **There are no textures.** A paint is a color channel of the
item or a fixed color, so any color costs nothing.

## Putting a guest together

`src/client/avatars.ts`, `createAvatar(look)`:

1. Loads the models the look needs, each once. A model that can't be loaded is left out, and tried again next time.
2. Moves what's worn over other things out by the measured numbers: `fitted()`. The slim body is the same model, narrowed by `slimmer()`.
3. Leaves out hidden parts and melts everything into **one mesh with one skeleton**, colors in its points. The face is a second one, so
   expressions and blinking don't touch the rest.
4. Keeps the result by its look, so guests who look the same share it. It's freed 20 seconds after the last one left.

Everyone is drawn with one material, `vinyl()` in `artDirection.ts`. While a new look loads, the old one stays on.

A few accessories have small moving lights, listed in `WITH_EFFECT` in `src/shared/wardrobe.ts` and drawn in code by `src/client/avatarEffects.ts`.
Each starts at a point of its model, is moved out by `fitted()` like the model, and follows one bone. Whoever calls `applyPose()` calls
`avatar.animate(time, moving)` after it.

## What goes with what

One rule for each pair of slots, not for each pair of items:

| When | Then |
|---|---|
| A closed hat | Hair changes to its `hat` mesh, flat above the band. Clips are gone. Headphones lose their band |
| A helmet | No hair, clips or things on the ears |
| A sprout or crown | It's lifted onto the hair |
| Hoods, thick collars, bags | Long hair goes back behind them |
| Clips | Go up the head to the first place with hair all around, then out onto it |
| Necklaces, scarves, bags, wristbands | Go out over whatever top is worn |
| Sitting and walking | The bone `hem` lifts and widens the lower half of a top, so thighs stay below it |

## Motion

`src/client/avatarMotion.ts` poses the bones in code: `poseAt(moment)` for standing, walking, sitting, drinking, holding and the emotes, then
`applyPose()`. Steps follow the distance walked. A new emote is a line in `src/shared/emotes.ts` and a pose here. `guests.ts` decides what
someone does, and smooths between it.

## Looks: saving and sending

- A **look** (`src/shared/look.ts`) is a version, a body, a skin and one item for each slot, with only those colors that were changed.
- It's saved in the profile as `look`, and what was bought as `wardrobe`: a list of ids. Profiles are JSON, so the database didn't change.
  Whoever has none yet gets one of eight starter looks, always the same.
- The room's state has it as a short text (`packLook`, 90 to 240 letters) in `GuestState.look`, so late joiners get it with everything else.
- **The server decides.** A client sends `look`, with `buy: true` when it wants to pay for the rest. `cleanLook()` builds a new look from
  what's really in the catalog, `src/closet.ts` checks that it's theirs, and takes the coins. Too few coins: nothing changes at all.
- `emote` is a message too. The state counts them, so the same one twice in a row is seen twice. Too many in a row are dropped.

**A newer version of a look:** raise `VERSION`, and turn the old shape into the new one at the top of `cleanLook()`. Every look passes there,
from the database, from clients and from the state. An item that's gone is dropped, and slots nobody goes without fall back. Still:
never take an item away that somebody bought.

## The wardrobe

`src/client/wardrobe.ts` is a whole screen (KeyC, the T-shirt button, or "Choose your look" in the first steps). It works on a copy of the look. Others see
nothing until it's saved, and closing with changes asks first. The pictures on the tiles are taken from the real models while it's open.
A new item shows up by itself. A new slot has to be put into one of its groups.

## Checks

| Command | Says |
|---|---|
| `npm run avatars:check` | Is everything there, within its budget and painted as the catalog says. `npm test` does it too |
| `npm run avatars:look -- <out.png> <what>` | Pictures in a room for looking at them: `golden`, `slot`, `looks`, `poses`, `random`, `pairs`. How: top of `scripts/art/gallery/avatars.mjs` |
| `node scripts/art/gallery/states.mjs <folder> avatars wardrobe` | The real game: a full café, walking, coffee, emotes, and the wardrobe on three screens |
| `node scripts/art/gallery/states.mjs <folder> journey` | One guest changes everything, buys, leaves and comes back while two others watch. It clicks real buttons and fails if something isn't right |
| `node scripts/avatars/measure.mjs 1 10 50` | What so many guests cost |

## What it costs

Measured on 27 December 2026: 1280×720 in Chrome, one frame right after the other, Windows 11, GeForce RTX 4070 Ti, Direct3D 11. Everything in
the café is in these numbers. The guests before had simple shapes that were drawn many at once.

| Guests | A frame before | A frame now | Draw calls before / now | Triangles before / now |
|---|---|---|---|---|
| 1 | 0.58 ms | 0.68 ms | 82 / 76 | 403k / 402k |
| 5 | 0.68 ms | 1.24 ms | 104 / 91 | 498k / 494k |
| 10 | 0.73 ms | 1.36 ms | 100 / 106 | 613k / 615k |
| 25 | 1.07 ms | 1.85 ms | 106 / 151 | 962k / 966k |
| 50 | 1.60 ms | 1.81 ms | 110 / 230 | 1539k / 1578k |

A room has 24 guests at most. Putting a look together takes 1.3 ms, 2.3 ms at worst, once its models are there. No phone was measured: only
Chrome's phone sizes on that PC.
