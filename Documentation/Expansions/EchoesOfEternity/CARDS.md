# Echoes of Eternity: cards, colors and keywords

The 9th century, 64 cards. This file is the design: what each card does and why. `src/shared/cards.ts` has the numbers that count. When a balance run changes a number, change it here too and say why under "Changes after testing". Who these people are is in [WORLD.md](WORLD.md).

## Rules every card keeps

- 15 cards per color: 6 commons, 4 uncommons, 3 rares, 2 super rares. 3 for the café: 2 rares, 1 super rare. The Moon-Worm came on top of these 63, as a third super rare for Vitrix. That's 24 commons, 16 uncommons, 14 rares and 10 super rares. `test/echoes.test.ts` counts them.
- A monster costs as much energy as its Power. Only the Moon-Worm has 1 less, for coming to every fight.
- Colored cards cost Power of their color, 1 or 2. Café cards cost only energy.
- Every monster does something. None is only numbers.
- No card needs another one of this set to be worth playing.
- No violet card asks for one of your own monsters: there are 5 already.
- A people isn't a color. Each of the six has cards of several, by what they do.

## The question the set asks

There are two moons, and until now the best plan was often to put everything on one. This set pays for standing on both, and for what you lose there. So the question each turn is whether you can afford the second front.

| Color | Does | Doesn't | In this set |
|---|---|---|---|
| Cindra, red | Damage, Surge, Ambush, rewards for kills | Protect, plan ahead | Fights on two moons at once: damage on the other one, Quickdraw, one large attack |
| Vitrix, blue | Decides who is where. Ready, Daze, better cards, answers in showdowns | Win by size | Moves between the moons, sends the weak home, and answers pay for themselves |
| Mosshara, green | Boosts, more monsters, energy, Armor | Remove enemies cheaply | Leaves something to whoever remains, and grows on both moons |
| Nocthra, violet | Weaken, Pin, use of what died, cards at a price | Hit fast | Losses are a resource: the last one can come back or make others stronger |

## Keywords

### Resonance X

*Has +X Power on a moon while you have a monster on the other moon.*

- It counts at any moment, also in the middle of a clash and on the enemy's turn. If the other front falls, the Power is gone at once. If that leaves less than the damage it already has, or nothing, the monster is destroyed.
- Any monster of yours there is enough, also a pinned, dazed or tired one. In the dock it counts for nothing, on either side.
- Like other abilities the same one twice doesn't add up: the higher number counts, from the monster or its Gear.
- Nobody has to hold the moon. It counts in a showdown too.

### Legacy X

*When destroyed, gives +X Power for good to your weakest survivor on the same moon or in the same dock. The last to arrive wins ties.*

- What it gives is a Boost, so it stays until that monster is gone, and shows as one.
- Who falls at the same moment gets nothing. If nobody is left there, the Legacy is lost.
- A stolen monster leaves its Legacy to the side it's on. Its Gear goes back to whoever played it.
- Being returned to the hand or sent to the dock isn't being destroyed.
- In order: On Death, then Legacy, then its Gear comes off, then a Bounty is paid, then On Loss of the others.
- Abilities don't add up here either: the higher number counts.

Existing keywords in the set: Quickdraw, Ambush, Warp, Drift, Grow, Formation, Shield, Shell, Stealth, Surge, Boost, Armor, Weaken, Pin, Daze and Ready. "Your last lost monster" is the one that was destroyed last, the same rule as in older centuries.

## All cards

"Costs" is energy, then Power of its color.

### Cindra

