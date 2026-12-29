# Making an item

For people and AI agents alike. A short description like "a duffel coat with wooden toggles" is enough to start from.

## The steps

1. **Read** [the art direction](ART_DIRECTION.md), then the item that's nearest to yours in `scripts/avatars/items/`, and look at both
   golden characters: `npm run avatars:look -- .smoke/av/golden.png golden`.
2. **Decide on the one idea** people will recognize it by from far away, and how its outline differs from everything in its slot.
3. **Add it to the catalog,** `src/shared/wardrobe.ts`: a new id that never changes (`<slot>-<what>`), a name, a price (0, 40, 80, 150 or
   300), and the parts whose color can be changed. That's all the game needs: wardrobe, shop, server and random looks read it.
4. **Model it** in `scripts/avatars/items/<slot>/<id>.py`: a function `build()` that returns an `Item`. Skip to "Shapes".
5. **Make it:** `npm run avatars <id>` (a few seconds). Then `npm run avatars:check -- <id>`.
6. **Look at it,** really: `npm run avatars:look -- .smoke/av/<id>.png slot <slot> <id>,<one that exists>`. Compare it with the one that
   exists and the reference. Go back to 4 until everything under "When it's finished" is true. The first try never is.
7. **Try it on others:** `npm run avatars:look -- out.png pairs <slot> <other slot> <turn> '{"sit":1}'`, for the slots it touches.
8. Run `npm test`. Commit the script, the `.bin` file and the catalog together.

## Shapes

y is up, the character looks to +z and its left hand is at +x. It's 1 tall. Everything is modeled in its place on the **bare body**.
Shapes are distance fields: join them with `fuse(a, b, k=how soft)`, take away with `cut`, keep the overlap with `both`.

| From | Shapes |
|---|---|
| `kit/field.py` | `ball pillow box rod ring strand lathe plate outline smooth_line star crescent`, `move turn frame mirror pair`, `grow shell cut both fuse`, `bent rough smooth free` |
| `kit/body.py` | `head on_head(turned, up, out) trunk torso arm legs body`, `under_hat`, `pressed`, `over_hat_line`, `HAT_Y` |
| `kit/hair.py` | `cap lock locks bell grooves hair_item` |
| `kit/cloth.py` | `loft` (soft tube from levels), `tube_on_arm leg_tube`, tops: `trunk_of shirt open_sleeve puffy_sleeve cuff waistband collar hood pocket drawstrings`, pants: `trousers seat`, shoes: `shoe footprint sole shoe_bar SHOE`, details: `groove seam hem_line sleeve_line ribs band on_surface square`, `sides` (the same piece left and right) |
| `kit/face.py` | `eye shut smile laugh small_o brow both_sides face_item` |

- What several items of a slot share goes in `items/<slot>/_shared.py` (`from _shared import …`). Only change `kit/` for something many
  slots need: everything is made again then, and all pictures have to be looked at again.
- A `Piece(field, paint, finish, tris, weights, voxel=…)` is one shape in one color. `paint` is a channel (`primary`, `secondary`, `accent`,
  `detail`) or fixed (`gold`, `silver`, `glass`, `white`, `ink`, `dark`, `wood`, `leaf`, `warm`, `cyan`). `finish` is `cloth hair skin
  rubber vinyl metal eye glass glow`. Small things need a small `voxel` (0.002 to 0.003), large ones the default.
- `weights` says which bones move it: `trunk_weights` for tops, `arm_weights` for sleeves and cuffs, `leg_weights` for one leg of pants, `all_on("footL")`
  for a shoe. **Pieces that move differently are never fused:** a sleeve pushed into its trunk makes the seam by itself. Use `head_only` on heads, `hair_weights` for long hair, and
  `all_on("back")` for backpacks.
- Tops need nothing for sitting and walking: `trunk_weights` puts their lower half on the bone `hem`, which moves over the thighs.
- Details smaller than 0.012, like the teeth of a zip, look torn from far away. Make one thick, smooth shape of them.
- `shade=seam(…)` paints creases darker.

## What each slot needs

| Slot | It has to |
|---|---|
| hair | Reach down to the eyes' upper edge at most, leave the face free, and be closed behind. Its version for under hats is made by `hair_item`, which presses it flat and cuts it at the band: look at it with a beanie. Front hairline as in the golden ones. Hair ties and shaved sides are `secondary` |
| headwear | Set `about={"fit": …}`: `closed` sits with its band at `HAT_Y` and hides the hair above, `top` stands on the hair (model it on the bald head's top, the game lifts it), `all` is a helmet around the whole head |
| face | Only use the shapes from `kit/face.py`. Eyes on the bones `eyeL` and `eyeR` blink |
| top | Start from `shirt()` or `trunk_of()` with sleeves by `sides(…)`. `hides=TOP_HIDES` or `LONG_HIDES` (long sleeves). Hem between 0.27 and 0.30, at least 0.150 wide, to go over any pants. Long sleeves end with a `cuff()` at 0.150. Hoods and thick collars: `about={"push": 0.045}` moves long hair back. Open jackets are open at the collar too: `open_collar()` in `top/_shared.py`. `hood()` is closed in front |
| pants | `hides=PANTS_HIDE` when long, `["hip", "thigh"]` when short. Use `trousers(leg)`. Above 0.30 no wider than 0.140 and no deeper than 0.102, to go under any top. Long ones end around 0.09, wider than a boot's shaft: 0.060 |
| shoes | `hides=["foot"]`. Left and right are pieces of their own, on `all_on("footL")` and `all_on("footR")`. Nothing above 0.15, and the shaft no wider than 0.058. Laces lie in front of z 0.07, or pants cover them |
| clip | Lie flat at `on_head(*CLIP, 0.006)`, up to 0.11 across |
| eyes | Sit in front of the eyes without covering them, with arms that go straight back into the hair |
| ears | Be modeled on the bare head at 90° to each side. With a band, `about={"band": True}`, and `meshes` also needs `hat`: the same without the band |
| neck | Lie on the bare neck and chest. The game moves it out over any collar. What has to stay flat, like a bow tie: `about={"flat": True}` |
| back | Hang behind the trunk from 0.30 to 0.52, on `all_on("back")`. Straps in front use the default weights. `about={"push": 0.05}` |
| hand | Go around the left arm at `on_arm(0.146)`, on the bare arm |

**Small effects** on an accessory: add its id to `WITH_EFFECT` in `src/shared/wardrobe.ts` and an entry to `src/client/avatarEffects.ts`, with the
point of the model where it starts. Its color is the `primary` channel, so the model has to use that channel too.

The game measures how far hair, hats and tops stand off the body (`kit/fit.py`) and moves clips, headphones, scarves, backpacks and
wristbands out by that. Nothing has to be made for special combinations.
[How it works](HOW_IT_WORKS.md) has the rule for each pair of slots, and [Experiments](EXPERIMENTS.md) what was tried before.

## When it's finished

- [ ] Recognized at once in the café picture (the fourth one, from above), by its outline
- [ ] Belongs beside the golden characters: as round, as thick, as simple
- [ ] No holes, spikes, torn edges, stray specks or facets, from the front, the side and behind
- [ ] No skin or other clothes poke through, on both bodies, also walking, sitting and with arms up
- [ ] Reads in white and in black
- [ ] `npm run avatars:check -- <id>` says "All good"
