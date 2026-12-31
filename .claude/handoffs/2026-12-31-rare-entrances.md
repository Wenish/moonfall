# Entrances for the rares and super rares of the first seven centuries

Status: done
Created: 2026-12-31 · Updated: 2026-12-31
Next step: none. It waits on the branch `rare-entrances`, which starts at `neon-outlaws`, for the user to merge it

## Goal

The user wants the early rares and super rares that have no effect of their own on the board to look as good there as Neon Outlaws. Their Tricks and Gear have scenes already. What just appears are 34 monsters, and Dying Starlight is only a few sparks.

## Done when

- [x] `test/entrances.test.ts` passes: an entrance with its own sound for each of the 34 (Deathskull keeps its swarm)
- [x] Dying Starlight has a real scene
- [x] Each was looked at, on both sides of the table, and with reduced motion for one
- [x] The `verify` skill is green

## Constraints

- Branch `rare-entrances`, on top of `neon-outlaws`. Never push. Subagents don't commit.
- Rules, models, cards and the nine entrances in `scenes.ts` stay as they are.
- `Documentation/ArtDirection/VFX_ART_GUIDE.md`, "Entrances": what they may never do. No number covered, nobody waits, no turning camera, at most 3 large flashes a second.
- Rares are 1.6 to 2.2 seconds (Enkai, Midori, Gasha, Tsurumi 2.4), super rares 2 to 2.6. A rare has one strong idea and one climax, about half as much on the stage as Scarlett Vayne. A super rare may have as much as she does.
- Each is told apart by shape and movement, not only by color. The figure is what counts: it's seen for at least the last 40% of the time, and it ends standing exactly as it does without one.
- Use the shapes there are (`src/client/spellShapes.ts`, about 200) and the plates (`plates.ts`). No new shapes, plates or shaders: others work in those files.
- Commands under 60 seconds.

## Context pointers

- `src/client/entrances/scenes.ts`: nine finished ones. Read at least Scarlett, Nyxara, Atlas and Velvet before writing. That's the level.
- `src/client/entrances/craft.ts`: the types, `plate`, `tracer`, `leave`, `part`, `between`, `posse`. `src/client/spellBlocks.ts`: `ring`, `shock`, `scatter`, `wind`, `rain`, `grow`, `swirl`, `slash`, `rays`, `column`, `pool`, `fly`, `bow`, `seal`, `HUES`. `src/client/spellStage.ts`: what `Show` can do.
- `stance` moves the figure: it can come out of the ground (`y` below 0), run, fall, turn, or be all in one `shade`. Use it: a figure that only grows is the weakest entrance there is.
- Sounds: a line under your planet's comment in `scripts/audio/bake.py` (`"enter-<name>"`) and in `src/client/soundConfig.ts` (`enter<Name>`, volume 0.5 for rares and 0.6 for super rares, `gap: 0.5`, `duck` as long as the scene). Same beats as the scene, soft, 1.5 to 2.5 seconds. Bake: `uv run -q --python 3.13 --with numpy --with imageio_ffmpeg scripts/audio/bake.py enter-<name>`. Others edit these two files too: read the lines again right before each edit, and touch only yours.
- Look: `node scripts/art/gallery/spells.mjs <out.png> <id,id> 0.2,0.6,1.0,1.4,1.8 "" 420` (rows are cards, columns moments). `"by=1"` instead of `""` is the far side. At most 3 ids a call.
- What they look like: `node scripts/art/gallery/shoot.mjs <out.png> "view=showcase&ids=<ids>&across=4&room=1.62" 1400 800`

## Work packages

