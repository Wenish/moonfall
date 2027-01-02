# Developer notes

Tips and pitfalls that the code doesn't tell you by itself. Add a line when something cost you time, and remove it when it's no longer true.

## Rules and cards
- The rules are pure functions on plain data in `src/shared/rules.ts`, used by the room, the bot, the tests and the client. `CafeRoom` copies the result into the state and paces it.
- `activeSeat(match)` says who can act, not `match.turn`: showdowns differ.
- A new effect needs its text in `cards.ts` and a function in `rules.ts`: `MONSTER_EFFECTS`, `TRICKS`, `ACTIONS`, `DOCK_GEAR_EFFECTS` or `ABILITY_EFFECTS`. When it can be used goes in `NEEDS` or `ACTION_NEEDS`.
- Gear is a first-class board object in `Match.gears` (`{ id, owner, card, on, acts, look }`, where `on === DOCK` means standing in `owner`'s dock and otherwise `on` is the wearing `Monster.id`). Equipment (`card.equip`) can be played directly onto an ally or into the dock, stacks without limit per monster, detaches to `g.owner`'s dock when its wearer dies or returns to hand, and is inactive while unattached. Standalone Dock Gears (`!card.equip`) stand in the dock and trigger via `DOCK_GEAR_EFFECTS`, `powerOf()`, `costOf()`, or `ACTIONS`.
- Equipment with `showdown` (Vanishing Act) waits on the chain as a card, like a Trick, and only gets on the table in `arrive()`: its `play` event has no `gear` then. Ask `isTrickOnChain()` for Tricks, `isCardOnChain()` for both, and `card.type`, not `card.showdown`, when something is only about Tricks.
- Nothing to click on the table goes closer to the player than the monsters in the dock (z 1.02): in wide windows the cards in the hand cover what's there. Look at docks in windows of all shapes with `node scripts/art/gallery/states.mjs <folder> gears`.
- Keywords are defined once, in `KEYWORDS`. A test fails for a keyword no card uses, and for a card without a keyword or effect.
- An effect that moves a card has to pass on its `look`, or the card looks new.
- Replace `side.pile`, never change it in place: the bot's trial copies share it.
- Café cards have no planet: use `colorOf()`, not `PLANETS[card.planet]`. A booster's planet can be `"energy"`.
- Card ids are never reused in a room, also not in a rematch, or hands show the wrong pictures.

- Whatever destroys monsters goes through the same path in `rules.ts`: On Death, Gear off, Bounty paid, On Bounty, On Loss, in that order. Don't take a monster off the table past it, or its Bounty is never paid.
- A Gamble waits for its player, so an effect can't go on after it: `gamble()` in `rules.ts` only puts it in the queue `match.bets`, and what it wins goes in `PRIZES`.
  How it plays is in `GAMES` in `src/shared/gambles.ts`, for rules, bots and client. A new card that gambles needs a line in both. Give something sure first, in the
  card's own effect before `gamble()`, and ask for one thing only: whatever its player does ends it (`playBet()`). While `match.bets` has one, `activeSeat()` is its
  player, and everything but `pick` and `bet` is refused.
- `match.seed` shuffles the cards of a Gamble. Never send it, nor a card that's face down: `showBet()` in `CafeRoom.ts` leaves them out. Bots only go by the odds of
  the whole pile: never let them look at `pile[0]` or at a face-down card in `bet.cards`.

- There are two moons or three: Dr. Mofu's comes and goes as `match.moons[DARK_MOON]`. So never write `1 - zone` or loop to `MOONS`: use `match.moons.length`, `elsewhere()`, `across()` and `heldBy()` in `rules.ts`. It falls in `dropMoon()`, which has to be called after everything that can take a monster off a moon outside a showdown.

## Balance
- `npx tsx scripts/actions.ts [games] [all]` counts for every Action in how many turns bots could use it, had room for it beside everything else (`fits`) and used it, 2400 games in a quarter of a minute. Compare two runs instead of reading one. Bots never weigh its price and spend all energy on cards first, so cheaper Actions mostly show in `fits`. What holds one back is, in this order, energy spent on cards, Exhaust on a monster that just arrived or has moved, and no target. `all` lists every card.
- `npx tsx scripts/doctor.ts <games> [turns/energy/Power/Power cost ...]` is Dr. Mofu's own swarm: how often his moon wins by itself, what stops him and what two copies are worth, for three kinds of bot. 4000 games for each setting take about 15 seconds on all cores. `like <card ids>` compares him with other cards.
- `WITHOUT=<id,id>` before `scripts/balance.ts` leaves cards out, to see what they change for everyone.
- `scripts/balance.ts <games> cards` rates every card, bot against bot. Run it in the background: 300 games take about 2 minutes. Don't run it at the same time as the tests: together they can run out of memory, and test files stop without a message.
- `npx tsx scripts/decks/run.ts --minutes 60` looks for the best deck of each color combination on all cores: `scripts/decks/README.md` says how, `DeckLab.md` what it found.
- Bots play Gear with Actions, sacrifices and extra energy badly, so check those cards with real players.
- Monsters cost energy = Power. To balance one, change its Power cost first, then its effect, and only then add 1 energy: then it goes in the list in `test/rules.test.ts`. About 3 of 5 cards of each color cost Power, and a test keeps all four colors alike: whoever gives one card a Power cost takes it from another of that color and rarity.
- Cheaper monsters also change The Long Night, for one and for two: measure `night 0` and `night 0 two`, and set `GOALS` and `MORE_FOR_TWO` in `night.ts`.
- If these super rares turn out too strong, first raise the energy cost of Dose of Insanity to 4, Deny to 2 and Deathskull in Space Wood to 7.
- `npx tsx scripts/regulars.ts <games>` plays every café regular and champion against the plain bot. `nextAction()` without a style is what The Long Night and `balance.ts` use: keep it as it is.
- Booster odds and grading prices are tight: a test keeps a booster worth less than it costs.

## The Long Night
- Everything random in a run comes from `chance(run.seed, "<purpose>")`: the same seed gives the same run on every machine. A new purpose is a new string. Changing the order of draws changes today's daily run for whoever plays it later, so raise `RUN_VERSION` when saved runs can't be read any more: they're dropped then.
- Clients get `viewOf(run)`, never the run: it has the seed, and with that everything that comes.
- An enemy's `goal` is the player's Light, the player's is what the enemy takes. Use `side.goal`, not `WIN_SCORE`.
- `step` in the table `Night` counts saves: whoever saves with an old one gets `GoesOnElsewhere`. A run and the coins of its fight are saved together in `saveNight()`.
- The café lists the runs being played in `LobbyState.nights`, from the set `nights` in `NightRoom.ts`, and who looks for a partner in `LobbyState.seekers` (`nightSeek`, `nightJoin`, `nightSeat`). Spectators get a `RunView` with `seat` -1: `who` says whose things it shows.
- For two, `Match.partner` holds the waiting player's `Side` and swaps with `sides[0]` before each team turn (`changePlaces()` in `rules.ts`), so all other rules stay 1v1. In showdowns both teammates share seat 0's focus/priority: `Showdown.passed` tracks which crew bits (0/1) have passed on the current window (both must pass), `ChainItem.crew` records who cast it, and `asCrew()` swaps `sides[0]`/`partner` temporarily for validation, casting, and resolution without changing `match.lead` afterwards. Inside its job `lead` is swapped too, so ask what only the attacker can do (adding monsters) outside it, with `crew`. Who passes by themselves is `idle()` of the room: `mayRespond()` between people, as it must not tell what's in a hand, and the exact `canRespond()` in `NightRoom`. Tests that pass by hand there need a playable card in both hands. `CafeState.partner` and `CafeState.lead` sync it; `readMatch(..., waits)` puts each player's own cards and energy at the bottom. Both players have a saved copy under `day = PAIR` (`"two"`) with `self` marking their slot and server-only `pairId`/`mates` (stripped by `viewOf()`); `saveNight()` updates both together, `goes()` avoids overwriting the remaining player's row until they act solo, and `loadPair()`/`reopenPair()` let the same two players continue together via `nightTogether` (private `LobbyRoom.reunions`), while `openNight(player, PAIR)` persists a solo copy when someone chooses "Go on alone".
- For two between fights, `RunView.crew[].doing` is the first task of each and `away` who lost the connection. `seen` in `night.ts` is whose things the panel shows: ask `reading()` before writing "you" in an offer, and use `view.crew[view.who]` for what's always one's own, like the strip. The message `eyes` passes on which `key` of an offer someone has picked. It isn't saved, and both sides forget it when the task changes. A new kind of `Task` needs its words in `nightWords.ts`, and a place in `forBoth()` if one decides for both.
- A charm needs its text in `charms.ts`, what it does in `CHARM_EFFECTS` in `rules.ts` (or where Power and costs are counted), a sign in `charmIcons.ts` and a proof in `test/charms.test.ts`. The bot understands it by itself. `once` works the first time in a turn, `nth: 2` only the second time. `themes` say what it's for: the balance bot only takes one that fits its deck.
- A lantern is a line in `lanterns.ts` (cards, Light, stardust, how it opens) and a charm of the rarity `lantern` with the same id, so everything that knows charms knows it. What opens it calls `opens(run, id)` in `night.ts`: that's kept in the run and put into the profile by `keepLanterns()` with a paid fight or at the end. `LANTERNS=1 npx tsx scripts/balance.ts 2400 night 0` measures all of them, `LANTERNS=lamp-moth,lamp-cafe` only those. Keep them within 5 points of the Café Lantern. The bot doesn't plan for Gear, so the Tinker's Lantern is better than its number. `lamp-cafe` has no rule and isn't in `CHARMS`.
- A blessing is a charm of the rarity `spirit` with its price in the same text, and a place in `spirits.ts`. What it does or takes at once is in `gainCharm()`, what it changes on the way where that's counted (`campfireLight()`, `rewardSize()`, `dealFight()`, `endFight()`). If it can't work somewhere, `meetSpirit()` leaves it out. The balance bot takes any of the three, so its numbers say how strong each one is by itself: those that need a plan (Small Pack, String of Pearls) look weaker than they are.
- An engraving is a line in `engravings.ts`, a sign in `engravingSigns.ts` and a proof in `test/engravings.test.ts`. What it does is in `rules.ts`: `powerOf()`, `costOf()` or `fireMarks()`. `polished` is a list of its own, older than the others, and runs are saved with it: ask `markOf()` instead of reading either list. What works once a fight is taken out of `side.marks` with `useUp()`, never out of the run. In saved runs the task to pick a card for it is still called "polish".
- When a card changes its cost or kind, an engraving in a saved run may not fit it any more. `isMark()` lets it through, or the whole run would be lost, and what it does has to put up with that.
- `weaken()` leaves `weakened` on a monster until the next `cleanup()`, which fires the charms for it. Clients never see it.
- Rare cards alone don't make a first deck stronger: their Power costs slow it down, and with 6 finds instead of large café monsters the bot won half as often. After changing `firstCards()` or many cards, measure `night 0` again. On 2026-12-31 it won 21% alone and 48% for two (22% and 42% with the fixed decks before).
- A dare is one line in `dares.ts`. What it changes is read in `goalOf()`, `rulesOf()` and `dealFight()`, a new kind of change needs a line there and in the test "makes a fight harder". A place with a dare has no `run.foe` until it's decided: the enemy is in the task. `scripts/balance.ts` prints how often each is kept, and `NO_DARES=1` lets the bot take none.
- For two, fights take more rounds and enemies score more: numbers about rounds or points need their own in `forTwo`. With the same as for one, the bot won 29% instead of 41%.
- What's offered is noted in `run.seen` by `meet()`, in `findCharms()`, `faceFoe()`, `travel()` and others. `keepRun()` writes it into the Night book when a run is over (`saveNight()` and `giveUp()`), so once for each run. Anything new that's in one of the lists in `nightBook.ts` gets its place there by itself, but only if `meet()` is called for it: a test walks runs until the book is full. Offer charms only through `findCharms()`: it leaves out what waits in another task.
- How long the late fights are decides far more about balance than how much Light there is: with later goals 2 points lower the bot won three times as often.
- All its screens without a server: `node scripts/art/gallery/night.mjs <folder> [wide|tall|flat|all] [scenes]`. Real browsers with spectators and a partner: `node scripts/art/gallery/states.mjs <folder> night pair`.

## Server
- All floors and matches run in one process, and `FloorRoom` reads the matches directly. It has what guests do on any floor. `LobbyRoom` adds the café, `HomeRoom` a player's room and `StoreRoom` the furniture store.
- A player's room runs once at most: `openHomes` in `src/lift.ts` knows which are open. Its Colyseus id is public, so `HomeRoom` lets in only who has a pass from the lift.
- Colyseus disconnects whoever sends a message a room has no handler for. Coffee, the cashier and grading have theirs only in the café, so `index.ts` asks where you are (`here`) before it sends them. In development it only reports an error, so a missing handler shows up on the live server. A client closed that way (`CloseCode.WITH_ERROR`) leaves the floor at once. The same code is used when a reconnection replaces a stale connection, which `checkReconnectionToken()` in `FloorRoom.ts` tells apart.
- When a player joins a floor again, their dropped guests waiting to reconnect on any floor are removed in `welcome()`. Open connections of the same player stay.
- Don't add `.view()` to `CafeState`: spectators see what's public, and hands are messages to their owner.
- `/health/live` is for the host and must never ask the database, `/health` is for people and does: see `src/health.ts`.
- `railway config apply` restarts the server when a setting changed, and does nothing when none did. In Git Bash on Windows it says that the CLI is too old: it asks the program in `$_` for its version, so use PowerShell.
- `pingMaxRetries` in `app.config.ts` is high on purpose: slow computers freeze for seconds while the table is built.
- A paid booster stays in `profile.unopened` until all its cards are turned, so a lost connection loses nothing. Only then does it count in `stats.boosters`, once. Those opened before 2026-12-31 weren't counted.
- Trades aren't limited against second accounts yet, so their milestones only bring titles.
- Orders (`src/shared/orders.ts`): the next three come from the cards someone owns and how many orders they've finished, and are saved in the profile. `cards` of an order says both what counts and what someone has to own (`own`), so an order can't be handed out that their cards can't do. Measure a new one with bots: 2 to 3 matches with a deck that suits it. Progress is in the same save as a match's or a night fight's coins. In tests, give players with a starter deck their own `orders.list`, or results change with their cards.
- Milestone ids are saved in `profile.milestones`: never rename one.
- `stats.highGrades` was added on 2027-01-02. Before, the graded cards someone had were counted, so `readProfile()` starts older profiles with those, or with what they already claimed.
- `src/challenges.ts` holds asks for a match, `FloorRoom.seatBoth()` reserves both seats in the seating queue. `matchMaker.createRoom()` returns only a listing: `getLocalRoomById()` gives the room itself.
- Invite codes are in memory in `src/invites.ts`. Their seat in the lobby carries `INVITE_PASS`, as `LobbyRoom` doesn't keep keys, and the friend is told about the host when their page asks for `profile`.
- Friendships and blocks are the table `Bond`, read and changed only in `src/friends.ts`. Clients get the row's id, never the other player's. Who is where is in memory there too, and so are blocks, for `keepingApart()`: after changing a block call `blocksChanged()` and then `bondChanged()`.
- The name over a head is `publicName()` in `src/profiles.ts`. Tables on a floor know players by name, so `rename()` waits until they stand.
- The recap of a finished match is JSON in `CafeState.recap`, so reloads and spectators get it. Regulars' ids are saved in `profile.regulars`, and champions' too: whoever counts regulars goes through `REGULAR_IDS`, which has no champions.

## Database
- Prisma stays on version 7: Neon's adapter and the one for PGlite (Postgres in memory) are made for it. `prisma@latest` is 8, which works differently.
- Migrations need `DATABASE_URL_UNPOOLED`. `prisma.config.ts` gives the address only to `migrate deploy`, `status` and `resolve`, so `migrate dev` and `reset` can't empty the real database.
- `db:migration` compares the schema with the last commit: commit a schema and its migration together.
- `atomically()` locks players with `pg_advisory_xact_lock`, always in the same order. In memory there's one connection, so tests can't show a missing lock.
- In memory, using the global `db` inside `atomically()` waits for itself until it times out.
- No top-level `await` in what the tests load: mocha then loads Colyseus in a way that breaks it.
- Prisma's client sets a global `__dirname`, which keeps Colyseus from starting. `storage.ts` removes it.
- `STATE_DIRECTORY` keeps the local database in a folder. `trading.test.ts` uses it to kill a server during a trade.
- Colyseus reads `.env` and `.env.<NODE_ENV>` by itself. Keep Neon's address in `.env.local`, which it doesn't read.

## Client
- Text players read has no middle dots (`·`), bullets, long dashes or semicolons. Put a count or a level in parentheses, and use a comma or a full stop between sentences. `test/uiText.test.ts` checks it.
- The game was called Moonhold Café before it was Moonfall. The keys in `localStorage` still begin with `moonhold-`: renaming them would lose guests their cards and sign everyone else out.
- Events arrive before the state that goes with them: in `showEvent`, `match` is still the one from before.
- The dash in `reach()` is timed to `resolveClash` in `CafeRoom`: change both together.
- `scene.hit()` is the one place for a blow. Use it for new damage.
- What has to be there on first sight belongs in `arrived()` in `index.ts`: the loading screen waits for it.
- While spectating (`watching`), `seat` is only who's shown at the bottom. Check it for new texts and inputs.
- Put cards on screen with `art.view(id)`.
- Preview all three card backs with `npm run art:look .smoke/backs.png "view=backs" 1515 750`. The decks, enemy hand, Gambles and boosters take separate pictures of `cardBack()` in `booster.ts`. Keep the print the same for a whole page, since some of those pictures are made only once.
- What only shows something and lies over what can be clicked needs `eventMode: "none"`. Everything on the stage is hit otherwise, also texts nobody made clickable and what has faded to `alpha` 0.
- On a click, repaint what's there instead of drawing the page anew. New nodes can't be hit until they were rendered once, and what's destroyed between press and release never gets its click: see `nightBook.ts`.
- On rares the set's symbol is printed in white, only as a mask: `emblem()` in `foil.ts` gives it its color. Where it is, for both, is `SIGN` in `setSymbol.ts`.
- `index.ts` joins the next floor before it leaves the old one. Messages and states of the old one can still come: its handlers check `current()`.
- Text fields are HTML and always above the canvas. Close what has one before something else opens over it.
- Forecasts are made from `trueMatch()`: `readMatch(..., waits)` swaps the two of a co-op run. Chain entries come with -1 where the rules have nothing, which `forecast.ts` takes out.
- Rings and signs before playing are `reach.ts`. New cards need nothing for them, nor for what flies as it happens: `touchedBy()` and `credit()` in `rules.ts` compare the monsters before and after every effect and write `touched` and `gains` into its event, and `forecastReach()` plays it out for the preview. An effect that runs outside of them shows nothing. They compare only what the effect sets itself, not Power that changes along with it, like Formation. Bots' trials (`match.trial`) skip it, for speed.
- What a player points or aims at never goes to the server: even that somebody aims says that they have something to play. There was a message `aim` for a day, and it was taken out for that.
- Effects fly in `effects.ts` (looks, one for each kind in `TOUCHES` and `GAINS`) by the times of `effectPlan.ts` (pure). A new kind needs both, and a sign in `reach.ts`. Until one has arrived, `coming` in `index.ts` keeps the monster's number, and `effects.due()` in `scene.ts` its place, its Shield and its end. Cards with a choreography of their own are in `STAGED`.
- `effect: true` on damage and blocks says they come from an effect, so they wait for it. Those of a clash don't.
- `portraits.ts` draws avatars' faces for every screen, one per frame, and only destroys textures nobody shows.
- Frames stop in a hidden tab, so `alertTurn()` reads the room's state itself.
- After rendering into a texture with mipmaps, call `source.updateMipmaps()`, or it's blank.

- Inside Discord the page can only reach Discord, which passes `/server` on to the game server and everything else to GitHub Pages. Scripts
  written in the page don't run there, so `index.html` has none: `public/loading.js`.

### Guests and what they wear
How it all works is in `Documentation/AvatarArt/HOW_IT_WORKS.md`. What trips people up:
- A guest is one skinned mesh in `avatars.ts`. To put something in a hand, read the bone's place from the pose: there's no node for it.
- After `applyPose()`, call `avatar.animate()`: the lights of some accessories would otherwise stay behind the pose.
- `Guest.avatar.node` is empty until the models are there. The loading screen waits for `dressed()`.
- `avatarRig.ts` is written by `npm run avatars`. A change to bones or paints in `scripts/avatars/kit/rig.py` changes every model: make them all again and commit both.
- Only colors in `palettes.ts`, or the color a thing comes with, get past the server.
- An id in `wardrobe.ts` is saved with players. Never rename one or take one away.
- A super rare monster needs an entrance in `src/client/entrances/` with a sound of its own, and so does a rare one of centuries 1 to 7, or `test/entrances.test.ts` fails. It has to end standing exactly as the monster does without one. Look at them with `node scripts/art/gallery/spells.mjs <out.png> <ids,comma> <seconds,comma>`.
- An effect that fires as a showdown begins (`opening` in `TRIGGERS`) runs in `travel()` in `rules.ts`, for the attacker's monsters first. `match.showdown` is set by then. Who is sent there with `sendTo()` doesn't attack or move in the sense of the rules.
- Resonance is read in `powerOf()`, so moving or destroying one monster can change the Power of another on the other moon. `cleanup()` goes on until nothing else falls.
- A picture in a rare's window can be smaller than the window: `subjectOf()` in `cardArt.ts` stretches each layer to its size. Drawn 1:1 it would only fill a corner.
- Every rare needs a world: `scene()`, `foil()` and `front()`, and a super rare `goldLines()` and `polish()` too. One that's missing only shows as "no matching overloaded function" in the browser: look at the card with `shoot.mjs`.
- On the far side of the table the picture ends right above a monster's head: what an entrance shows in the sky goes lower there (`place.near`). A figure looks about 1.5 times as tall as `place.tall`.
- `scene.announce()` has to hear about a played card before the match shows its monster: the entrance starts as that appears. Whoever joins later sees no entrance.
- `matchMedia` is read as `artDirection.ts` loads, so a test that imports drawing code has to define it first: see `test/entrances.test.ts`.

- The darkness and storm of the Dark Moon are `storm.ts`: one number from 0 to 1 takes the light from the lamps (`light()` returns them), the arena, the sky and the planet, and gives it back. What changes one of those in a match has to go through it, or the two fight over it. Look at it with `dark=1` in the art review room, and in a real match with `node scripts/art/gallery/states.mjs <folder> doctor`. `FRAMES=1` in front of it prints how smoothly it runs as he arrives.
- Shaders that are first needed in the middle of a match are drawn once while the game loads, tiny and out of sight (`warm` in `storm.ts` and `spellStage.ts`), or the page freezes for seconds in Chrome on Windows. It has to be on a shape with the same attributes as where it's used: the same material on another one is another shader, and nothing is won. A shader without the lamps (`FlatMaterial`) is made about three times as fast.
- `buildModel()` gives an empty container for everything in `creatureList.ts`, also props like `prop-moon`: change its material only after `ready`.

## Sound
- `bake.py` makes all sounds equally loud. Set volumes only in `soundConfig.ts`.
- Chimes are in C major, like most of the music.
- `seconds` of a loop must be the length `bake.py` prints.

## Testing
- On Windows, Node sometimes crashes while it stops, after all tests of a file passed: exit 127 and `UV_HANDLE_CLOSING`. Run that file again.
- `.github/workflows/cleanup.yml` deletes workflow runs older than 7 days, except the newest 10, with their logs and screenshots. To keep one, download it. By hand, with `dry_run`, it only lists them.
- Runs of The Long Night have a random seed, so a wait that is true already by chance lets a test fail once in a hundred runs: count what was added (`deck.length`) instead of looking whether the last one is the right one. And wait for each client that is checked next, not only for one of them.
- Before a test ends a match by hand (`end([])`), it has to be the player's move: a bot in the middle of its turn goes on, and the match is never over.
- npm keeps flags for itself unless they come after `--`: `npm run creatures -- --jobs 3`. Ids and names work without.
- Tests share one server from `test/server.ts`: a second one in the same process breaks requests. Runs in separate processes work at the same time if each has its own `TEST_PORT`.
- With a small `pace`, a phase can be over before the client sees it. In tests, wait for what stays, like the winner.
- If the dev server restores a broken room, stop it and delete `.devmode.json`.
- Without a graphics card a frame takes a second or more: give browser scripts long waits.
- `server.ssrLoadModule()` in a script loads a copy of the module, so `storage.ts` from there is another database than the server's. Change profiles through a room that runs, like `states.mjs`.
- After `fill()` or `stroke()`, a `Graphics` starts its next path at the last point, so an `arc()` right after one draws a line from there. Call `moveTo()` to the start of the arc first.
- The account form and the chat are page elements, so their CSS in `index.html` copies `frame()` and `Button`: change them together.
- Direct3D, so Chrome on Windows, takes far longer for a shader twice as long: `wear.ts` in one piece froze the page for minutes, and in layers each takes about a second. `prepareWear()` starts them all while the game loads (`KHR_parallel_shader_compile`), and Pixi gets them from the browser's cache. SwiftShader, which the smoke test uses, doesn't show any of this: time a long new shader in a real Chrome on Windows.
- A new `View3D` has its own lights, so every material's shader is made again the first time it's drawn there: the first parcel froze the page for 300 ms. `prepare()` in `unpacking.ts` draws each kind of parcel once while the catalog is open.
- `npm run smoke` takes any free port for the client. Chrome refuses a few of them (`ERR_UNSAFE_PORT`, such as 6668): run it again.
- `npm run smoke` empties its folder first. `SMOKE_DIR=.smoke/run` gives it another one, so other pictures in `.smoke/` stay.
- `node scripts/art/gallery/states.mjs <folder> journey` clicks through the wardrobe with three browsers and fails if something isn't saved, seen by others or back after leaving. Its clicks are places on a 1280×720 screen: after moving something in the wardrobe, move them too.
- `states.mjs <folder> rebuild` tries out and builds a floor and a wall while a guest watches, and fails if the guest sees too much or the coins are wrong. Its clicks are places on a 1280×720 screen, like those of `journey`.
- `states.mjs <folder> parcels` buys and unpacks furniture, and fails if something is bought twice or for nothing. In the store a mouse click on a piece walks there and opens the catalog by itself, a finger only walks: one more Space with the mouse already buys. The script opens the catalog at the counter with Space.
- `states.mjs <folder> aims` shows whom effects hit, for who plays, the enemy and a spectator. Each kind of effect, moment by moment: `spells.mjs <out.png> effect:all 0.15,0.3,0.6,0.8`, with `"source=4&target=3&dies=1"` from someone who dies.
- `states.mjs <folder> social` goes through the regulars, forecasts, recap and friends, and finds buttons by their text.
- To look at one card or effect, use the pages in `scripts/art/gallery/` instead of playing until it shows up.
- Run one script of `scripts/art/gallery/` at a time: each starts Vite, and two at once get "504 Outdated Optimize Dep".
- itch.io takes 1000 files and folders at most, and `npm run smoke` fails above that. So the build puts the short sounds and the three layers of each rare card together (`packs()` in `vite.config.ts`, read by `src/client/pack.ts`). `public/assets/` and `npm run dev` have them one by one. The next to put together would be what guests wear, or creatures by set.
- `public/assets/` has a limit of 36.5 MB, which a test checks. It went up from 36 for Dr. Mofu, so that no older art had to get worse. A piece of furniture takes about 5 KB of `models.bin`.
- The store is much larger than a room: its light and shadows follow the camera (`followLight()` in `lights.ts`), far pieces are hidden, and its floor is drawn by `storeHall.ts`. `PieceState` keeps `x` and `z` as `int8`, so no layout can be wider than 127 tiles. Its planet hangs behind its back wall (`sky()` in `home.ts`), and `scene.ts` makes the sky's dome and the camera's `far` larger while you're there.
- Barriers are drawn by `buildPiece()` from the same parts as the store's walls (`src/client/furniture/barriers.ts`), so both look alike. A barrier gate's moving top and panel (`flapParts()`) aren't baked: `buildPiece()` adds them.
- On furniture, an `INK` ball that's taller than wide is taken for an eye and doesn't show. Use a box for eyes.
- A gate keeps whether it's open in `on` and is switched with the `switchLamp` message. The laser gate is closed while `on`, so ask `isOpen()` in `src/shared/furniture.ts`. `passable()` in `src/shared/home.ts` says what guests walk through.
- "permission denied" on port 5173 on Windows: Hyper-V or Docker reserved it. `npm run dev -- --port 4300` works.
