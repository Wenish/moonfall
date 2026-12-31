# People: from an idea to a finished character

The 8th set, Neon Outlaws, is about people, and hewn blocks can't do faces. So people have a kit of their own, `scripts/creatures/people/`: smooth bodies, painted faces, hair, clothes and guns. What comes out is the same as for every other creature: one mesh, one texture, one draw call, in `public/assets/creatures/<id>.glb`. Animals and machines of the set may use the kit too, or the blocks of `kit/shape.py`.

A file in `roster/` (monsters) or `objects/` (pictures of Tricks and Gear) that starts with `from people import *` is built with this kit. Everything else goes the old way.

## You need

What [3D_ASSET_PIPELINE.md](3D_ASSET_PIPELINE.md#you-need) lists, Blender 5.0 or later (for its `openvdb`), and `PACKAGES`: the `site-packages` folder with scipy, pillow and xatlas for Blender's own Python.

## Step by step

1. **Read** the closest finished character in `roster/`: `cindra-scarlett` (long hair, hat, two revolvers, cape), `cindra-jax` (bare chest, machine arm, coat), `vitrix-seraphine` (tight suit, floating rifles), `mosshara-cross` (short hair, beard, long coat), `cindra-gunner` (braid, vest, bare arms: the simplest), `vitrix-victoria` (ponytail, coat), `cindra-cherry` (twin tails, bangs, shorts, a big launcher).
2. **Decide the silhouette first**: what is this one's outline, and what is in the hands? Two characters of a color must be told apart in black.
3. **Pose** (`Figure`). Start from one of `POSES` and change hands, look and feet. Nobody stands straight: weight on one leg, chest turned against the hips, head tilted.
4. **Face** (`Head`), **hair**, **clothes**, **what they hold**, then **light**.
5. **Look:** `blender -b --factory-startup -P scripts/creatures/people/build.py -- <work> <id> --no-game --look <work>/<id>.png`. About 20 seconds: five full views, four portraits, one from above. Fix and look again, two or three times.
6. **Build for the game:** `npm run creatures <id>`, then `npm run creatures:check <id>`.
7. **On the table**, next to others: `node scripts/art/gallery/shoot.mjs out.png "view=table&ids=<id>,cindra-scarlett,vitrix-seraphine&zones=0,1,2" 1400 800`.
8. **The card:** `npm run art:cards <id>`.

`--only head,hair` builds only parts whose names start like that, `--times` says what takes long.

## Space

y is up, a character faces +z, **its left hand is at +x**, the floor is 0. A person is about 1.25 to the crown (build.py makes everything 1.10 times larger at the end). Heads have their own measure: chin 0, crown 1, face along +z, ears at x = ±0.37. `head.at(x, y, z)` and `head.put(field)` go from there to the figure. In lists of two, 0 is the left side.

## The parts

| What | How |
|---|---|
| Body | `Figure("f" or "m", muscle, heavy, tall, **POSES[...])`. `hands` and `feet` are where wrists and ankles are, `elbows` and `knees` which way they point, `look` = (down, to its left, tilt), `heel` lifts the heels |
| Face | `Head(fig, skin, eyes, brows, lip, shadow, smile, stubble, freckles, old, brow_shape=(lift, frown), gaze, glow_eyes, marks, ...)` and any of `LOOKS` in `face.py`: `wide, jaw, chin, cheek, nose, bridge, lips, eye, tilt, open`. **Change at least five for each character**, or they look like siblings |
| Long hair | `hair(head, loose(...) + fringe(...), color, tips=...)` |
| Ponytail, twin tails, braid | `pulled(head, color, locks=tail(...) + fringe(...))`, `locks=braid(points)` |
| Short hair | `short(head, color, top, front, side, back, flow="back"/"left"/"right"/"up", wild)` |
| Beard | `beard(head, color, full, long, mustache, tips)`, or `stubble` of the head |
| Skin | `bare(fig, head, arms, low, paint)`: neck, trunk, arms. What clothes cover is cut away |
| Clothes | `top`, `suit`, `trousers`, `jacket` (a vest with `sleeves=(0, 0)`, rolled up with `(0.45, 0.45)`), `skirts` (coat tails, a dress), `cape`, `boot`, `belt`, `strap`, `neckcloth`, `scarf`, `hat`. All grow from the body, so they fit every pose |
| Small things | `buckle(fig, thing, y, x, on)` puts something on the front of the body, `badge`, `holster` |
| Hands | `shape, grip = fig.hand(i, fingers, palm, pose)`: `fist`, `trigger`, `point`, `card`, `relaxed`, `open`, `claw`. `fingers` is where they point, `palm` where the inside looks |
| Guns | `revolver(...)` and `rifle(...)` give a function: `gun(grip.place)`, or `gun(floating(at, up, out))` for one in the air or lying on a shoulder. +y goes up through the fist, +z to where it shoots |
| Anything else | `Part(field, material, color, triangles, name, paint=...)` with the shapes of `scripts/avatars/kit/field.py`: `ball`, `rod`, `box`, `strand`, `ring`, `lathe`, `plate(outline(points))`, `fuse`, `cut`, `both`, `grow`, `shell`, `rough` |

Materials: skin, hair, leather, cloth, denim, silk, suit, metal, gold, bone, neon, holo. They differ in shadow color, highlights and grain, see `MATERIALS` in `part.py`.

**Light and lines** are painted: `paint=lambda t: draw(t, mask, color, glow)`, where `t.p` are places, `mask` is 0 to 1, and with `glow` 1 it's a light. Ready-made: `stripe` (down legs or arms), `bands` (around them), `piping` (along an open jacket), `edges` (rim of coat tails and capes), `paints(a, b)` for several. `fig.chest_of(p)`, `fig.limb_of(limb, i, p)` and `cloth.field.uv(p)` tell where on the body or cloth a place is.

**Motion:** `sway=lambda x, y, z: 0 to 1` says how far something trails behind: hair ends 0.3, scarves 0.6. `mode=1` lets a thing hover, `0.5` circle, `phase` keeps two of them apart.

## What makes them good

- **Light colors.** The table is dark plum and light comes from the painter: a color of 0x3A2028 is black there. Large areas need at least one channel above 0x80. Dark clothes get light trim, and are next to something light.
- **Order of importance:** face and eyes, outline, weapon, neon, small things. The face must be free: tilt hats back (`tilt=(-18, …)`), keep locks out of it, let them look up a little (`look=(-8, …)`).
- **Neon in lines and few planes**, 5 to 15% of the character, in the color of the planet plus one warm or cold partner. It must also work without: check the shape in the clay view.
- **Hands do something.** Both of them.
- **Adults, 24 and up**, good-looking through face, build, fashion and attitude. Crop tops, open shirts and fitted clothes are fine. No nudity, nothing see-through, no poses or camera angles that make the body the point.
- Common: a strong outline, one or two lines of light. Uncommon: more on them. Rare: an outline of their own and something unusual. Super rare: the best we can, with something that moves around them.

## Limits

| | Common, uncommon | Rare, super rare |
|---|---|---|
| Points | 6,000 | 6,000 |
| File | 140 KB (`npm run creatures -- --person 768 <id>` if it's over) | 200 KB |
| Height with everything | 1.62 | 1.62 |

About 800 triangles for the head, 500 to 900 hair, 1,500 clothes, 300 a pair of boots, 150 a hand, 250 to 350 a gun. Sum of `tris` below 5,600 keeps the points under 6,000.

## Traps

- **Thin cloth tears.** `sheet` and `jacket` set `thin` themselves. For your own thin shapes give `Part(..., thin=thickness * 0.68)`.
- **Things float or sink in:** gear on the back needs z below -0.10 at the chest, on a coat even less. Look at the side view.
- **A gun points the wrong way:** `floating(at, up, out)` with `out` as the way the barrel goes is easier than turning the hand.
- **Two belts** at one height fight: give the outer one `over=0.015`.
- **Locks over the face:** `loose(span=118)` is the most. More comes round to the nose.
- Don't rebuild finished creatures of others: another version of Blender changes their files.

## The card's picture

`paint.py` shows people closer than creatures: commons and uncommons from the thighs up, rares and super rares from the knees up, turned only a little. A line in the character's own file changes that: `SHOT = 0.5` is the height the picture begins at (0 shows the feet, the default is 0.60), `TURN = 0.2` the angle, to the figure's left if it's positive. What reaches far out, like a long rifle, makes the figure smaller: hold it closer to the body.

## Several at once

Give each their own folders: `ART_WORK` for renders (another one for `npm run creatures` than for `npm run art:cards`) and `VITE_CACHE` for `shoot.mjs`. `THREADS` is how many threads build.py uses.
