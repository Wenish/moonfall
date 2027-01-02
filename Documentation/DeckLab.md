# How many neutral cards are in the best decks, and how even are the colors?

Neutral cards are the café's: they have no planet and go in every deck. On 2027-01-02 a simulation looked for the best deck of each color combination. It found neutral cards everywhere and large gaps between the colors, so cards were changed, and the same simulation ran again. Each run was 395,200 matches between bots.

**In short**
- The best decks now have **1 to 6 neutral cards out of 25**. Before, it was 4 to 13.
- **Mosshara and Vitrix alone win 42 and 43%** with their best deck, instead of 33 and 36%. The best and the worst one-planet deck are 15 points apart, not 27.
- **Nocthra is still the strongest color**: it's in three of the four best combinations. The best of all wins 64%, before it was 66%.
- Cindra alone fell from 60 to 48%, and Cindra + Mosshara is the weakest combination now (39%).
- "Best" is best for the game's bot, which plays some cards badly. People may well find better decks.

## Result

| Colors | Win rate before | Win rate now | Neutral cards before | Neutral cards now |
|---|---|---|---|---|
| Cindra | 60.4% | **47.5%** | 9 | **5** |
| Vitrix | 35.6% | **42.6%** | 13 | **6** |
| Mosshara | 33.0% | **42.2%** | 8 | **6** |
| Nocthra | 60.1% | **57.3%** | 10 | **3** |
| Cindra + Vitrix | 51.4% | **58.6%** | 4 | **1** |
| Cindra + Mosshara | 43.4% | **39.3%** | 8 | **4** |
| Cindra + Nocthra | 66.2% | **64.1%** | 7 | **2** |
| Vitrix + Mosshara | 43.1% | **47.6%** | 9 | **4** |
| Vitrix + Nocthra | 64.8% | **62.7%** | 8 | **4** |
| Mosshara + Nocthra | 59.0% | **59.3%** | 6 | **2** |

- **Win rate** is against one top deck of each of the ten combinations, its own included, all equally often: 4,000 new matches after the deck had been chosen (± 0.8 points standard error). Each run has a field of its own, so "before" and "now" say how combinations compare with each other, not with an old deck.
- **Color combinations** are all the rules allow: one planet or two. A deck of neutral cards alone gets no energy, so the game no longer lets you play one.

## What was changed

**Power costs.** 84 to 89% of each color's cards used to cost Power besides energy, which felt like a burden, most of all in violet. Now it's 59 to 61% in every color: 2 of 5 commons, 3 of 5 uncommons, and nearly all rares and super rares as before. These cost only energy now:
- **Cindra:** Fuse Weasel, Pocket Meteor, Flashover, Lighter Gecko, Candelabra Goat, Pepper Grinder, Ember Archer, Ember Brazier, Flash Fry, Fan the Flames, Grease Fire, Last Call, Meteor Macaque, Shuriken Storm, Soot Ninja, Frontier Gunner, Dustborn Raider, Amber Fang, Dominion Legionnaire, Solar Standard Bearer, Molten Excavator, Imperial Decree, Resonance Blade
- **Vitrix:** Storm Jelly, Snapshot Minnow, Saucer Squid, Rain Check, Umbrella Ray, Walrus Warden, Force Umbrella, Cosmic Slime, Nebula Drone, Paper Plane, Brain Freeze, Wrong Order, Spirit Koi, Kappa Tactician, Shinobi Scarf, Colony Deputy, Warning Shot, Emergency Escape, Energy Cartridges, Palace Attendant, Thalassian Navigator, Lantern Drifter, Resonance Compass, Glasswing Skimmer, and since the last run Moon Rabbit Engineer
- **Mosshara:** Turnip Badger, Topiary Ram, Garden Path, Flower Crown, Hot Spring Capybara, Flower Pot, Starlight Sprinkler, Walnut Shell, Group Hug, Surprise Sprout, Potluck, Sumo Panda, Cosmic Tanuki, Tea Ceremony, Astral Kitsune, Asteroid Prospector, Frontier Raptor, Into the Sunset, Kai Redwood, Glasshorn Grazer, Reef Guardian, Frontier Transport, Imperial Sunwarden
- **Nocthra:** Juicebox Bat, Dim the Lights, Candle Rat, Jinx Raven, Gravedigger Gopher, Pillow Sheep, Shadow Chime, Eclipse Censer, Stage Fright, Scapegoat, Midnight Oil, Witch Hat, Lantern Yokai, Tengu Crow, Poison Needle, Honor the Fallen, Railway Enforcer, Backstreet Gambler, Wanted Drifter, Saloon Brawl, Outlaw's Bandana, Hive of Singing Stones, Architect Drone, Orbital Courier, Keeper of the Ninth Bloodline, Forge-Class Troop Carrier

