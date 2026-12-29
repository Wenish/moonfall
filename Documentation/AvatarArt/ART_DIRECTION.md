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
| Trunk, dressed | A trapezoid: 0.13 wide at the neck, 0.24 under the arms, 0.32 at the hem |
| Hands | Large mittens without fingers. Arms get thicker towards them, like a drop |
| Legs | Short. Pants are as wide as the hem of a top or wider, and the legs nearly touch |
| Shoes | Far too large: 0.14 wide and 0.22 long each, on a sole 0.036 thick with straight sides |

The feminine body has narrower shoulders and a waist. Everything fits both bodies, all skins and all faces.

## Shapes

- **Big shapes first.** One idea for each thing, read as an outline: a hood, a brim, a cuff. Two or three details at most. What's
  smaller than 0.012 can't be seen in the café: leave it out or make it bigger.
- **Everything is thick.** Cloth, brims, straps and frames have round edges and look like they could be held. Nothing is a flat sheet.
- **Clothes are loose, never tight** (asked for by the owner). They hang on guests like a bell on a stick, and nothing of the body shows
  through them: no chest, waist or thighs. What makes it so:
  - Tops get wider down to the hem, which stands out over the pants with a thick, round edge.
  - Sleeves are shapes of their own, with a crease where they meet the trunk. They get wider down to the wrist or the short sleeve's edge.
    Long ones puff out over a thick cuff.
  - Each leg of pants is a shape of its own too, widest at the bottom, or blown up over a cuff.
  - Seams are pressed in (`groove`): one above each hem, one down a leg, one over the toes.
- **Hair is a mass** with a few broad locks and creases, never strands. Tips are pointed on short hair and round on long hair.
- **Folds only where cloth is pushed together:** over cuffs and hems. Never all over.
- **Clothes are built like the real thing.** A jacket worn open is open at the collar too, and straps and belts lie where they would.
- **Two things for the same slot have different outlines.** A new color or print alone isn't a new thing.

## Faces

Eyes with one small light in them, and a small mouth. Brows only where the expression needs them. **No blush, freckles or marks on the
cheeks** (decided by the owner on 27 December 2026). A shy or happy face says it with eyes, brows and mouth.

## Colors and materials

- No textures and no outlines. Color comes from the channels: `primary` is the thing, `secondary` its second part, `accent` small
  parts, `detail` a print. Wearers change them all.
- Matte: skin like vinyl, cloth without any shine, hair with a broad soft light. Metal only on buckles, frames and jewelry.
- Shade in folds is worked out from the shape and turns plum, never gray. Don't paint light, rims or neon: the café does that.
- Nothing glows, but for lights that are lights. A few costly accessories may have small moving lights of their own, drawn by
  `src/client/avatarEffects.ts`. They stay small and never cover the face.
- Every thing has to look right in white and in black too: details need depth, not only another color.

## Moonfall in it

Moons, stars, planets, moon phases and the café's gold, sparingly: everyday clothes are most of what guests wear. The crescent is
always `crescent()`, the game's own. Never logos, letters of real brands or things from other games.
