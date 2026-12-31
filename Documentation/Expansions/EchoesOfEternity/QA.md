# Echoes of Eternity: what was tested, and what wasn't

As of 2026-12-31. All numbers are from runs on one machine (Windows 11, Chrome). No people have played the set yet: everything about balance comes from bots.

## The set

64 cards, checked by `test/echoes.test.ts`: 15 per planet (6 commons, 4 uncommons, 3 rares, 2 super rares), 3 for the café (2 rares, 1 super rare) and the Moon-Worm, so 24 commons, 16 uncommons, 14 rares and 10 super rares. Every id and name is there once, no monster is without an ability, and every card has a test of what it does. Two clients in a real room see the same Legacy.

**The last run of all checks:** typecheck clean, 649 tests passing (80 of them in `echoes.test.ts`), smoke test passing and its screenshot looked at, signing in with Discord passing. The built client has 822 files and folders of the 1000 itch.io takes. `test/art.test.ts` and `test/entrances.test.ts` fail if a model, painting, card world, entrance or sound is missing: none is. `npm run creatures:check` marks `vitrix-skimmer` with 719 points, because it expects at least 800. It was left like that: a glider of few large planes. The other `!` is `vitrix-crane`, an older model.

## Balance

**How to read it.** `scripts/balance.ts` lets two bots play random decks. A card's number is how many percentage points more often a deck wins with it in. Bots don't plan, seldom put on Gear and use Actions badly, so cards that need a plan look weaker than they are. That's true for much of this set, because standing on two moons is a plan.

**Whole decks**, `scripts/balance.ts <games> echoes [seed]`, 12 seeds, 2,160 games for each row:

| | Echoes wins | First player wins | Rounds | Cindra | Vitrix | Mosshara | Nocthra |
|---|---|---|---|---|---|---|---|
| Echoes against itself | | 54.4% | 8.3 | 48.4% | 47.7% | 53.4% | 50.5% |
| Echoes against centuries 1 to 8 | 50.0% | 53.2% | 8.8 | 47.8% | 49.4% | 50.5% | 52.1% |

**Commons, uncommons and rares** among all others, 3 runs of 60 games per pairing:

| | Cards | Mean | Spread | From | To |
|---|---|---|---|---|---|
| Older centuries | 313 | -0.1 | 2.8 | -7.9 | |
| Echoes of Eternity | 54 | -0.5 | 2.8 | -8.8 Tactical Withdrawal | 5.3 The Interstellar Caravan |

The next at the top are The Last Cartographer (4.6), Echo of the Fallen (4.5), Obsidian Infantry (3.9) and Imperial Sunwarden (3.5). At the bottom: Palace Attendant (-6.3), Silent Meditation (-5.7), Lantern Drifter (-5.0) and Kharuun Pathfinder (-4.5). The two café cards go in every deck, so watch them first.

**Super rares**, two copies against two Kettle Hounds in their place, 1,620 games (Aeternum 3,240, Moon-Worm 9,720). The error of a difference is about 2 points.

| Card | Wins with it | Without | Difference |
|---|---|---|---|
| Rhakar | 55.4% | 55.8% | -0.4 |
| Kharuun's Living Horizon | 50.8% | 56.8% | -6.0 |
| Aeternum | 49.5% | 56.6% | -7.1 |
| The Eighth Architect | 47.5% | 54.9% | -7.4 |
| Veyra | 50.9% | 59.4% | -8.5 |
| Moon-Worm | | | -9.0 |
| Aurelia | 44.4% | 53.7% | -9.3 |
| Nymara | 43.7% | 53.5% | -9.8 |
| The Cathedral of Falling Stars | 44.3% | 54.9% | -10.6 |
| Caelion | 40.2% | 53.1% | -12.9 |

Older super rares measured the same way are between -0.9 and -13.4, so nothing was changed. Rhakar is at the top of that range, Caelion at the bottom: his Action pays off only with a good Trick at the right moment, which no bot looks for.

**The colors** with all nine centuries: Cindra 48%, Vitrix 47%, Mosshara 53%, Nocthra 52%.

**The Long Night**, 1,600 runs with the game before this set and after: won 21.3 and 20.5%, past the first boss 82.3 and 81.3%, past the second 55.6 and 55.9%. The error is about 1.5 points, so no difference can be seen. The new version has the Moon-Worm in it too.

## Looked at

`node scripts/art/gallery/sheets.mjs <folder> echoes [names]` makes the contact sheets, and all of them were looked at or drawn again after changes:

| Sheet | Shows |
|---|---|
| `cards-all` | all 64 |
| `cards-civilization-<people>` | each of the six peoples, and who belongs to none |
| `cards-cindra` … `cards-cafe`, `cards-common` … `cards-super` | by color, by rarity |
| `figures-people`, `figures-creatures`, `figures-machines` | 28 people, 10 creatures, 11 vehicles and ships |
| `figures-super`, `cards-portraits` | the ten super rares |
| `figures-shapes`, `figures-backs`, `table-<planet>` | without paint, from behind, on the table |
| `summon-1` to `summon-3` | the ten entrances at five moments |

- **The entrances** from both sides of the table and with reduced motion, where the monster only fades in.
- **All 15 Tricks and Gears** as they're played, the four rare ones from both sides.
- **The real game** with two players and someone who watches: `node scripts/art/gallery/states.mjs <folder> echoes`. All three see the same, Resonance and the forecast agree, and nothing is left on the table.

**What was found and fixed on the way:** a dozen people had no neck, the ninth century's rares had no world behind them, their pictures filled only part of the card, and Resonance Compass looked like a ball.

## Speed and size

- **Two entrances at once** (Nymara and Aeternum) in the real game, while three browsers draw: half of the frames within 6.9 ms and 99 of 100 within 9.3, on a screen with 144 Hz. The first time ever there is one of 44 ms, when the graphics card gets to know the effects. The second time the longest was 11 ms.
- **12 new against 12 older monsters** on the table (`speed.mjs`): 744 to 1,583 frames per second with new ones, 793 to 1,472 with older ones. The computer was in use, so the numbers are all over the place. No difference that can be shown, and none that can be ruled out below a third.
- **One mesh and one draw call** for each figure, at most 6,000 points and 120 KB.
- **All assets** are 35.98 MB of the 36 allowed. That's why the paintings of this set are saved a little smaller than those before.

## Known limits

- **The asset budget is used up:** about 20 KB are left. The next model needs room first.
- **Bots** can't tell how good Caelion, The Sunless Coronation, Crown of Ancestral Echoes, Gravity Weaver and Tactical Withdrawal are. They all depend on the right moment.
- **Gear** is played too seldom by bots for a reliable number.
- **The text on some cards is small,** on Aurelia and Veyra for example, because they have a keyword and a long effect. It's readable enlarged, not in the hand on a phone.
- **Café regulars** don't play cards of this set yet.
- **Not tested:** other browsers than Chrome, real phones, slow connections, weak graphics chips, memory over many matches in a row, and more than two entrances at once.
- **Pages that were open before the update** don't know the new cards until they're loaded again.