In the strongest decks a card without its Power cost is worth 1 to 2.5 points more. So good small cards like Inkwell Slime, Dusk Shinobi and Ninja Kitten kept theirs: without it, Vitrix + Nocthra won up to 71%.

**After the last run**, so not in the results on this page:
- Ripple Ninja costs 1 Power and Storm Jelly none. It was the other way round, but the ninja has Stealth and draws 2 cards, not 1. To bots they're equally strong at the same price: with two copies a deck wins 50% without the Power cost and 45 to 46% with it (about 1,900 matches each, ± 1.2). Bots don't use Stealth to wait, so people should get more out of the ninja.
- Last Call always gives Surge 3, and 5 with Encore. Before, it gave 2 and only with Encore, so Imperial Decree did more for 1 energy less. With four copies a deck won 36.5% before and 46.1% now, and 43.8% with Imperial Decree (2,300 to 5,700 matches each, ± 1 or less). For that the bot was taught to ready a monster with Last Call and attack at once, which it only does with Imperial Decree in the game.
- Imperial Decree costs 1 energy, not 2. Measured the same way, a deck with four copies wins 47.1% instead of 43.8% (6,700 and 5,500 matches). For 1 energy and 1 Power it would have been weaker than before: 38.7% (3,300 matches). Rocket Kettle is at 41.8%.
- Last Call then went from 3 energy to 2, or it would have cost 2 more than Imperial Decree for 1 Surge more. With four copies that wins 47.6% (3,800 matches), as much as Imperial Decree.
- Akita Ashigaru costs 1 Power: for the same price it was Chili Fox with a card on top. With four copies (about 2,200 matches each, ± 1.1) it went from 53.7% to 41.4%, and Chili Fox is at 49.2%.
- Molten Excavator costs no Power in return, so Cindra keeps its share. It was the same card as Ember Archer, only dearer. Now its Action deals 1 damage to all enemies on moons, and the archer's still 2 to one of them: 45.7% and 45.3% (3,000 matches each, ± 0.9).
- Seventeen cards that another one beat at everything got cheaper, stronger or an effect of their own. With four copies each, about 1,000 to 2,600 matches, ± 1 to 1.6 points:

  | Card | What's new | Before | Now | The one that beat it |
  |---|---|---|---|---|
  | Moon Rabbit Engineer | No Power cost, draws 2 with a Gear | 33.2% | 50.2% | Telescope Heron 52.1% |
  | Snapshot Minnow | On Attack: Daze the weakest enemy there | 49.2% | 54.6% | Thalassian Navigator 50.4% |
  | Ambassador of the Deep | Sends the weakest enemy to its dock instead of Daze | 36.0% | 40.4% | Kappa Tactician 48.4% |
  | Acorn Squirrel | Its Thornling has Boost 1 | 47.8% | 55.6% | Cosmic Tanuki 59.5% |
  | Astral Kitsune | Grow 2, not 4, as it beat Flowerpot Snail | 58.2% | 56.2% | Flowerpot Snail 56.3% |
  | Sumo Panda | Armor 1 each turn, not once | 52.7% | 51.6% | Imperial Sunwarden 55.1% |
  | Memory Acolyte | Weakens the strongest enemy anywhere, draws 1 | 44.4% | 48.4% | Lampshade Moth 62.5% |
  | Foundry Initiate | Armor 1 for all of yours, not 2 for itself | 42.7% | 43.5% | Railway Enforcer 55.3% |
  | Bubble Helmet | 2 energy, Equip 1 | 50.3% | 54.7% | Force Umbrella 54.8% |
  | Flare Shot | 3 energy, not 5 | 33.4% | 42.7% | Pocket Meteor 41.3% |
  | Pocket Meteor | 4 energy, not 5 | 39.4% | 41.3% | Thunder Bolt 54.7% |
  | Silent Meditation | 1 more card for each moon where you stand | 32.2% | 31.9% | Star Charts 30.7% |
  | Vanishing Act | Daze instead of a card | 43.6% | 47.8% | Tactical Withdrawal 46.7% |
  | Kiai! | 1 energy and 1 Power, not 3 and 2 | 37.2% | 39.5% | Double Shot 43.5% |
  | Overheat | 3 energy and Surge 5, not 4 and 3 | 38.5% | 44.9% | Fan the Flames 38.8% |
  | Portal Belt | 2 energy and Equip 1, not 4 and 2 + 1 Power | 41.1% | 54.7% | Resonance Compass 56.1% |
  | Stage Fright | 1 energy, not 2 | 50.0% | 48.3% | Poison Needle 49.7% |

  The bots don't plan for Encore, and don't choose when to lose a monster, so Stage Fright, Memory Acolyte and Foundry Initiate should be worth more to people than here.