| Id | Card | Costs | Text | What for |
|---|---|---|---|---|
| `cindra-legionnaire` | Dominion Legionnaire, common | 2 + 1 | Power 2. Resonance 2. | The keyword at its plainest. Worth 4 Power as soon as a second front stands |
| `cindra-standard` | Solar Standard Bearer, common | 3 + 1 | Power 3. On Attack: Give your other monsters there Surge 2 each. | Makes a small attack large. Goes with a full moon, not with a lone scout |
| `cindra-infantry` | Obsidian Infantry, common | 3 + 1 | Power 3. Quickdraw 1. On Death: Deal 1 damage to the strongest enemy on its moon. | Trades up by itself: one damage before the clash, one after it |
| `cindra-excavator` | Molten Excavator, common | 4 + 1 | Power 4. Action, 1 energy, Exhaust: Deal 2 damage to 1 enemy on a moon. | Digs out Armor and small defenders, and gives up its own move for it |
| `cindra-storm` | Crystal Storm, common | 2 + 1 | Showdown Trick. Deal 1 damage to all enemies on 1 moon. Deal 2 instead if you have a monster on the other moon. | Better on two fronts, still fine on one |
| `cindra-decree` | Imperial Decree, common | 2 + 1 | Trick. Ready 1 of your monsters and give it Surge 2. | A second attack, or one on the turn a monster arrives |
| `cindra-stormglass` | Stormglass Huntress, uncommon | 3 + 1 | Power 3. On Move: When it moves onto a moon, deal 2 damage to the strongest enemy on the other moon. | Shoots at the moon she isn't on. Every move is a choice between ground and target |
| `cindra-executioner` | Furnaceborn Executioner, uncommon | 5 + 1 | Power 5. On Attack: Deal 2 damage to the weakest enemy there. If it has no Power left, give this monster Surge 2. | Clears the weakest, and hits harder for it |
| `cindra-interceptor` | Solar Lance Interceptor, uncommon | 3 + 2 | Power 3. Ambush, Resonance 2. | Strikes at once while others hold the other moon |
| `cindra-resonance` | Resonance Blade, uncommon | 2 + 1 | Gear. Equip 1. While Worn: Gives +1 Power and Resonance 3. | Makes anyone a flank fighter |
| `cindra-seraphon` | Seraphon, rare | 4 + 1 | Power 4. Quickdraw 2. On Kill: Give this monster Boost 1 and Armor 1. | Every kill makes the next one easier. Alone he falls to a crowd |
| `cindra-mordek` | General Mordek, rare | 5 + 2 | Power 5. Showdown Action, 2 energy: Deal 2 damage to 1 enemy, then 1 more if it has Gear. | The answer to Gear, on both players' turns |
| `cindra-coronation` | The Sunless Coronation, rare | 3 + 2 | Showdown Trick. Give 1 of your monsters Quickdraw 2 this turn. Give it Surge 1 for each of your other monsters. | All for one: turns a wide table into one decisive clash |
| `cindra-aurelia` | Aurelia, super rare | 5 + 2 | Power 5. Resonance 2. On Play: On each moon, give your strongest monster Surge 2 and deal 2 damage to the strongest enemy. | Rewards who already fights on both moons when she arrives |
| `cindra-cathedral` | The Cathedral of Falling Stars, super rare | 7 + 2 | Power 7. On Attack: Deal 1 damage to all enemies there, then 3 to the strongest survivor. | Breaks a defended moon open. Late, large and slow |

### Vitrix

| Id | Card | Costs | Text | What for |
|---|---|---|---|---|
| `vitrix-attendant` | Palace Attendant, common | 2 + 1 | Power 2. On Play: Look at your top 2 cards. Keep 1, the other goes to the bottom. | An early body that finds the next card |
| `vitrix-meditation` | Silent Meditation, common | 1 + 1 | Trick. Draw 1 card. Draw 1 more if you have a monster on each moon. | One card for one energy, two for those who hold both moons |
| `vitrix-navigator` | Thalassian Navigator, common | 3 + 1 | Power 3. Warp, Resonance 1. | Goes from moon to moon and is stronger for whoever stays |
| `vitrix-lantern` | Lantern Drifter, common | 2 + 1 | Power 2. Drift. On Move: When it moves back to your dock, draw 1 card. | Draws for every way home. Weak in any fight |
| `vitrix-withdrawal` | Tactical Withdrawal, common | 1 + 1 | Showdown Trick. Send 1 of your monsters on a moon back to your dock. Heal it and draw 1 card. | Saves a monster from a lost clash and replaces itself |
| `vitrix-compass` | Resonance Compass, common | 1 + 1 | Gear. Equip 1. While Worn: Gives +1 Power and Warp. | Cheap way across. Small on purpose |
| `vitrix-weaver` | Gravity Weaver, uncommon | 4 + 1 | Power 4. Action, 1 energy, Exhaust: Move 1 of your other monsters to the opposite moon. | Moves others to where they count |
| `vitrix-ambassador` | Ambassador of the Deep, uncommon | 3 + 1 | Power 3. On Reaction: Give the strongest enemy in this showdown Daze if it has 4 Power or less. | Every answer in a showdown takes a small enemy out of it |
| `vitrix-skimmer` | Glasswing Skimmer, uncommon | 4 + 1 | Power 4. Drift, Resonance 2. | Scouts one moon and comes back to the other |
| `vitrix-archive` | Celestial Archive Vessel, uncommon | 5 + 1 | Power 5. On Recycle: If this monster is on a moon, draw 1 card. | Turns what colored cards cost into cards |
| `vitrix-vaelor` | Prince Vaelor, rare | 4 + 1 | Power 4. Warp. On Trick: Ready this monster and give it Surge 1. | With Tricks he moves again and again |
| `vitrix-leviathan` | Leviathan-Class Worldship, rare | 6 + 1 | Power 6. On Move: When it moves onto a moon, bring your strongest unpinned monster from your dock if there's room. | Brings the strongest from the dock along, tired or not |
| `vitrix-ancestral` | Crown of Ancestral Echoes, rare | 3 + 1 | Gear. Equip 2. On Reaction: Draw 1 card and give the wearer Surge 2. | Pays for every answer in a showdown |
| `vitrix-caelion` | Caelion, super rare | 5 + 2 | Power 5. Action, 2 energy, Exhaust: Your next Trick this turn happens twice. | One Trick twice, for 2 energy and his own move |
| `vitrix-nymara` | Nymara, super rare | 6 + 2 | Power 6. Resonance 3. On Attack: Send the weakest enemy there to its dock if it has 4 Power or less. | Sends the weakest home and is 9 Power with a second front |
| `vitrix-moonworm` | Moon-Worm, super rare | 8 + 2 | Power 7. On Showdown: Move this monster to that moon if there's room. | Fights on both moons without using up its move, and leaves one empty for the other |

