# Working on this game

Moonfall is a multiplayer card game in the browser. The repo is `Wenish/moonfall`.

## Workflow
1. Look up what you're changing in `GAME.md` (rules and design) and `Documentation/NOTES.md` (pitfalls).
2. Make the change. Two people must be able to play at every commit.
3. Run `npm run typecheck`, `npm test` and `npm run smoke`. When rules change, change their tests too. In tests, wait until the state
   shows the change, not for one patch or tick.
4. Look at `.smoke/screenshot.png`: does it look right, and does it fit the art direction?
5. Update `GAME.md` if the design changed, and `Documentation/NOTES.md` if you learned something the next developer needs.
6. Commit and push directly to `main`. `ci.yml` runs the checks again. Whichever AI agent you are, the commit gets no `Co-authored-by` line and no "Generated with" or similar credit for you. If your tool adds one by itself, take it out before pushing.

## Larger tasks
- With several steps, more than 2 files or exploring first: use the `orchestrator` skill. It writes a handoff to `.claude/handoffs/` before the
  work and gives self-contained packages to subagents (`task-worker`, `Explore`, `Plan`). Small tasks need none of this.
- At the start of a session, look in `.claude/handoffs/INDEX.md`. If an `[active]` handoff fits the request, go on with the `resume` skill.
- The `verify` skill runs the checks of step 3 at the same time, with short output.
- Subagents don't commit. The main session checks their work, then commits it.