- Vanishing Act then became Equipment that can be played in a showdown: the same On Play, and its wearer keeps Stealth. Equipping it again costs 1 Vitrix Power. To bots that's as good as before, 45.2% and 45.4% (1,500 matches each, ± 1.3), but they don't use Stealth to wait and hardly ever equip it again.

**Actions.** They cost 1.1 energy on average instead of 1.4, and 7 of 75 ask for Power instead of 21. With Exhaust a small one is free.

| Card | Action before | Action now |
|---|---|---|
| Bellows Wombat | 2 | 1 |
| Campfire Bison | 3 | 2 |
| Comet Skillet | 3 + 1 Power | 2 |
| Star Gondolier | 2 | 1 |
| Sonar Orca | 1 | free, Exhaust |
| Propeller Puffin | 2 | 1, Exhaust |
| Ice Skates | 2 | 1 |
| Beacon Hermit | 2 + 1 Power | 2 |
| Echo Narwhal | 2 + 1 Power | 2 |
| Teacup Wren | 1 | free, Exhaust |
| Cabbage Rabbit | 3 | 2 |
| Gardener Goose | 0 + 1 Power | 1 |
| Walking Hive | 3 | 2 |
| Haystack Yak | 2 | 1 |
| Golden Acorn | 2 + 1 Power | 2 |
| Jinx Raven | 1 | free, Exhaust |
| Gravedigger Gopher | 1 | free, Exhaust |
| Leech Lantern | 2 | 1 |
| Pillow Sheep | 1 | free, Exhaust |
| Magpie Baron | 2 + 1 Power | 2, Exhaust |
| Eclipse Mask | 2 + 1 Power | 2 |
| Travel Mug | 2 | 1, Exhaust |
| Red Panda Ronin | 2 | 1, Exhaust |
| Tea Turret | 2 | 1 |
| Starlight Mortar | 2 | 1 |
| Sparkler | 1 + 1 Power | 1 |
| Hourglass | 2 + 1 Power | 1 |
| Bookworm | 1 + 1 Power | 1 |
| Enkai, the Comet Ronin | 2 + 1 Power | 2 |
| Chrome Mustang | 2 | 1, Exhaust |
| Six-Shooter Mk. IV | 2 | 1 |
| Cherry Dynamite | 2 | 1, Exhaust |
| Leon Sterling | 2 | 1 |
| Plasma Lasso | 1 + 1 Power | 1 |
| Ivy Thorn | 1 + 1 Power | 1 |
| Sierra Frost | 2 | 1, Exhaust |
| Vincent Noir | 1 + 1 Power | 2 |
| Molten Excavator | 1 | free, Exhaust |
| Gravity Weaver | 1 | free, Exhaust |
| Caelion | 2 | 1, Exhaust |
| Crystalback Shepherd | 1 | free, Exhaust |
| Elyssara | 2 | 1, Exhaust |

**Single cards**

| Card | Change |
|---|---|
| Dark Space Lotus | 3 energy instead of 2 |
| Chubei, the Mofu Herder | 6 energy instead of 5 |
| The Last Cartographer | looks at 3 cards instead of 4 |
| Void Scout | On Capture: Draw 1 card, instead of On Play: Look at your top 2 cards and keep 1 |
| Travel Mug | 2 energy instead of 3 |
| Revolving Door | 2 energy instead of 3 |
| Serving Tray | Armor 3 instead of 2 |
| Grandmother Oak | 5 energy instead of 6 |
| Watering Elephant | Boost 2 instead of 1 |
| Dr. Mofu | 5 Power instead of 4: he had become easier to pay for |

**What else was measured**

| | Before | Now |
|---|---|---|
| Random decks: Cindra, Vitrix, Mosshara, Nocthra win | 49.4, 47.7, 52.1, 50.9% | 47.4, 47.7, 52.0, 52.9% |
| Actions: there was room for one beside everything else in a turn | 27% | 31% |
| Actions: bots used one | 19% | 21% |
| The Long Night, level 0, for one | 20.8% won | 20.8% won |
| The Long Night, level 0, for two | 40.4% won | 37.0% won, with enemies that take fewer points than at first |