### Mosshara

| Id | Card | Costs | Text | What for |
|---|---|---|---|---|
| `mosshara-pathfinder` | Kharuun Pathfinder, common | 2 + 1 | Power 2. On Capture: Flip 1 extra energy card if you have a monster on the other moon. | Energy for those who spread out |
| `mosshara-beastkeeper` | Nomadic Beastkeeper, common | 3 + 1 | Power 3. End of Turn: On a moon, give your weakest other monster there Armor 1. | Protects whoever is weakest beside her, turn after turn |
| `mosshara-glasshorn` | Glasshorn Grazer, common | 2 + 1 | Power 2. Grow 2, Legacy 2. | Grows, and leaves some of it to the next |
| `mosshara-reef` | Reef Guardian, common | 4 + 1 | Power 4. Formation 2, Legacy 2. | A wall that stands better in company and leaves something behind |
| `mosshara-transport` | Frontier Transport, common | 3 + 1 | Power 3. Resonance 1. On Capture: Give your weakest monster on the other moon Boost 1. | Takes one moon and strengthens the other |
| `mosshara-carapace` | Mineral Carapace, common | 1 + 1 | Gear. Equip 1. While Worn: Gives +1 Power and Legacy 2. | Makes any loss smaller |
| `mosshara-sunwarden` | Imperial Sunwarden, uncommon | 4 + 1 | Power 4. Shield, Legacy 2. | Two lives: the Shield first, then the Legacy |
| `mosshara-shepherd` | Crystalback Shepherd, uncommon | 3 + 1 | Power 3. Action, 1 energy, Exhaust: Give 1 of your other monsters Boost 1 and Armor 1. | Stays back and makes others grow |
| `mosshara-harvest` | Planetary Harvest, uncommon | 2 + 1 | Trick. Draw 1 card. Flip 1 extra energy card per moon you occupy. Gain its energy now. | Late energy early, for those already on the moons |
| `mosshara-mantle` | Mantle of Shifting Gravity, uncommon | 2 + 1 | Gear. Resonance 2. Equip 1. On Capture: Give the wearer Armor 2. | Armor for taking ground, Power for keeping both |
| `mosshara-maeryn` | Maeryn, rare | 4 + 1 | Power 4. Legacy 3. On Move: When it moves onto a moon, give your weakest other monster there Boost 1. | Strengthens whoever waits where she goes |
| `mosshara-monastery` | Vorkath Siege Monastery, rare | 6 + 1 | Power 6. Grow 3. On Play: Give this monster Armor 1 for each of your Gears. | Finally a reason to stand Gears in the dock |
| `mosshara-mountain` | Heart of the First Mountain, rare | 3 + 1 | Gear, stays in the dock. Start of Turn: On each moon, give your weakest monster Boost 1. | Slow and certain, for whoever holds on |
| `mosshara-rhakar` | Rhakar, super rare | 6 + 2 | Power 6. Formation 2. On Play: Put a Glasshorn Grazer in your dock if there's room. | Two bodies in one card, and both like company |
| `mosshara-horizon` | Kharuun's Living Horizon, super rare | 7 + 2 | Power 7. Legacy 4. Start of Turn: On a moon, give each of your monsters there Boost 1 and Armor 1. | Wins if nobody answers for two turns. Leaves 4 Power if somebody does |

