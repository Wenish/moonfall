# No card that's simply worse than another

Status: done
Created: 2027-01-02 · Updated: 2027-01-02
Next step: none

## Goal

Jonas finds it dull when one card is clearly worse than another, or the same card twice (Akita Ashigaru and Chili Fox, Molten Excavator and Ember Archer). Find all such cards and change them, with new effects where needed.

## Done when

- [x] No card costs as much as another of its color (or a neutral one) or more, and does nothing the other doesn't do as well or better
- [x] A test finds new ones with the same words, abilities or numbers
- [x] Measured with bots: the changed cards are about as good as the card that beat them
- [x] The `verify` skill is green

## Constraints

- A monster costs as much energy as it has Power, but for the list in `test/rules.test.ts`. Shares of cards with a Power cost: `GAME.md` "What cards cost", and the test above that list
- Every rule, its text and its test change together. `GAME.md` and `Documentation/Expansions/*/CARDS.md` have every card's text

## The cards

| Card | Beaten by | Plan |
|---|---|---|
| Moon Rabbit Engineer 3+1, draw 1 | Telescope Heron 3, best of 2 | 3 energy: draw 1, or 2 with a Gear |
| Snapshot Minnow 3, Warp | Thalassian Navigator, Nebula Drone | On Attack: Daze the weakest enemy there |
| Ambassador of the Deep 3+1, daze up to 4 Power | Kappa Tactician 3, any | On Reaction: send the weakest enemy there home |
| Acorn Squirrel 4, P2, Thornling | Cosmic Tanuki 3 | The Thornling gets Boost 1 |
| Flowerpot Snail 3, Grow 3 | Astral Kitsune 3, Stealth, Grow 4 | Kitsune: Grow 2. With 1 Power it fell from 58% to 44% |
| Sumo Panda 4, Armor 1 once | Imperial Sunwarden 4, Shield, Legacy 2 | Armor 1 at the start of each turn |
| Memory Acolyte 2+1, Weaken 1 on its moon | Kage, Lampshade Moth 2 | On Death: Weaken 1 for the strongest enemy, draw 1 |
| Foundry Initiate 3+1, Armor 2 for itself | Railway Enforcer 4, the same with Power 4 | Armor 1 for all of yours |
| Bubble Helmet 3, Equip 2 | Force Umbrella 3, the same and an Action | 2 energy, Equip 1 |
| Flare Shot 5, 3 damage | Pocket Meteor 5, 4 damage | 3 energy |
| Pocket Meteor 5, 4 damage | Thunder Bolt 5, destroy | 4 energy |
| Silent Meditation 1+1, draw 1 to 2 | Star Charts 1+1, draw 2 | Draw 1, and 1 more for each moon with a monster of yours |
| Vanishing Act 1+1 | Tactical Withdrawal 1+1, heals too | Instead of a card: Daze the strongest enemy there |
| Kiai! 3+2, Surge 2, draw 1 | Dose of Insanity 3, much more | 1+1 |
| Overheat 4, Surge 3 | Dose of Insanity 3, Fan the Flames 2 | 3 energy, Surge 5 |
| Portal Belt 4+1, Equip 2+1 | Resonance Compass 1, for 1 Power less | 2+1, Equip 1 |
| Stage Fright 2, Weaken 1 (Encore 3) | Poison Needle 1, Weaken 1 and Pin | 1 energy |

## Work packages

### WP-1 Rules, texts, tests, docs [x]
Agent: inline
Files: `src/shared/cards.ts`, `src/shared/rules.ts`, `test/`, `GAME.md`, `Documentation/Expansions/EchoesOfEternity/CARDS.md`

### WP-2 Measure and correct [x]
Result: in `Documentation/DeckLab.md`, "After the last run"
Agent: inline
Do: four copies in a deck, each card before and after, next to the one that beat it

### WP-3 Verify, pictures, notes [x]
Agent: inline

## Decisions

- 2027-01-02: Thornling and Shadeling stay as they are, because a dozen cards put them on the table
- 2027-01-02: rarity doesn't excuse being worse, because Jonas compared across rarities
