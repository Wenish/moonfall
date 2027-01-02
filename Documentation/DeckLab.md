# How many neutral cards are in the best decks?

Neutral cards are the café's: they have no planet and go in every deck. This is what a simulation of 443,200 matches between bots found on 2027-01-02, with the rules and cards of commit `20d8e0a`.

**In short**
- The best decks have **6 to 13 neutral cards out of 25**. With two planets it's 6 to 9, with one planet 8 to 13.
- The number is good to about two cards either way. Mosshara, Vitrix + Mosshara and Mosshara + Nocthra are less certain: their search hadn't settled yet.
- It was **63,520 matches per combination, not the 500,000 first asked for**. The run was limited to one hour, and 500,000 would take six to seven.
- "Best" is best for the game's bot, which plays some cards badly. People may well find better decks.

## Result

| Colors | Neutral cards in the best deck | Win rate (± standard error) | 95% interval | Matches simulated |
|---|---|---|---|---|
| Cindra | **9** of 25 | 58.9% ± 0.8 | 57.4 to 60.4% | 63,520 |
| Vitrix | **12** of 25 | 35.9% ± 0.8 | 34.5 to 37.4% | 63,520 |
| Mosshara | **13** of 25 | 34.4% ± 0.8 | 33.0 to 35.9% | 63,520 |
| Nocthra | **8** of 25 | 58.8% ± 0.8 | 57.2 to 60.3% | 63,520 |
| Cindra + Vitrix | **7** of 25 | 49.0% ± 0.8 | 47.5 to 50.5% | 63,520 |
| Cindra + Mosshara | **8** of 25 | 47.1% ± 0.8 | 45.6 to 48.6% | 63,520 |
| Cindra + Nocthra | **6** of 25 | 64.1% ± 0.8 | 62.6 to 65.5% | 63,520 |
| Vitrix + Mosshara | **9** of 25 | 40.7% ± 0.8 | 39.2 to 42.2% | 63,520 |
| Vitrix + Nocthra | **8** of 25 | 63.0% ± 0.8 | 61.5 to 64.5% | 63,520 |
| Mosshara + Nocthra | **8** of 25 | 58.5% ± 0.8 | 56.9 to 60.0% | 63,520 |

- **Win rate** is against one top deck of each of the ten combinations, its own included, all equally often. It was measured in 4,000 new matches after the deck had been chosen.
- **Matches simulated** are all a combination was in. In the search each match is between two combinations and counts for both, so the column adds up to more than 443,200.
- **Color combinations** are all the rules allow: one planet or two.

## How sure is the number?

| Colors | Best deck | Top 5, in order | Median | Range | Still possible (90%) | Converged |
|---|---|---|---|---|---|---|
| Cindra | 9 | 9, 9, 11, 10, 12 | 10 | 9 to 12 | 8 to 12 | yes |
| Vitrix | 12 | 12, 12, 12, 11, 12 | 12 | 11 to 12 | 7 to 13 | yes |
| Mosshara | 13 | 13, 13, 16, 11, 11 | 13 | 11 to 16 | 7 to 15 | **no** |
| Nocthra | 8 | 8, 8, 10, 10, 10 | 10 | 8 to 10 | 7 to 12 | yes |
| Cindra + Vitrix | 7 | 7, 6, 6, 6, 6 | 6 | 6 to 7 | 4 to 8 | yes |
| Cindra + Mosshara | 8 | 8, 8, 8, 8, 8 | 8 | 8 to 8 | 5 to 11 | yes |
| Cindra + Nocthra | 6 | 6, 6, 6, 7, 6 | 6 | 6 to 7 | 4 to 9 | yes |
| Vitrix + Mosshara | 9 | 9, 7, 7, 6, 6 | 7 | 6 to 9 | 4 to 10 | **no** |
| Vitrix + Nocthra | 8 | 8, 10, 9, 8, 9 | 9 | 8 to 10 | 6 to 10 | yes |
| Mosshara + Nocthra | 8 | 8, 10, 8, 9, 8 | 8 | 8 to 10 | 7 to 11 | **no** |

