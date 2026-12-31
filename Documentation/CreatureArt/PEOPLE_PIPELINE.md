# People: from an idea to a finished character

The 8th set, Neon Outlaws, is about people, and hewn blocks can't do faces. So people have a kit of their own, `scripts/creatures/people/`: grown bodies, painted faces, hair, clothes, armor and guns, all painted in flat strokes with hard borders like the cast of a hero shooter. What comes out is the same as for every other creature: one mesh, one texture, one draw call, in `public/assets/creatures/<id>.glb`. Animals and machines of the set may use the kit too, or the blocks of `kit/shape.py`.

A file in `roster/` (monsters) or `objects/` (pictures of Tricks and Gear) that starts with `from people import *` is built with this kit. Everything else goes the old way.

## You need

What [3D_ASSET_PIPELINE.md](3D_ASSET_PIPELINE.md#you-need) lists, Blender 5.0 or later (for its `openvdb`), and `PACKAGES`: the `site-packages` folder with scipy, pillow and xatlas for Blender's own Python.

## Step by step

1. **Read** the direction at the top of [LOOKS.md](../Expansions/NeonOutlaws/LOOKS.md), then the benchmarks in `roster/`: `cindra-gunner` (jacket, chest rig, a gun in both hands), `cindra-jax` (coat with a lining, open shirt, machine arm, beard), `vitrix-seraphine` (full armor, floating things), `nocthra-raven` (cropped jacket over a suit, two pistols, short hair), `nocthra-enforcer` (heavy armor, closed helmet).
2. **Decide the silhouette first**: what is this one's outline, and what is in the hands? Two characters of a color must be told apart in black.
3. **Pose** (`Figure`). Nobody stands straight: weight on one leg (`hips` over it, `hip` tilted), chest turned 15 to 25 degrees against the hips, head turned back to the enemy, chin low (`look` down 2 to 6). Never legs apart like a frog.
4. **Face** (`Head`), **hair**, **clothes**, **what they hold**, then **light**.
5. **Look:** `blender -b --factory-startup -P scripts/creatures/people/build.py -- <work> <id> --no-game --look <work>/<id>.png`. About 20 seconds: five full views, four portraits, one from above. Fix and look again, two or three times.
6. **Build for the game:** `npm run creatures <id>`, then `npm run creatures:check <id>`.
7. **On the table**, next to others: `node scripts/art/gallery/shoot.mjs out.png "view=table&ids=<id>,cindra-scarlett,vitrix-seraphine&zones=0,1,2" 1400 800`.
8. **The card:** `npm run art:cards <id>`.

`--only head,hair` builds only parts whose names start like that, `--times` says what takes long.

## Space

y is up, a character faces +z, **its left hand is at +x**, the floor is 0. On the table people are as tall as the other creatures of their cost: `STATURE` in `build.py` scales them so their crowns are at about 1.27, where the median of the others is 1.26. Wings and the like count too: a character's own `STATURE = 0.90` makes one smaller. While modeling, a person is about 1.31 to the crown: `figure.py` adds longer legs under the heights in `TRUNK`, and `hands` and `at_chest` heights go along by themselves, so the waist is 0.735 and the shoulders 0.965 in all of them (build.py makes everything 1.10 times larger at the end). Heads have their own measure: chin 0, crown 1, face along +z, ears at x = ±0.37. `head.at(x, y, z)` and `head.put(field)` go from there to the figure. In lists of two, 0 is the left side.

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
| Loose trousers | `cargo(fig, color, knees=, pocket=)`: hard folds, thigh pockets, knee plates |
| Boots, sneakers | `combat(fig, i, color, t=0.74, chunky=1, accent=, plate=)`: laces, thick sole, shin guard. `t=0.88, chunky=1.3` is a high-top sneaker |
| Armor | `guard(fig, "arm" or "leg", i, t0, t1, color, face, span, taper, point, ridge)` on limbs, `plating(fig, points, color, front, on)` on the trunk, `pauldron(fig, i, color, size, layers, up)` on shoulders. `trim` is a lit line in it |
| Collars, scarves | `collar(fig, color, high, flare, gap, trim)`, `cowl(fig, color)`. Use them with `jacket(..., collar=0)` |
| Carried | `pouch(fig, angle, y, color, on=, chest=)`, `pack(fig, color, tubes=)`, `strap`, `belt`, `holster` |
| Heads | `mask`, `visor`, `goggles`, `hood`, `helmet(kind="open" or "closed")` |
| Hands | `shape, grip = fig.hand(i, fingers, palm, pose)`: `fist`, `trigger`, `point`, `card`, `relaxed`, `open`, `claw`. `fingers` is where they point, `palm` where the inside looks |
| Guns | `gun(kind, metal, body, dark, core, size)` with `pistol`, `heavy`, `revolver`, `smg`, `carbine`, `sniper`, `shotgun`, `cannon`, and `blade`. A new one is some outlines seen from the side: add it to a copy of `GUNS` in your file. Keep `metal` between 0x40 and 0x70, the light makes it bright |
| Holding them | `parts, grip = hold(fig, i, gun, out, up)` for one hand, `fig, parts = two_hands(pose, i, gun, out, up)` for a long gun: the second hand finds its place by itself. `gun(floating(at, up, out))` for one in the air |
| Anything else | `Part(field, material, color, triangles, name, paint=...)` with the shapes of `scripts/avatars/kit/field.py`: `ball`, `rod`, `box`, `strand`, `ring`, `lathe`, `plate(outline(points))`, `fuse`, `cut`, `both`, `grow`, `shell`, `rough` |

Materials: skin, hair, leather, cloth, denim, silk, suit, metal, gold, bone, neon, holo. They differ in shadow color, highlights and grain, see `MATERIALS` in `part.py`.

**Light and lines** are painted: `paint=lambda t: draw(t, mask, color, glow)`, where `t.p` are places, `mask` is 0 to 1, and with `glow` 1 it's a light. Ready-made: `stripe` (down legs or arms), `bands` (around them), `piping` (along an open jacket), `edges` (rim of coat tails and capes), `paints(a, b)` for several. `fig.chest_of(p)`, `fig.limb_of(limb, i, p)` and `cloth.field.uv(p)` tell where on the body or cloth a place is.

**Motion:** `sway=lambda x, y, z: 0 to 1` says how far something trails behind: hair ends 0.3, scarves 0.6. `mode=1` lets a thing hover, `0.5` circle, `phase` keeps two of them apart.

## What makes them good

- **Dark, but tinted.** The hard light from behind (`Person(fig, rim="cindra", side=-1)`, or `side=1` for the other shoulder) draws the outline, so clothes may be dark. Pure gray gets lost on the table: tint it with the planet, and give one large piece (jacket, cape, armor) a real color, around 0x7A at its strongest. White things: not above 0xB0, or the light burns them out.
- **Order of importance:** face and eyes, outline, weapon, neon, small things. The face must be free: keep locks out of it, except one side.
- **Neon in two or three places**, 3 to 8% of the character. One color, rarely two. It must also work without: check the shape in the clay view.
- **Hands do something.** Both of them.
- **Adults, 24 and up**, good-looking through face, build, fashion and attitude. Crop tops, open shirts and fitted clothes are fine. No nudity, nothing see-through, no poses or camera angles that make the body the point.
- **Hair in few broad pieces:** five to nine locks of three to five points, half widths 0.08 to 0.12, ending in a point, that follow the head. Many thin ones look like ropes.
- Common: a strong outline, one or two lines of light. Uncommon: more on them. Rare: an outline of their own and something unusual. Super rare: the best we can, with something that moves around them.

## Limits

| | Common, uncommon | Rare, super rare |
|---|---|---|
| Points | 6,000 | 6,000 |
| File | 140 KB (`npm run creatures -- --person 768 <id>` if it's over) | 200 KB |
| Height with everything | 1.64 | 1.64 |

About 800 triangles for the head, 500 to 900 hair, 1,500 clothes, 300 a pair of boots, 150 a hand, 250 to 350 a gun. With too many points build.py starts again with fewer by itself, but then everything gets coarser: keep the sum of `tris` below 5,600.

## Traps

- **No neck.** Clothes from `people/dynasties.py` cover the trunk only. `tunic()` puts a neck in the color of the skin under the head by itself: `throat=COAL` gives it another color, under a helmet for example, and `throat=False` leaves it out if `bare()` made one. Look at every new person up close from the front and the side.
- **`rod` has round ends** as thick as itself, so a short thick one is a ball. For a disc use `turned`.
- **Thin cloth tears.** `sheet` and `jacket` set `thin` themselves. For your own thin shapes give `Part(..., thin=thickness * 0.68)`.
- **Things float or sink in:** gear on the back needs z below -0.10 at the chest, on a coat even less. Look at the side view.
- **A gun points the wrong way:** `floating(at, up, out)` with `out` as the way the barrel goes is easier than turning the hand.
- **Two belts** at one height fight: give the outer one `over=0.015`.
- **Locks over the face:** `loose(span=118)` is the most. More comes round to the nose.
- **A jacket without sleeves** (`sleeves=(0, 0)`) tears at the shoulders: give it short ones, or put a pauldron over the seam.
- **A hood** tears near the ears, which shows from the side: let hair or a collar cover it.
- **Straps** get ragged below 0.006 thick, and look like hoses where they leave the body. `strap` takes one width or `steps` of them.
- **Coat tails** don't avoid legs: look for knees that come through. `skirts(on=fig.body)` bulges where a hand is near the hip, so give it trunk and legs.
- **A rolled sleeve on a sharply bent arm** can run down to the wrist, because `fig.slice` keeps part of the forearm: cut it out, as in `nocthra-silas.py`.
- **Thin lattices** break when points are taken out: use boxes.
- **Long locks at the back** beyond x 0.25 stick out like ears.
- **A lifted foot** needs a helper, because `foot` only turns to the side: `tipped()` in `vitrix-courier.py`. `Figure(tall=)` does nothing: the height is `STATURE`.
- **A cloak over the shoulders** isn't in the kit. `drape()` in `nocthra-drifter.py` is one to start from.
- Don't rebuild finished creatures of others: another version of Blender changes their files.

## The card's picture

`paint.py` shows people closer than creatures: commons and uncommons from the thighs up, rares and super rares from the knees up, turned only a little. A line in the character's own file changes that: `SHOT = 0.5` is the height the picture begins at (0 shows the feet, the default is 0.60), `TURN = 0.2` the angle, to the figure's left if it's positive. What reaches far out, like a long rifle, makes the figure smaller: hold it closer to the body, or let it leave the picture with `WIDE = 1.1` (only what's within that width counts). Where the picture cuts a rare figure off, `cards.py` lets it fade out by itself.

## Several at once

Give each their own folders: `ART_WORK` for renders (another one for `npm run creatures` than for `npm run art:cards`) and `VITE_CACHE` for `shoot.mjs`. `THREADS` is how many threads build.py uses.
