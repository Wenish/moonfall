# The Long Night: dares, engravings, lanterns, spirits and a book

Status: done
Created: 2026-12-31 · Updated: 2026-12-31
Next step: none. A real player's run alone and for two is still to be done

## Goal

Make The Long Night more fun and worth replaying: every run should ask for another plan, and good play should build a stronger deck.
The user approved five features, in this order. "One more run" because the next one is different: no streaks, timers or extra coins.

## Done when

- [x] All five features are in the game, alone and for two, with tests
- [x] Bot wins on level 0: 20 to 27%, for two 40 to 50%, level 10 at least 1% (`scripts/balance.ts`). Alone 20 to 22%, for two 41%, level 10 about 0.8% (30 of 3600)
- [x] Saved runs and profiles from before still load (`RUN_VERSION` stays 1, new fields are optional)
- [x] `GAME.md`, `Documentation/NOTES.md`, `CLAUDE.md` and `public/privacy.html` are up to date
- [x] The `verify` skill is green

## Constraints

- `src/shared/` stays pure. All chance in a run comes from `chance(run.seed, "<purpose>")`, a new purpose for everything new.
- Clients get `viewOf(run)`, never the seed. Ids are saved, so never rename one.
- For two: charms, Light and engravings are shared, deck and stardust aren't. `decider()` picks what's for both.
- Two people can play at every commit. Tests change with the rules. Commits get no credit line for an AI.
- UI text: plain punctuation, no middle dots, em dashes or semicolons (`test/uiText.test.ts`).
- Balance runs and tests not at the same time: together they run out of memory.

## Context pointers