Bots don't weigh what an Action costs and spend their energy on cards first, so cheaper Actions change little for them. What mostly holds an Action back is that the energy is gone, or that a monster that just arrived can't pay Exhaust yet.

## How sure is the number?

| Colors | Best deck | Win rate, 95% interval | Top 5, in order | Converged |
|---|---|---|---|---|
| Cindra | 5 of 25 | 46.0 to 49.0% | 5, 3, 4, 4, 4 | yes |
| Vitrix | 6 of 25 | 41.1 to 44.1% | 6, 6, 6, 7, 4 | **no** |
| Mosshara | 6 of 25 | 40.7 to 43.7% | 6, 4, 5, 7, 6 | yes |
| Nocthra | 3 of 25 | 55.8 to 58.9% | 3, 4, 4, 5, 2 | **no** |
| Cindra + Vitrix | 1 of 25 | 57.0 to 60.1% | 1, 2, 2, 2, 2 | **no** |
| Cindra + Mosshara | 4 of 25 | 37.8 to 40.8% | 4, 4, 2, 4, 4 | **no** |
| Cindra + Nocthra | 2 of 25 | 62.6 to 65.6% | 2, 4, 4, 4, 5 | **no** |
| Vitrix + Mosshara | 4 of 25 | 46.1 to 49.2% | 4, 4, 6, 5, 4 | yes |
| Vitrix + Nocthra | 4 of 25 | 61.2 to 64.2% | 4, 4, 3, 4, 4 | **no** |
| Mosshara + Nocthra | 2 of 25 | 57.7 to 60.8% | 2, 2, 2, 2, 2 | yes |

- **Top 5** are the finalists of each combination. Their win rates are close, so the exact deck isn't settled, and the range says more than the single number.
- **Converged** means that in the last three blocks of the search the best deck kept its number of neutral cards, give or take one, and at least 80% of its cards each time. Six of ten hadn't: count on two cards either way.

## What stands out

- **No neutral card is a must any more.** Before, Dark Space Lotus and Chubei were each in 8 of the 10 best decks, The Last Cartographer and Void Scout in 6. Now The Last Cartographer and Thunder Bolt are in 5, Void Scout in 3 and Chubei in 2.
- **Dark Space Lotus is in none of the 50 top decks.** 3 energy may be too much for it, at least for bots.
- **Nocthra lives off three cards:** Dead Man's Hand, Lampshade Moth and Puppet Spider are in all four of its decks. They weren't touched. Whoever wants Nocthra weaker should begin there.
- **All 50 top decks have 25 cards**, the most allowed. Fewer never paid off.

## The best decks

The four strongest belong to the champions in the café (`src/shared/regulars.ts`). They win 96 to 98% against random full decks, the hard regulars 58 to 73%.