### Nocthra

| Id | Card | Costs | Text | What for |
|---|---|---|---|---|
| `nocthra-hive` | Hive of Singing Stones, common | 2 + 1 | Power 2. Stealth, Legacy 1. | Hides in the dock and leaves a little behind |
| `nocthra-initiate` | Foundry Initiate, common | 3 + 1 | Power 3. On Loss: Give this monster Armor 2. | Gets tougher the worse it goes |
| `nocthra-acolyte` | Memory Acolyte, common | 2 + 1 | Power 2. On Death: Give the strongest enemy on its moon Weaken 1. | Its death costs the enemy something for good |
| `nocthra-drone` | Architect Drone, common | 3 + 1 | Power 3. Shell 1, Legacy 2. | Good to defend with, and not lost when it falls |
| `nocthra-orbital` | Orbital Courier, common | 4 + 1 | Power 4. On Capture: Draw 1 card if you've lost a monster you can bring back. | Draws once something has been lost |
| `nocthra-fallen` | Echo of the Fallen, common | 1 + 1 | Showdown Trick. Give 1 of your monsters Surge 1 for each Power printed on your last lost monster, up to 5. | The larger the loss, the larger the answer |
| `nocthra-bloodline` | Keeper of the Ninth Bloodline, uncommon | 3 + 1 | Power 3. On Loss: Give your weakest monster on a moon Boost 1. | Turns losses into Boosts for the weakest on a moon |
| `nocthra-sentinel` | Vault Sentinel, uncommon | 4 + 1 | Power 4. Shell 2. On Death: Pin the strongest enemy on its moon. | Holds its moon even after it's gone |
| `nocthra-carrier` | Forge-Class Troop Carrier, uncommon | 5 + 1 | Power 5. On Play: Return your last lost monster to your hand if it costs 3 energy or less. | Brings back something small and fights itself |
| `nocthra-treaty` | The Broken Treaty, uncommon | 2 + 1 | Showdown Trick. Give 1 enemy on a moon Weaken 2. If it's alone there on its side, Pin it. | Strong against a lone defender |
| `nocthra-elyssara` | Elyssara, rare | 4 + 1 | Power 4. Legacy 3. Action, 2 energy, Exhaust: Return your last lost monster to your hand. | Brings the last loss back, and is a gift herself |
| `nocthra-pilgrim` | The Hollow Pilgrim, rare | 5 + 1 | Power 5. Stealth. On Attack: Give the strongest enemy there Weaken 2 if you have a monster to bring back. | Weakens the strongest once something has been lost, and can't be aimed at in the dock |
| `nocthra-awakening` | Awakening of the Vault, rare | 4 + 2 | Trick. Give all enemies on moons Weaken 1. Give them Weaken 2 instead if you have a monster to bring back. | Better the turn after a lost clash |
| `nocthra-veyra` | Veyra, super rare | 5 + 2 | Power 5. Legacy 2. On Loss: Give the strongest enemy Weaken 1. Give this monster Boost 1. | Every one that falls makes her stronger and them weaker |
| `nocthra-architect` | The Eighth Architect, super rare | 7 + 2 | Power 7. On Play: On each moon, give the strongest enemy Weaken 2 and Pin it. | Weakens and stops the strongest on both moons |

### Café

| Id | Card | Costs | Text | What for |
|---|---|---|---|---|
| `cafe-caravan` | The Interstellar Caravan, rare | 4 | Power 4. Action, Exhaust: Gain 2 energy if this monster is on a moon. | Pays for itself on a moon in two turns, but doesn't move then |
| `cafe-cartographer` | The Last Cartographer, rare | 5 | Power 5. On Play: Look at your top 4 cards. Keep 1, the others go to the bottom. | Finds the card a plan is missing, in any deck |
| `cafe-aeternum` | Aeternum, super rare | 8 | Power 8. On Attack: Each side sends all but its strongest monster here back to its dock. | Reduces every fight to one against one |

## Names

Where the brief gives a person a title, the card has the short name and the title is under it when you look at it closely (`flavor`): Aurelia, Empress of Two Suns. So the name stays readable on a phone.

## Changes after testing

- **None of the values were changed** by the balance runs: super rares lose as much to two Kettle Hounds as the older ones do, and all others are spread like older cards. See [QA.md](QA.md).
- **Tactical Withdrawal** measured lowest (-8.8). It was left as it is: it saves a monster from a clash that is already lost, draws a card for 1 energy, and bots play it at random moments. Watch it once people play.