- `src/shared/night.ts`: runs. `travel()`, `decide()`, `dealFight()`, `endFight()`, `viewOf()`, `isRun()`
- `src/shared/rules.ts`: `powerOf()`, `costOf()`, `priceOf()`, `CHARM_EFFECTS`, `fireCharms()`, `SHARED` (for two)
- `src/rooms/NightRoom.ts`: the room. `src/nights.ts`: saving and paying
- `src/client/night.ts` (what's offered), `nightOffers.ts` (the panel), `nightGate.ts` (airlock), `charmIcons.ts`
- `scripts/balance.ts:120-215`: the bot that plays runs. `scripts/art/gallery/night.ts`: pictures of all screens
- Measured before: bot wins 22.9% alone, 40.4% for two, 0 of 240 on level 10. 8.6 of 18 steps before a boss had only one road

## Work packages

### WP-1 Dares and rerolls [x]
Agent: inline
Do: before each fight but the very first and the last boss, pick 1 of 2 dares or none (`src/shared/dares.ts`, task `dare`). A clean win (1 point given up at most) brings
15 stardust. Rerolls of card rewards and traders for 15 stardust, 10 more each time, back to 15 at each stop. Skipping cards brings 10. Strong enemies: 1 of 2 charms. More forks on the map.
Check: `test/night.test.ts`, `test/NightRoom.test.ts`, gallery scenes, balance
Result: 9 dares in `src/shared/dares.ts`, numbers of their own for two (`forTwo`). A place with a dare has no `run.foe` until `decide()` calls `faceFoe()`, and `NightRoom` begins the fight then.
`Task.cards.from` marks what can be rerolled, `Traveller.rolls` counts, `Run.last` tells the client about clean wins and dares, `Run.seen` fills for WP-5. Nine walks draw the map: one road on 5.9 of 18 steps.
Bot: 24% alone, 41% for two (960 and 480 runs), 1% on level 10. All tests, smoke and the pictures in all three shapes are fine.

### WP-2 Engravings and build-around charms [x]
Agent: inline
Do: polishing offers 1 of 3 engravings (`src/shared/engravings.ts`): Polished, Keen (On Attack: Surge 2), Sturdy (On Play: Armor 2), Loyal (first time destroyed in a fight: back to hand), Hungry (+3 Power,
1 Light each time it's played), Bright (On Play: draw 1), Echoing (a Trick happens twice once a fight), Borrowed (Trick or Gear: 2 energy less, 1 Light each time). `marks` beside `polished` in run, `Side` and state.
12 charms for themes (Gear, Weaken, falling, Tricks, growing, moving), `src/shared/themes.ts`, and 1 of 3 offered cards fits what the deck leans to.
Check: `test/charms.test.ts` proves each one, gallery, balance
Result: `src/shared/engravings.ts`, `themes.ts`, `src/client/engravingSigns.ts`, `test/engravings.test.ts`. The deck task "polish" leads to a task `engrave` with 3 options, Polished always among them if it fits.
Loyal and Echoing are used up by taking them out of `side.marks` (`useUp()`), the run keeps them. `Charm.nth` counts through repeated ids in `side.fired`, `Charm.themes` feeds `leaning()`. `Task.cards.fits` says what the first card was picked for.
The balance bot takes theme charms only if they fit, and nothing that costs Light for cards it has twice. Bot: 24.7% alone (960 runs), 45.4% for two and 1.5% on level 10 (480 each). All tests, smoke, pictures in three shapes and of a real fight are fine.

### WP-3 Six lanterns [x]
Agent: inline
Do: a lantern to begin with (`src/shared/lanterns.ts`), a charm of the rarity `lantern`, first in `run.charms`. Café (as today) and Tinker's (first Gear each turn 1 cheaper, 2 Gears) are open. Moth (first of your
monsters destroyed each turn: 1 energy, 4 Light less) after a first boss, Paper (first monster moved each turn: Surge 1, 2 cards that move) after 3 dares won in a run, Magpie (60 stardust more, first reroll of a
stop free, campfires 3 Light less) after having 200 stardust, Hollow (8 cards, no plain café monsters, 1 more card at the start of a fight) after a won run. `profile.night.lanterns` and `.dawns` (highest level won with each).
A daily run has a lantern of its day. A milestone track for titles.
Check: tests, gallery of the airlock, bot wins within 5 points of each other
Result: `src/shared/lanterns.ts`, five charms of the rarity `lantern`, a row of six in `nightGate.ts`. `Run.lanterns` says who brought which, `Run.opened` what it opened, `keepLanterns()` puts that into the profile, also when a run
is lost or given up. Changed while measuring: Moth lets On Death happen twice, Paper works on the second move (Surge 2, 7 Light less), Hollow has 5 Light more, Magpie loses 2 Light at campfires.
Bot, 400 to 1000 runs each: Café 23 to 28%, Tinker's 20%, Moth 24%, Paper 28%, Magpie 24%, Hollow 20%. For two 40% (600 runs, all lanterns). Level 10 with all lanterns only 0.3% (2 of 600): measure again after WP-4.
All tests, smoke and the pictures alone, for two, wide and on a phone are fine. `states.mjs` had to click elsewhere, as the airlock is taller now.

### WP-4 Moon spirits [x]
Agent: inline
Do: after bosses 1 and 2 a spirit offers 1 boss charm without a price and 2 blessings with one, instead of 3 boss charms (`src/shared/spirits.ts`, charm rarity `spirit`). About 10 blessings from 3 spirits.
Check: tests, gallery, balance
Result: `src/shared/spirits.ts`, 10 charms of the rarity `spirit`, task `spirit`. What happens at once is in `gainCharm()`, `Stop.ruled` is the price of Quiet Path. All blessings last, so none needs a counter.
Balance needed two changes: a new morning brings 6 Light instead of 4, and enemies of two take fewer points late (`MORE_FOR_TWO`). Bot: 22.4% alone (2400 runs), 40.8% for two (1200), level 10 0.6 to 1.3% (3 times 1200).

### WP-5 The Night book [x]
Agent: inline
Do: a tab "Book" at the airlock: every charm, engraving, blessing, enemy (with how often it's beaten), encounter and lantern met, the rest dark. Lost runs count, too. Titles for a quarter, half and all.
Check: tests, gallery
Result: `src/shared/nightBook.ts` (six chapters, 113 entries), `src/client/nightBook.ts`. `keepRun()` writes it when a run is over, so once for each run, and the end screen says how much was new. A test walks runs until every entry was met.
With the spirits, Tinker's and Hollow fell behind, so they got more Light (3 and 8). Bot, 800 runs each: Café 21.4%, Tinker's 20.1%, Hollow 18.4%. 400 each: Moth 23.3%, Paper 21.5%, Magpie 22.5%.

## Decisions

- 2026-12-31: `Run.seen` is recorded from WP-1 on, so nothing met before the book opens is lost
- 2026-12-31: no dares in the very first fight (new players) and at the last boss (a reward would come too late)

## Ruled out

- Permanent power between runs, and dares that pay coins

## Open questions

- None