- **Top 5** are the finalists of each combination. Their win rates are so close that none is clearly better than the one in first place (at most 1.9 standard errors). So the exact deck isn't settled, and the range says more than the single number.
- **Still possible** is where 90% of the decks were that the search still tried in its last block. It's wider, because it also has decks that turned out weaker.
- **Converged** means that in the last three blocks of the search the best deck kept its number of neutral cards, give or take one, and at least 80% of its cards each time.

## What stands out

- **Neutral cards are used far more than chance would have it.** They're 21% of the cards a one-planet deck can choose from and 12% for two planets, but 32 to 52% and 24 to 36% of the best decks.
- **One planet needs more of them:** 10.5 on average, against 7.7 with two. Probably a second planet fills the places that neutral cards take otherwise.
- **The weakest decks have the most.** Mosshara (13) and Vitrix (12) alone win only 34% and 36%. It looks as if neutral cards stand in for strong cards these planets lack, at least in a bot's hands.
- **The strongest have few.** Cindra + Nocthra has the fewest (6) and wins the most (64%). Nocthra is in four of the five best combinations.
- **The same few cards do it.** Dark Space Lotus, The Last Cartographer and Void Scout are each in 8 of the 10 best decks, Chubei, the Mofu Herder in 7: in every one with Cindra or Nocthra. They bring energy, the right card or extra monsters, which every deck can use.
- **Nine neutral cards are in none of the 50 top decks:** Espresso Cat, Travel Mug, Red Panda Ronin, Astral Wraith, Serving Tray, Revolving Door, Horizon's Edge, Whiskey and Black Market Express.
- **All 50 top decks have 25 cards**, the most allowed. Fewer never paid off.
- **A deck of neutral cards alone is legal but can't be played.** The rules accept it, but it gets no energy cards, so it can never pay for a card. It was left out here. The deck editor should probably refuse it.

## The best decks

