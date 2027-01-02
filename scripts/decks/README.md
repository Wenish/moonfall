# Deck search

Finds the best deck of each color combination by playing bot against bot, and says how many neutral cards (the café's, without a planet) are in it.

## What "best" means

The legal deck with the highest **win rate against a frozen field**: one top deck of each of the ten color combinations, its own included.
- All ten opponents come up equally often, and so does going first.
- The game's plain bot plays both sides (`playTurn()` in `src/shared/bot.ts`), so a deck is best *for that bot*. It plays Gear with Actions, sacrifices and extra energy badly.
- Every card is available, super rares too. Alternate pictures play the same as the first one, so they're left out.
- The energy deck is the one the game suggests (`autoEnergy()`).
- Decks are checked with the game's own `whyNotDeck()`: 20 to 25 cards, two copies at most, two planets at most. A deck of a pair needs at least one card of each.

There are four combinations of one planet and six of two. A deck of neutral cards alone is legal too, but gets no energy cards and can't play anything, so it isn't searched.

As a second number, the best deck also plays random decks from `buildDeck()`.

## How it works

1. **Search.** The combinations play each other, so each match counts for both. A linear model for each combination (`model.ts`) learns from all those matches what each card adds to the win rate, and how many monsters, cheap cards and energy in all are good. New decks are drawn from what could be true (Thompson sampling): cards that might be good are tried, bad ones soon aren't. A single swapped card changes the win rate by about a point, and telling that apart deck by deck would take thousands of matches for each.
2. **Finalists.** The best deck of each combination is frozen as the field. Then 32 candidates of each play it, all with the same seeds, and the weaker ones go out in four rounds.
3. **Confirmation.** The last five play the field again with new seeds. Who's first was decided before, so the win rate isn't flattered by picking the luckiest.

Win rates come with their standard error and a 95% interval (`fitness.ts`). Everything random comes from one seed.

**Converged** means: over three blocks of the search in a row, the best deck kept its number of neutral cards, give or take one, and at least 80% of its cards each time (`converged()` in `search.ts`).

What it can miss: cards that are only good together. The model adds up single cards, and only the finalists show whether a whole deck works.

## Use

```sh
npx tsx scripts/decks/run.ts --minutes 60             # all ten, an hour at most
npx tsx scripts/decks/run.ts --minutes 60 --resume    # goes on after it was stopped, with the time that's left
npx tsx scripts/decks/run.ts --size 0.1 --blocks 3 --state .decks/trial.json --out .decks/trial   # a short trial
npx tsx scripts/decks/run.ts --combos cindra,cindra+vitrix                                        # only these, against random decks of the others
```

- **All cores:** matches of all combinations go to one process per thread, less two, at low priority. Which one plays what doesn't change the result: every match has a seed of its own. Don't run the tests at the same time.
- **Stopping:** the run is saved after every block, round and part, in `.decks/run.json` (not in git). Ctrl+C loses at most the one being played.
- **The limit:** a run has a fixed number of matches (`DEFAULTS` in `search.ts`), and `--minutes` ends it earlier if needed. Each stage has its share of the time, so there's always enough left to confirm the decks.
  Before the 500,000 matches per combination in `target` the search doesn't stop by itself. After that it stops as soon as all combinations have converged.
- **The same again:** `done` in `results.json` says how many blocks, rounds and chunks were played. With the same seed and `--blocks`, `--rounds` and `--chunks` set to those, without `--minutes`, the result is the same on any computer and with any number of workers, as long as the rules and cards are those of the commit in `rules`.

Results are in `results/`: `results.json` has everything, `top-decks.csv` the best five decks of each combination. What they say is in [Documentation/DeckLab.md](../../Documentation/DeckLab.md).