## Rules
- The server decides. Clients send inputs, never results.
- Monsters in Stealth can't be picked by the enemy in their dock: `hidden()` in `rules.ts`. A card that is only another picture has `altOf`: look its effects up with `baseOf()`.
- What a card costs right now is `costOf()` in `rules.ts`, not `card.cost`: some cards make Tricks cheaper.
- `src/shared/` runs on both sides. Keep it pure: no clocks, no randomness, no DOM.
- Read `.claude/skills/colyseus` before writing room, schema or SDK code: the APIs changed in 0.18.
- Asset URLs must be relative (`assets/x.glb`, not `/assets/x.glb`), or they 404 on hosts that serve the game from a subfolder.
- The built client has at most 1000 files and folders, or itch.io refuses it. `npm run smoke` counts them and fails above that, and then nothing is published. Never raise the limit there: put files that are always loaded together into one, in `packs()` in `vite.config.ts`, without making them worse.
- Call `markConnected()` once the first state has arrived. The smoke test waits for it.
- The server is one process: the café floor reads matches directly. Restarting it ends the matches being played.
- Railway's settings are in `.railway/railway.ts`, not in its dashboard. Only what `watchPatterns` there matches deploys the server: a new folder it imports from goes in there.
- Save what has to last (scores, coins, unlocks) with Prisma, through `src/storage.ts`: Postgres on Neon when `DATABASE_URL` is set,
  else in memory (`src/localDatabase.ts`), as in development, tests and CI. Save when it changes, not on shutdown.
  - Tables are in `prisma/schema.prisma`. After changing it: `npm run db:migration <name>`, read the SQL, `npx prisma generate`, and commit both. Never edit a migration that's on `main`. `npm run db:deploy` puts them on Neon: only when asked to.
  - Everything that reads or saves is `async`. What a guest does goes through `inTurn()` or `change()` in `LobbyRoom.ts`, so it happens in the order they asked. After an `await`, check again what can have changed: they can have left.
  - Real players' data is in there: new code has to read what older versions saved. Never drop or reset it.
  - Everyone has a profile (coins, cards, decks), read and changed only through `src/profiles.ts`. The client's key in
    `localStorage` works like a password and so does the player id made from it: never put either in the room state,
    a message to others or a log. Accounts are a name and a password, hashed, or Discord.
    Never ask for an email or other personal data: from Discord only the scope `identify`, and its id never leaves the server.
  - Signing in with Discord is `src/discord.ts` and `src/client/discord.ts`: the client only passes on a code, and the server asks Discord whose it is.
    After changing it, or the start of the client, run `npm run discord`: it needs no real Discord.
  - What touches two profiles, or a profile and the cashier's stock, happens in one `atomically()` (`src/storage.ts`), as `updateProfile()` does. Inside it use only the `saving.db` it gives you. Cards and furniture go from one player to another only with `swapGoods()` in `src/profiles.ts`: never with two saves, or a crash in between doubles or loses them. `src/trades.ts` is the server's side of a trade, `src/shared/trading.ts` its rules.
  - Each copy of a card has a condition (`profile.copies`, rules in `src/shared/grading.ts`). `profile.cards` is how many there are: change both with `addCopy()` and `takeCopy()`.
  - Decks are `profile.decks`, up to 6. A copy of a card can be in one of them only: `freeFor()` is what a deck can have, `sellable()` what no deck has. Change them with `putDeck()`, and read the one to play with `deckToPlay()`.
  - A piece of furniture is in `profile.furniture` (how many are in the inventory) or stands in one room (`homes.pieces`). Move it only with the functions in `src/homes.ts`, inside `updateProfile()`: never with two saves. A new kind goes in `src/shared/furniture.ts` or `furnitureSets.ts` with a model in `homeParts.ts` or its set's file in `src/client/furniture/`, and the store has to show it (`STORE_PIECES` in `src/shared/store.ts`). Check a set's models with `npm run art:models -- check <set>` and look at them with `node scripts/art/gallery/furniture.mjs <folder> set:<set>`. Its parcel is made to measure by itself: look with `node scripts/art/gallery/parcels.mjs <out.png> <id>`. A rug's colors while it's rolled up are in `RUG_ROLLS` in `homeParts.ts`, or in its set's file. Dividers and gates are modeled in `src/client/furniture/dividers.ts`, with a gate's swinging leaf in `leaves`. A kind that players own can't be taken out again.
  - Floors and walls are paid for once in each room: `rebuildHome()` in `src/homes.ts` keeps them in `homes.built`. A new one goes in `FLOOR_KINDS` or `WALL_KINDS` in `src/shared/home.ts`, with a painter in `floors.ts` or a design in `walls.ts`. Look at it in every color and floor plan: `node scripts/art/gallery/rooms.mjs <folder>`. Its id is saved, so never rename or remove one.
  - The cashier's stock of single cards is in `src/shop.ts`, counted by card and condition (`wareKey`). `src/client/lobby.ts` puts it on the shelf.
  - What a guest looks like is `profile.look`, what they bought to wear `profile.wardrobe`. `src/closet.ts` checks and sells, and every look goes through `cleanLook()` in `src/shared/look.ts`. The catalog is `src/shared/wardrobe.ts`: its ids are saved, so never rename or remove one.
  - A run of The Long Night is in the tables `Night` and `NightScore`, saved only through `src/nights.ts`, and paid in the same save (`payNight`). Clients never get its seed: only `viewOf()`. Charms, engravings, lanterns, spirits, enemies, encounters and dares can be saved in a run: never rename their ids.
  - What a new guest is shown in the café is `STEPS` in `src/shared/collection.ts`. A new feature there can be one more step: call `finishStep()` where it happens, and name it in `src/client/guide.ts`.
  - `public/privacy.html` says what is saved, where and for how long, `public/terms.html` has the rules. When that changes, change them and their date too.
  - New fields go in `freshProfile()` in `src/shared/collection.ts`: older profiles get its default.
- Don't commit secrets, and never run what players send.

## Rendering
The client draws with **PixiJS 3D** (`@pixi/3d`), and `pixi.js` for the HUD and menus on the same canvas. Read
`node_modules/@pixi/3d/skills/pixijs-3d/SKILL.md` and the reference for your job before writing any of it: the library is new, and
unlike both Three.js and the old `pixi3d` package.

Where things are in `src/client/`:

| What | Files |
|---|---|
| Start, room connection, dragging | `index.ts`, `endpoint.ts` (server address), `loading.ts` (loading screen, drawn in `index.html`) |
| Café | `lobby.ts`, `guests.ts` (guests and tables on any floor), `cafeParts.ts`, `ships.ts` (outside the window), `guide.ts` (first steps). Layout and walking: `src/shared/lobby.ts` |
| Guests' looks | `avatars.ts` (puts a look together), `avatarMotion.ts` (walking, sitting, emotes), `avatarFile.ts`, `avatarRig.ts` (written by the pipeline), `avatarEffects.ts` (lights on some accessories), `wardrobe.ts` (the screen) |
| The Long Night | `nightGate.ts` (airlock: new run, lanterns, daily run, board, for two, who to watch), `nightBook.ts` (its tab with all they've met), `night.ts` (what's shown between fights, enemies, the end), `nightCrew.ts` and `nightWords.ts` (for two: what each of them does), `nightMap.ts`, `nightOffers.ts` (rewards, trader, campfire, encounters), `charmIcons.ts`, `engravingSigns.ts`. Rules: `night.ts`, `lanterns.ts`, `dares.ts`, `charms.ts`, `spirits.ts`, `engravings.ts`, `themes.ts`, `foes.ts` and `encounters.ts` in `src/shared/`. Room: `NightRoom.ts` |
| Players' rooms, furniture store | `home.ts` (draws both), `homeParts.ts` and `furniture/` (furniture models), `storeHall.ts` (the store's hall), `furnish.ts` (setting it up, room settings), `rebuild.ts` (other floors and walls), `floors.ts` and `walls.ts` (what those look like), `liftPanel.ts` (where to, new room), `store.ts` (catalog), `unpacking.ts` (what you bought comes out of its parcel) and `parcels.ts` (the four kinds of parcel), `inventory.ts` (what you have, apart from the cards), `furnitureTiles.ts`, `sheet.ts` (the panel they share). Furniture and prices: `src/shared/furniture.ts`. Floor plans, grid and walking: `src/shared/home.ts` |
| Match table | `scene.ts` (table and camera), `storm.ts` (Dr. Mofu's third moon, the hole under it, darkness and storm), `dockRow.ts` (where monsters and Gears stand in a dock), `handOrder.ts` (sorting the hand), `parts.ts`, `hud.ts`, `reach.ts` (rings and signs for whom effects would hit), `effects.ts` (what each kind of effect looks like, from who does it to whom it hits) and `effectPlan.ts` (when), `showdown.ts`, `actions.ts`, `played.ts` (the enemy's cards), `enemyHand.ts`, `playLog.ts`, `choice.ts` (pick a card) |
| Creatures and look | `creatures.ts` (loads them), `creatureList.ts`, `modelFile.ts`, `models.ts` (shows them), `style.ts` (palette), `artDirection.ts` (shaders), `lights.ts` |
| Cards | `cardArt.ts`, `foil.ts`, `foilSeventh.ts`, `foilEighth.ts` and `foilNinth.ts` (rares), `setSymbol.ts` (one per century), `wear.ts` (condition) |
| Effects of Tricks and Gear | `spells.ts`, `spellLooks.ts`, `spellBlocks.ts` (commons, uncommons), `spellScenes.ts` (rares), `spellShapes.ts`, `spellStage.ts` |
| Effects of single cards | `swarm.ts` (Deathskull in Space Wood), `denial.ts` (Deny), `severing.ts` (Horizon's Edge), `thunder.ts` (Thunder Bolt), `gambles.ts` (the cards of a Gamble, for who plays it and who watches. Each card's game: `src/shared/gambles.ts`), `entrances/` (super rares, and rares of centuries 1 to 7, as they're played: one file for each planet, `scenes.ts` for the 8th century, `echoes.ts` for the 9th, `craft.ts` for what they share) |
| Cashier, decks and trading | `menu.ts`, `deckView.ts`, `deckTiles.ts`, `deckList.ts`, `trade.ts`, `dialog.ts`, `searchField.ts` |
| Boosters | `booster.ts`, `packShow.ts` (what others see), `cut.ts` (the rip), `leaf.ts`, `sparks.ts`, `walkout.ts` (super rares) |
| Grading | `grading.ts`, `gradingMachine.ts` |
| Buttons, panels, colors | `widgets.ts`, `theme.ts` |
| Account, chat, phones | `account.ts`, `discord.ts` (sign-in, and the game inside Discord), `chat.ts`, `screen.ts` (tells phones from larger screens) |
| Sound | `sound.ts`, `soundConfig.ts` (all sounds and volumes), `ambience.ts`, `soundPanel.ts` |
| Tutorials | `coach.ts`. Lessons: `src/shared/lesson.ts` and `tactics.ts`. Rooms: `LessonRoom.ts` and `TacticsRoom.ts` |

- A new common or uncommon Trick or Gear has an effect by itself: give it its own thing in `OBJECTS` in `spellLooks.ts`. A new rare or super rare needs a scene in `spellScenes.ts` and its id in `SCENES`, or `npm test` fails. Look at them with `node scripts/art/gallery/spells.mjs <out.png> <ids>`.

## Art
The art direction is in `GAME.md` under "Art direction", and it wins over your own taste: new things should look like they belong.

- `Documentation/ArtDirection/README.md` says how each kind of art is made and checked. Read it and the guide for your job first.
- Every creature is a file in `scripts/creatures/roster/`, every object on a Trick, Gear or energy card one in `scripts/creatures/objects/`: read `Documentation/CreatureArt/README.md`, and for people
  (Neon Outlaws, Echoes of Eternity) `PEOPLE_PIPELINE.md` there.
  Then `npm run creatures <id>` (Blender, and the Python and npm packages from `3D_ASSET_PIPELINE.md` there, which stay out of `package.json`) and `npm run creatures:check`. Models are in `public/assets/creatures/`, loaded by `src/client/creatures.ts`. Every new card needs a painting:
  `npm run art:cards <id>` (Blender, and Python with numpy, scipy and pillow). `npm test` fails while one is missing. `npm run art:look` takes
  pictures without a server, and `node scripts/art/gallery/states.mjs <folder> [cafe] [decks] [trade] [grade] [home] [match] [avatars] [wardrobe] [journey] [parcels] [rebuild] [night] [pair]` pictures of the real game with several players. `npm run art:models` rebuilds what stands on the table and in the café.
- **What guests wear:** each thing is a script in `scripts/avatars/items/<slot>/` and a line in `src/shared/wardrobe.ts`. Read `Documentation/AvatarArt/MAKING_AN_ITEM.md` first: it leads from an idea
  to a finished item. Then `npm run avatars <id>`, `npm run avatars:check` and `npm run avatars:look -- <out.png> <what>`. Guests are smooth and round on purpose, unlike everything else here.
- Any source is fine: existing models and textures, procedural ones made in code, or your own made and
  baked in Blender. Pick what fits the direction.
- **Existing art** needs a license that allows redistribution (CC0 is simplest). Add each source to
  `CREDITS.md` with its author, link and license. No art, characters or logos from other games or brands.
- **Blender** runs without a window through its Python package, `bpy`, which needs Python 3.13:
  `uv run --python 3.13 --with bpy scripts/art/<name>.py`. Commit the script next to the file it exports,
  so the model can be changed later instead of starting over. Render with Cycles on the CPU.
- Look at what you made: render or screenshot it, and compare it with the art direction.
- Commit exported files (`.glb`, `.webp`, `.png`) to `public/assets/`. Keep the whole folder under 36.5 MB
  so the game loads quickly.
- **Sounds** are in `public/assets/sound/`, made by `scripts/audio/bake.py` from CC0 recordings and synthesis, all equally loud. Add a line
  there and one in `src/client/soundConfig.ts`, and keep them soft: nothing harsh, nothing louder than the cards.
- **The cover** is `cover.png`: 630×500 rendered at 2x, for itch.io and link previews. Stage it, don't screenshot the game:
  one moment with tension, two or three of its characters, large, in a scene that says what the game is, with the name Moonfall in
  big plain letters and no HUD. `sh scripts/cover/make.sh` makes it and needs only `uv`: `scene.py` builds and lights the scene in Blender from the
  fine models of the card pictures, `title.py` adds sky, haze, color and the name. Light comes from the moon behind them, most of the
  picture stays dark. Look at it: nothing covered, cut off or floating, and still readable at 315×250. Only remake it when asked to.
- **The icon** is `icon.png`, 1024×1024 for Discord and stores: the crescent with a small moon in it from the back of the cards (`drawMoon` in `theme.ts`), made by
  `scripts/icon/icon.py`. The browser tab has it at 128 pixels: `public/assets/icon.png`. Discord cuts it round, so nothing important goes in the corners.
- **The itch.io page's text** is `ITCH.md`: `## ` headings for Title, Short description (one sentence), Description,
  Genre and Tags (up to 10). In the description: what you do and how you win, 3 to 5 bullets on what makes it fun, then the
  controls. Write for players and only about what's in the game now. Only change it when asked to.