| Colors | Neutral cards | Planet cards | Energy | Against random decks |
|---|---|---|---|---|
| Cindra | 1 The Last Cartographer, 2 Chubei, the Mofu Herder, 2 Croissant Ram | 2 Double Shot, 2 Imperial Decree, 2 Hinoko, the Ember Mofu, 2 Kaboom Toad, 2 Akita Ashigaru, 2 Chili Fox, 2 Soot Ninja, 2 Deathskull in Space Wood, 2 Nova Wyvern, 2 Enkai, the Comet Ronin | 12 Cindra | 90.5% |
| Vitrix | 2 Void Scout, 2 The Last Cartographer, 2 Thunder Bolt | 2 Resonance Compass, 2 Palace Attendant, 1 Lantern Drifter, 2 Snow Globe Seal, 2 Cosmic Slime, 2 Force Umbrella, 2 Umbrella Ray, 2 Glasswing Skimmer, 2 Walrus Warden, 2 Gravity Manta | 12 Vitrix | 91.3% |
| Mosshara | 2 Void Scout, 2 Thunder Bolt, 2 Aeternum | 1 Flower Crown, 2 Flower Pot, 2 Glasshorn Grazer, 2 Blossom Slug, 2 Cosmic Tanuki, 2 Topiary Ram, 2 Imperial Sunwarden, 2 Grandmother Oak, 2 Rhakar, 2 Midori, the Dreaming Kirin | 12 Mosshara | 93.4% |
| Nocthra | 2 Kettle Hound, 1 The Last Cartographer | 2 Borrowed Time, 2 Return Ticket, 2 Backstreet Gambler, 2 Kage, the Dusk Mofu, 2 Lampshade Moth, 2 Dead Man's Hand, 2 Wanted Drifter, 2 Architect Drone, 2 Abyss Angler, 2 Puppet Spider, 2 Dr. Mofu | 12 Nocthra | 96.5% |
| Cindra + Vitrix | 1 Dose of Insanity | 2 Resonance Compass, 2 Hinoko, the Ember Mofu, 2 Colony Deputy, 2 Lantern Drifter, 2 Snow Globe Seal, 2 Akita Ashigaru, 2 Chili Fox, 2 Force Umbrella, 2 Deathskull in Space Wood, 2 Gravity Manta, 2 Nova Wyvern, 1 Kiln Drake, 1 Enkai, the Comet Ronin | 7 Cindra, 5 Vitrix | 92.9% |
| Cindra + Mosshara | 2 The Last Cartographer, 2 Thunder Bolt | 1 Flower Crown, 2 Flower Pot, 2 Dominion Legionnaire, 2 Hinoko, the Ember Mofu, 2 Chili Fox, 2 Astral Kitsune, 2 Topiary Ram, 2 Grandmother Oak, 2 Rhakar, 2 Kiln Drake, 2 Midori, the Dreaming Kirin | 4 Cindra, 8 Mosshara | 91.9% |
| Cindra + Nocthra | 2 Chubei, the Mofu Herder | 2 Hinoko, the Ember Mofu, 2 Kaboom Toad, 2 Eclipse Censer, 2 Backstreet Gambler, 2 Lampshade Moth, 2 Akita Ashigaru, 2 Shadow Chime, 2 Dead Man's Hand, 2 Juicebox Bat, 1 Abyss Angler, 2 Puppet Spider, 2 Gasha, the Hollow Shogun | 4 Cindra, 8 Nocthra | 97.0% |
| Vitrix + Mosshara | 2 Void Scout, 2 Thunder Bolt | 2 Flower Pot, 2 Glasshorn Grazer, 2 Palace Attendant, 2 Snow Globe Seal, 2 Force Umbrella, 2 Topiary Ram, 1 Reef Guardian, 2 Umbrella Ray, 2 Rhakar, 2 Tsurumi, Crane Kunoichi, 2 Midori, the Dreaming Kirin | 5 Vitrix, 7 Mosshara | 97.3% |
| Vitrix + Nocthra | 2 Kettle Hound, 2 Thunder Bolt | 2 Resonance Compass, 2 Backstreet Gambler, 2 Lampshade Moth, 2 Palace Attendant, 2 Colony Deputy, 1 Drift Fins, 2 Snow Globe Seal, 2 Dead Man's Hand, 2 Telescope Heron, 2 Puppet Spider, 2 Dr. Mofu | 4 Vitrix, 8 Nocthra | 97.5% |
| Mosshara + Nocthra | 2 The Last Cartographer | 2 Glasshorn Grazer, 2 Blossom Slug, 2 Backstreet Gambler, 2 Lampshade Moth, 2 Space Unicorn, 2 Cosmic Tanuki, 2 Dead Man's Hand, 2 Wanted Drifter, 2 Imperial Sunwarden, 2 Puppet Spider, 2 Dr. Mofu, 1 Total Eclipse | 4 Mosshara, 8 Nocthra | 97.4% |

The last column is the win rate against random decks without super rares, in 800 matches (± about 1 point). The four runners-up of each combination are in [top-decks.csv](../scripts/decks/results/top-decks.csv).

## What this can't say

- **Bots aren't people.** The bot plays Gear with Actions, sacrifices and extra energy badly, and doesn't plan over several turns. Cards like that are probably better than they look here.
- **Cards that are only good together** can be missed: the search adds up what single cards are worth.
- **Every card counts as owned**, two of each, super rares too. A new player's best deck looks different.
- **Win rates depend on the field.** Against other opponents they'd be different, and so might the decks.

## Do it again

```sh
npx tsx scripts/decks/run.ts --seed 20270102 --blocks 9 --rounds 4 --chunks 4
```

It takes about half an hour with 22 workers on a Ryzen 9 3900X, and gives the same decks and numbers with any number of workers as long as the rules and cards are the same. For the run before the changes, switch to commit `c6c3180` first. An earlier, longer run (443,200 matches, commit `5a9c54f`) was from before Dr. Mofu came, and its report is this file in commit `945dd14`.

For a more certain result, give it more time: `--blocks 200` goes on until every combination has had 500,000 matches and converged, or 200 blocks are over. How the search works is in [scripts/decks/README.md](../scripts/decks/README.md), everything it found in [results.json](../scripts/decks/results/results.json).
