# Neon Outlaws: what was tested, and what wasn't

As of 2026-12-31, on the branch `neon-outlaws`. All numbers are from runs on one machine (Windows 11, RTX 4070 Ti, Chrome). No people have played the
set yet: everything about balance comes from bots.

## The set

63 cards, checked by `test/neonOutlaws.test.ts`: 15 per planet (6 commons, 4 uncommons, 3 rares, 2 super rares) and 3 for the café (2 rares,
1 super rare). No monster without an ability, no older card changed. Every card is played once on a legal table, and every keyword has tests for its edge cases
in `CARDS.md`.

**The last run of all checks:** typecheck clean, 563 tests passing (106 of them in `neonOutlaws.test.ts`, 4 in `entrances.test.ts`), smoke test passing, its screenshot looked at.
`npm run creatures:check` finds nothing over a limit in this set. Its one `!` is `vitrix-crane`, an older model.

## Balance

**How to read it.** `scripts/balance.ts` lets two bots play random decks. A card's number is how many percentage points more often a deck wins with it
in. Bots don't plan a combo, seldom put on Gear (some are played in only 2 to 4% of the games they're in) and use Actions badly, so cards that need
a plan look weaker than they are.

**Commons, uncommons and rares**, 4 runs of 120 games per pairing:

| | Cards | Mean | Spread | From | To |
|---|---|---|---|---|---|
| Older centuries | 259 | 0.0 | 2.4 | -7.1 | 6.7 |
| Neon Outlaws | 54 | -0.8 | 2.2 | -4.5 Desert Huntress, Saloon Bartender | 3.6 Black Market Express |

Whiskey (3.5) and Black Market Express (3.6) are as strong as the best older café cards, Croissant Ram (4.0) and Kettle Hound (3.6). They go
in every deck, so watch them first.

**Super rares** aren't in those decks. Each was measured by itself: two copies against two Kettle Hounds in their place, 1,080 games each way (The Stranger
2,160). The error of a difference is about 2 points.

| Card | Wins with it | Without | Difference |
|---|---|---|---|
| Scarlett Vayne | 48.7% | 51.9% | -3.2 |
| Lucian Graves | 50.9% | 56.3% | -5.4 |
| Nyxara | 48.2% | 54.2% | -6.0 |
| Jax Hellborn | 45.2% | 51.6% | -6.4 |
| The Stranger | 48.5% | 55.6% | -7.1 |
| Alexander Cross | 48.3% | 57.8% | -9.5 |
| Atlas Kane | 45.9% | 55.6% | -9.7 |
| Seraphine Six | 42.5% | 53.1% | -10.6 |
| Lady Velvet | 47.1% | 58.0% | -10.9 |
| *Older:* Kiln Drake | 51.0% | 51.9% | -0.9 |
| *Older:* Deathskull | 49.3% | 53.7% | -4.4 |
| *Older:* Canopy Titan | 50.0% | 55.2% | -5.2 |
| *Older:* Enkai | 47.3% | 54.2% | -6.9 |
| *Older:* Eclipse Tortoise | 46.9% | 56.9% | -10.0 |
| *Older:* Tempest Leviathan | 44.9% | 58.3% | -13.4 |

Large monsters all look bad here, because a bot can't use two cards for 6 to 9 energy well. The new ones are within the range of the older ones. Four were too
weak and got cheaper or stronger: see "Changes after testing" in `CARDS.md`.

**The colors**, with all eight centuries: Cindra 49%, Vitrix 47%, Mosshara 52%, Nocthra 51%.

**Only new cards, super rares too**, 2,700 whole matches against each other: no error, none that didn't end, at most 27 actions in a turn. Cindra 50%,
Vitrix 48%, Mosshara 52%, Nocthra 50%. The first player wins 48%. 9.7 rounds on average, against 8.8 with only older cards: the set is a little slower.

**Café regulars** with new cards in their decks: Bruno 33% before and 35% after, Sable 51 and 50% (280 games each), Juniper 62 and 60%, Vesper 51 and 44% (630 games each).

**The Long Night**, 800 runs before and after: won 23.5 and 21.3%, past the first boss 82.5 and 82.9%, past the second 57.0 and 57.6%. The error is about 2 points, so no
difference can be seen.

## Looked at

- All 63 cards, and all 39 figures from the front, the side, the back, without paint and on the table: `node scripts/art/gallery/sheets.mjs <folder>`.
- The nine entrances at several moments, on both sides of the table and with reduced motion: `node scripts/art/gallery/spells.mjs`.
- The real game with two players and someone who watches: `node scripts/art/gallery/states.mjs <folder> outlaws`. Two entrances at once, a Gamble, Bounty and
  Quickdraw marks and a showdown. All three see the same, and nothing is left on the table afterwards.
- Every kind of Gamble, for who plays it, the enemy and who watches, on a computer and a phone: `node scripts/art/gallery/states.mjs <folder> gambles`.
- The filters in the collection and in the deck builder, on a computer and on a phone.

## Speed and size

- **12 new against 12 old monsters** on the table, six runs of each, taking turns (`speed.mjs`, 1500 x 850, without waiting for the screen): the median is 1,586 frames per
  second with new ones (super rares and rares) and 1,579 with old ones. No difference that can be measured. The limit was 10% slower.
- **Two entrances at once** in the real game, while three browsers draw at the same time: half of the frames within 6.9 ms and 99 of 100 within 8.1, on a screen with
  144 Hz. The first time ever there is one of 33 ms, when the graphics card gets to know the effects.
- **One mesh and one draw call** for each figure, as for older ones. At most 5,910 points, 139 KB for commons and uncommons and 198 KB for rares and super rares. That is about twice the
  file of an older creature, and it's loaded when the card is first needed.
- **All assets** are 31.7 MB. The limit went from 28 to 36 MB for this set.
- Not measured: phones, weak graphics chips and memory over many matches in a row.

## Known limits

- **Large monsters in the hands of bots** say little about how strong they are in those of a good player. Look at The Stranger, Nyxara and Lady Velvet first once
  people play them: their value depends most on timing.
- **Gear** (Six-Shooter Mk. IV, Plasma Lasso, Lucky Star, Phantom Spurs, The Peacemaker) is played too seldom by bots for a reliable number.
- **Vesper** may have become weaker (51 to 44%, about two and a half times the error of the difference). The deck was left like that, because 44% still fits a "fair" regular.
- **Alexander Cross, Atlas Kane and Hunter Knox** look related from afar, because all three have dark beards.
- **No second model for the entrances.** The plan had one in an action pose for each super rare. That would have been 1.7 MB more to load, and the entrances work without.
- **A monster at 0 Power** can stand there until the next action if a Gear weakens it. That's an older fault of `nocthra-g`, not one of this set.
- **Not tested:** other browsers than Chrome, real phones (only their screen sizes), slow connections, and more than two entrances at once.
- **Pages that were open before the update** don't know the new cards until they're loaded again.