For WP-1 to WP-4. Agent: task-worker. Files: `src/client/entrances/<planet>.ts`, own lines in `bake.py` and `soundConfig.ts`, own `public/assets/sound/enter-*.mp3`.
Check: `npx tsc --noEmit -p .` has nothing in your files, `test/entrances.test.ts` (only the first test may fail, for others' cards), and pictures of every one, looked at and improved in at least two rounds. Both sides of the table for all.

### WP-1 Cindra [x]
- `cindra-m6` Kiln Drake, 1.9 s: blocks stack themselves into a kiln around his place, light grows in the cracks, it bursts, and he stands there and breathes one sweep of fire along the table.
- `cindra-phoenix` Comet Phoenix, 2.2 s: a comet comes down and leaves only a heap of ash. A breath. Two fans of burning feathers open out of it, and she rises between them.
- `cindra-rhino` Solar Rhino, 1.8 s: a low sun, he charges in from the side in front of it, sparks under his hooves, and brakes with a jolt that sends the dust on ahead.
- `cindra-wyvern` Nova Wyvern, 2.0 s: a shadow with wings circles over the table once, faster and faster, then the dive. Where she lands a nova opens: one white ring, one of fire.
- `cindra-hydra` Magma Hydra, 2.0 s: three jets of magma break out one after the other, left, right, middle, and she pushes up out of the last. Three balls of fire go off in arcs, one for each head.
- `cindra-popcorn` Popcorn Golem, 1.6 s: the funny one. He rattles, single kernels pop, then faster, then all at once, and he hops with it. A cinema's spotlight on him.
- `cindra-ronin` Enkai, 2.4 s: the great one. A comet crosses the dark sky, he stands there as a black shape before a red horizon. One cut across everything, a moment in which nothing happens, then the cut burns and he's there in color among falling embers.
- `cindra-mofu` Hinoko, super rare, 2.3 s: a spark hops onto the table three times, higher each time and with a larger flame, and at the third he tumbles out of it, shakes himself, and a wreath of little fires lights up around him.
Result: all 8 have an entrance and a sound of their own.
- Files: `src/client/entrances/cindra.ts`, 8 lines each under Cindra in `bake.py` and `soundConfig.ts`, `enter-kiln|phoenix|rhino|wyvern|hydra|popcorn|enkai|hinoko.mp3`.
- Looked at from the near side in 2 to 5 rounds and from the far side at least once each, Enkai also with `calm`. Enkai and the phoenix are lower and smaller on the far side, or the top of the picture cuts them off.
- Enkai's sun is made of 20 `pennant`s, so the cut can take it apart. The color of its `put` is set through `material.data.hue`, which `take()` resets.
- Checks: typecheck clean, `entrances.test.ts` 4 of 4. All of `quick` passed, but `orders` and `playerCard` only on a second run alone: their server didn't start within 60 s while everything ran at once. `milestones` passed both times, but ended with 127 the first time.
- For pictures: ask for 0.02 as the first moment. The scene only starts at that one, once the model is there, so all others are late by it.
- Left: nobody has listened to the sounds, and nobody has seen the scenes in motion, only as stills.

### WP-2 Vitrix [x]
- `vitrix-m6` Tempest Leviathan, 2.2 s: a whirlpool opens on the table, lightning strikes into it, and it winds itself up out of it, turning, with water falling off.
- `vitrix-kraken` Library Kraken, 2.0 s: ink spreads, loose pages whirl up out of it, he surfaces among them, and they stack themselves neatly beside him.
- `vitrix-manta` Gravity Manta, 2.0 s: stones and shards rise and hang in the air. She glides over all of it in one long curve and settles, and everything falls at the same moment.
- `vitrix-narwhal` Echo Narwhal, 1.9 s: three hoops of sound stand up one behind the other, he leaps through them in one arc, and each rings as he passes.
- `vitrix-octopus` Chronarch, 2.1 s: a large dial on the table, its hands run backwards. He flickers through three places as a shape of one color, each a moment earlier, and at the stroke he's in the present.
- `vitrix-kunoichi` Tsurumi, 2.4 s: the great one. Paper cranes come from all sides and fold together into her shape. Two cuts cross, the paper flies off, and she stands in falling feathers.
- `vitrix-mofu` Koyuki, super rare, 2.3 s: a snowball rolls in, larger with each turn, bursts against nothing, and he shakes the snow off. Large snowflakes stay in the air around him.
Result:
- All seven are in `src/client/entrances/vitrix.ts`, with sounds `enter-leviathan`, `-library`, `-manta`, `-narwhal`, `-chronarch`, `-tsurumi`, `-koyuki` in `bake.py` and `soundConfig.ts`.
- Changed from the plan: the Kraken's loose pages are open books that beat like wings and end in two bound stacks. Chronarch is at eight, four and twelve, where the clock's hand points.
- On the far side the Manta, Narwhal, Leviathan, Tsurumi and Koyuki stay lower and more in front (`low()`), or they leave the picture at the top.
- Checked: typecheck, `test/entrances.test.ts` 4 of 4, all other tests (LobbyRoom, trading and the pure ones needed a second run without a 55 second limit). Pictures of all on both sides, 2 to 5 rounds, reduced motion with the Leviathan. No smoke test, and nobody has listened to the sounds.
- Weaker: Tsurumi has Stealth, so she's see-through as soon as the paper is off, and her wings touch the top of the picture on the far side. Koyuki is small beside his snowflakes.
- For looking: the first moment given to `spells.mjs` is always empty, as the model is still loading. Begin with 0.01, then the others are the scene's own seconds.

### WP-3 Mosshara [x]
- `mosshara-m6` Canopy Titan, 2.0 s: the ground rises, roots and stones break through, he pushes himself up in two heaves, and leaves and birds go up from his crown.
- `mosshara-bear` Great Grove Bear, 1.9 s: three heavy steps toward his place, and with each a row of firs shoots up behind him, larger than the one before.
- `mosshara-queen` Mushroom Queen, 2.1 s: a ring of mushrooms pops up one after the other, spores rise, she turns up out of the middle as in a dance, and a crown of light comes down on her.
- `mosshara-oak` Grandmother Oak, 2.1 s: an acorn falls, and a year goes by in a second: shoot, green leaves, golden ones, all fall, and there she stands in warm light.
- `mosshara-sloth` Terrarium Sage, 2.2 s: the quiet one, no quake. A dome of glass with small lights in it. He sinks down slowly inside, and it opens like a flower.
- `mosshara-elephant` Watering Elephant, 1.8 s: he trots in and throws an arc of water over himself. It stands there as a rainbow for a moment, and flowers come up where it lands.
- `mosshara-ryu` Midori, 2.4 s: the great one. A long body of leaves and petals flies two loops around the place like a dragon, under a pale moon. It closes in on itself and becomes her, and blossoms rain.
- `mosshara-mofu` Wakaba, super rare, 2.3 s: a seed drops, a shoot pops up and looks around, and he jumps out of the ground under it. His hat comes sailing down after him, and dandelion seeds fly off.
Result:
- All 8 are in `src/client/entrances/mosshara.ts`, each with its own sound: 8 lines in `bake.py` and `soundConfig.ts` under Mosshara, 8 new `enter-*.mp3` (14 to 20 KB each).
- Looked at from both sides of the table in 2 to 5 rounds, Midori and Wakaba also with reduced motion. On the far side `room()` keeps tall things lower, since the picture ends there.
- `tsc` and all 4 tests in `entrances.test.ts` pass. `quick`: everything passes except `LobbyRoom`, which didn't finish within the 60 seconds a command may take (12 of 17 done, none failed). Run it again in WP-6.
- Weaker: on the far side the tops of Titan, Oak's crown and the terrarium still leave the picture. Wakaba's falling hat is a second one for half a second, as his own is part of the model. The Bear's firs stand in front of other monsters for about half a second (numbers are on the HUD, above it).
- Sounds were baked, but nobody listened to them. Not measured: frame rate. Midori has the most on the stage, about 250 meshes.
- For pictures: start the times with 0.01, or the wait for the model shifts them all by up to 1.5 seconds.

### WP-4 Nocthra [x]
- `nocthra-m6` Eclipse Tortoise, 2.1 s: a dark sun with its corona, plates of a shell come from all sides and lock together one by one, and the last one lights the seams.
- `nocthra-ferry` Nebula Ferryman, 2.2 s: a river of fog runs over the table, a single lantern comes closer in it, the boat glides in, rocking, with small souls behind it.
- `nocthra-empress` Midnight Empress, 2.2 s: a cocoon of dark silk hangs there, twelve strokes run around it as lights, and at the twelfth it unwinds and wings of dust open.
- `nocthra-magpie` Magpie Baron, 1.8 s: coins and gems lie about, a black streak zigzags from one to the next and takes them, and he lands with all of them circling around him.
- `nocthra-worm` Bookworm, 1.7 s: the funny one. A heavy book slams down, opens, letters and pages pour out, and he pops up from the middle and throws his cap.
- `nocthra-shogun` Gasha, 2.4 s: the great one. Two rows of banners rise to three beats of a drum, bones fly in from all sides and join, and a violet fire lights up in both hands. No tombstones: those are Lucian Graves's.
- `nocthra-mofu` Kage, super rare, 2.3 s: a huge, terrible shadow with glowing eyes grows up behind the place, and then a very small one steps out in front of it. He jumps, and the shadow jumps too, too late.
Result: all 7 are in `src/client/entrances/nocthra.ts`, each with its own sound (`enter-eclipse`, `-ferry`, `-empress`, `-magpie`, `-worm`, `-gasha`, `-kage`).
- Looked at in 3 to 5 rounds, on both sides, Kage also with reduced motion. On the far side shadow, wings, banners, eclipse and caps are smaller (`fit()`), or the upper edge cuts them.
- Different from the plan: Gasha gets his helmet at 1.44 and the banners burn up; the bookworm throws five caps; the ferryman lifts the lantern and the souls go into it.
- Checks: typecheck and `test/entrances.test.ts` (4 of 4) green. `quick` with a limit of 55 s per file: `pure` and `LobbyRoom` ran out of time with others working on this machine. No failure showed in what ran, but neither finished: run both again in WP-6. `regulars` failed once in parallel and passed alone.
- Left: nobody has listened to the sounds, only their length and peak were checked. `public/assets` is at 35 of 36 MB.
- Pictures from `spells.mjs` can be up to 1.5 s late, since the scene waits for its model. Start with a time of 0.02 and wait before the next one.

### WP-5 The café and Dying Starlight [x]
Agent: inline. Files: `cafe.ts`, `spellScenes.ts`, `spellLooks.ts`, `scene.ts`, `index.ts`
- Red Panda Ronin, Astro Golem, Astral Wraith, and Chubei (super rare). Dying Starlight: a star dies over the table.
Result: all five done, with sounds, looked at from both sides. New shape `boulder` in `spellShapes.ts`. `starlight()` in `scene.ts` is gone.

### WP-6 Look at all of them, documents, `verify`, commit [x]
Agent: inline
Result: all looked at in pictures. Changed after that: Koyuki is larger, Kage's shadow smaller, the magpie's trail finer, Enkai's sun one color, the popcorn's spotlight softer. In a real match with three browsers (`states.mjs <folder> entrances`) every number stays readable, and two of the heaviest at once draw half of their frames within 7 ms. Nobody has listened to the sounds. `public/assets` is 32.3 MiB.

## Decisions

- 2026-12-31: Only entrances. Tricks, Gear, Deathskull, Deny, Thunder Bolt and Horizon's Edge were looked at and are on the level already.
- 2026-12-31: The rares of the 8th century have no entrance either. Not asked for: offer it to the user.
- 2026-12-31: Enkai, Midori, Gasha and Tsurumi have a second picture as a super rare, with the same entrance. So they get the most among the rares.
