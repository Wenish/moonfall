# Art direction for guests

Collectible vinyl toys in a cosmic café. Soft, round and simple, with a clear outline, so a guest is read in a second from across the
room. The world around them is cut and brushed. Guests are smooth on purpose: people stand out from things.

## Proportions

One unit is the height of the bald head's top. `kit/rig.py` scales it by 0.93 for the café.

| Part | Size |
|---|---|
| Head | A rounded cube, 0.45 wide, 0.43 high, 0.40 deep: 2.35 heads tall |
| Eyes | Upright ovals, 0.045 × 0.094, 0.18 apart, below the middle of the head |
| Mouth | A small thick line, 0.05 wide, close under the eyes |
| Trunk | A soft trapezoid, 0.24 to 0.27 wide at the hem |
| Hands | Mittens without fingers, as thick as the sleeves |
| Legs | Short. Pants are nearly as wide as the trunk |
| Shoes | Too large, 0.12 wide and 0.18 long each, with a thick sole |

The feminine body has narrower shoulders and a waist. Everything fits both bodies, all skins and all faces.

## Shapes

- **Big shapes first.** One idea for each thing, read as an outline: a hood, a brim, a cuff. Two or three details at most. What's
  smaller than 0.012 can't be seen in the café: leave it out or make it bigger.
- **Everything is thick.** Cloth, brims, straps and frames have round edges and look like they could be held. Nothing is a flat sheet.
- **Hair is a mass** with a few broad locks and creases, never strands. Tips are pointed on short hair and round on long hair.
- **Folds only where cloth is pushed together:** over cuffs and hems. Never all over.
- **Two things for the same slot have different outlines.** A new color or print alone isn't a new thing.

## Faces

Eyes with one small light in them, and a small mouth. Brows only where the expression needs them. **No blush, freckles or marks on the
cheeks** (decided by the owner on 27 December 2026). A shy or happy face says it with eyes, brows and mouth.

## Colors and materials

- No textures and no outlines. Color comes from the channels: `primary` is the thing, `secondary` its second part, `accent` small
  parts, `detail` a print. Wearers change them all.
- Matte: skin like vinyl, cloth without any shine, hair with a broad soft light. Metal only on buckles, frames and jewelry.
- Shade in folds is worked out from the shape and turns plum, never gray. Don't paint light, rims or neon: the café does that.
- Nothing glows, but for lights that are lights.
- Every thing has to look right in white and in black too: details need depth, not only another color.

## Moonfall in it

Moons, stars, planets, moon phases and the café's gold, sparingly: everyday clothes are most of what guests wear. The crescent is
always `crescent()`, the game's own. Never logos, letters of real brands or things from other games.