| Colors | Neutral cards | Planet cards | Energy | Against random decks |
|---|---|---|---|---|
| Cindra | 2 The Last Cartographer, 2 Chubei, the Mofu Herder, 2 Dark Space Lotus, 1 Kettle Hound, 2 Void Scout | 2 Double Shot, 2 Chili Fox, 2 Kiln Drake, 2 Hinoko, the Ember Mofu, 2 Quick Reload, 2 Deathskull in Space Wood, 2 Kaboom Toad, 2 Nova Wyvern | 12 Cindra | 93.8% |
| Vitrix | 2 Aeternum, 2 The Interstellar Caravan, 2 Dark Space Lotus, 2 Kettle Hound, 2 Croissant Ram, 2 Void Scout | 2 Thousand Cranes, 2 Drift Fins, 2 Telescope Heron, 2 Tsurumi, Crane Kunoichi, 1 Gravity Manta, 2 Snow Globe Seal, 2 Force Umbrella | 12 Vitrix | 91.6% |
| Mosshara | 2 Aeternum, 2 The Last Cartographer, 1 Fortune Cookie, 2 Astro Golem, 2 Dark Space Lotus, 2 Kettle Hound, 2 Void Scout | 2 Overbloom, 2 Flowerpot Snail, 2 Rhakar, 2 Midori, the Dreaming Kirin, 2 Seed Bomb, 2 Blossom Slug | 12 Mosshara | 91.1% |
| Nocthra | 2 The Last Cartographer, 2 Chubei, the Mofu Herder, 2 Dark Space Lotus, 2 Void Scout | 2 Umbra Cat, 2 Bounty Collected, 2 Dead Man's Hand, 2 Kage, the Dusk Mofu, 2 Lampshade Moth, 2 Pawnshop Possum, 1 Moonlight Séance, 2 Gasha, the Hollow Shogun, 2 Puppet Spider | 12 Nocthra | 98.4% |
| Cindra + Vitrix | 2 Chubei, the Mofu Herder, 2 Kettle Hound, 2 Void Scout, 1 Stacked Coffee | 2 Double Shot, 2 Chili Fox, 2 Hinoko, the Ember Mofu, 2 Deathskull in Space Wood, 2 Kaboom Toad, 2 Nova Wyvern, 2 Tsurumi, Crane Kunoichi, 2 Snow Globe Seal, 2 Force Umbrella | 6 Cindra, 6 Vitrix | 93.0% |
| Cindra + Mosshara | 2 Aeternum, 2 The Last Cartographer, 2 Chubei, the Mofu Herder, 2 Dark Space Lotus | 2 Double Shot, 1 Rocket Kettle, 2 Chili Fox, 2 Hinoko, the Ember Mofu, 2 Deathskull in Space Wood, 2 Nova Wyvern, 2 Flowerpot Snail, 2 Midori, the Dreaming Kirin, 2 Blossom Slug | 7 Cindra, 5 Mosshara | 95.0% |
| Cindra + Nocthra | 2 The Last Cartographer, 2 Chubei, the Mofu Herder, 2 Void Scout | 2 Chili Fox, 2 Hinoko, the Ember Mofu, 2 Pepper Rooster, 2 Kaboom Toad, 2 Abyss Angler, 1 Borrowed Time, 2 Dead Man's Hand, 2 Lampshade Moth, 2 Pawnshop Possum, 2 Puppet Spider | 4 Cindra, 8 Nocthra | 99.3% |
| Vitrix + Mosshara | 1 The Interstellar Caravan, 2 The Last Cartographer, 2 Dark Space Lotus, 2 Torte Colossus, 2 Void Scout | 2 Thornling, 2 Flowerpot Snail, 2 Rhakar, 2 Midori, the Dreaming Kirin, 2 Bubble Helmet, 2 Tsurumi, Crane Kunoichi, 2 Snow Globe Seal, 2 Force Umbrella | 6 Vitrix, 6 Mosshara | 95.8% |
| Vitrix + Nocthra | 2 The Last Cartographer, 2 Chubei, the Mofu Herder, 2 Dark Space Lotus, 2 Void Scout | 2 Dead Man's Hand, 2 Loan Shark, 2 Shadeling, 2 Lampshade Moth, 2 Gasha, the Hollow Shogun, 2 Puppet Spider, 2 Telescope Heron, 2 Snow Globe Seal, 1 Bubble Wrap | 4 Vitrix, 8 Nocthra | 98.5% |
| Mosshara + Nocthra | 2 The Last Cartographer, 2 Chubei, the Mofu Herder, 2 Dark Space Lotus, 2 Thunder Bolt | 2 Flowerpot Snail, 2 Space Unicorn, 2 Blossom Slug, 1 Shadow Chime, 2 Dead Man's Hand, 2 Lampshade Moth, 2 Pawnshop Possum, 2 Gasha, the Hollow Shogun, 2 Puppet Spider | 4 Mosshara, 8 Nocthra | 99.4% |

The last column is the win rate against random decks without super rares, in 800 matches (± about 1 point). The four runners-up of each combination are in [top-decks.csv](../scripts/decks/results/top-decks.csv).

## What this can't say

- **Bots aren't people.** The bot plays Gear with Actions, sacrifices and extra energy badly, and doesn't plan over several turns. Cards like that are probably better than they look here.
- **Cards that are only good together** can be missed: the search adds up what single cards are worth.
- **Every card counts as owned**, two of each, super rares too. A new player's best deck looks different.
- **Win rates depend on the field.** Against other opponents they'd be different, and so might the decks.

## Do it again

```sh
git switch --detach 5a9c54f   # the same rules, cards and search
npx tsx scripts/decks/run.ts --seed 20270102 --blocks 12 --rounds 4 --chunks 4
```

This gives the same decks and numbers with any number of workers, which was checked with small runs. The original run was `npx tsx scripts/decks/run.ts --minutes 60`: it took 53 minutes with 22 workers on a Ryzen 9 3900X, and its time limit ended the search after 12 of 22 blocks.

| Parameter | Value |
|---|---|
| Seed | 20270102 |
| Search | 12 blocks of 16,000 matches, each deck drawn plays 4 |
| Finalists | 32, 16, 8 and 5 decks per combination, with 120, 240, 480 and 800 matches each |
| Confirmation | 4,000 matches for the best deck, 1,200 for each other one, 800 against random decks |

For a more certain result, give it more time: `--blocks 200` without `--minutes` goes on until every combination has had 500,000 matches and converged, or 200 blocks are over. How the search works is in [scripts/decks/README.md](../scripts/decks/README.md), everything it found in [results.json](../scripts/decks/results/results.json).
