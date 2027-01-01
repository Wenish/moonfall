# Neon Outlaws: cards, colors and keywords

The 8th century, 63 cards. This file is the design: what each card does and why. `src/shared/cards.ts` has the numbers that count. When a
balance run changes a number, change it here too and say why under "Changes after testing" at the end.

## Rules every card keeps

- 15 cards per color: 6 commons, 4 uncommons, 3 rares, 2 super rares. 3 for the café: 2 rares, 1 super rare.
- A monster costs as much energy as its Power. The only exception is Wanted Drifter.
- Colored cards cost Power of their color. Café cards cost only energy.
- Every monster does something. None is only numbers.
- No card needs another one of this set to be worth playing. What rewards Bounty or Quickdraw also does something without it.
- No new violet card asks for one of your own monsters: there are 5 already.

## The four colors, read from the 7 sets before

| Color | Does | Doesn't | In this set |
|---|---|---|---|
| Cindra, red | Damage, Surge, Ambush, rewards for kills, burns leftover energy | Protect, plan ahead | Shoots first: Quickdraw |
| Vitrix, blue | Decides who is where. Shields, Daze, Ready, better cards, answers in showdowns | Win by size | Reinforcements in showdowns, and small safe Gambles |
| Mosshara, green | Boosts, more monsters, energy, Armor | Remove enemies cheaply | Hunts: Bounty turns kills into cards, and growth |
| Nocthra, violet | Weaken, Pin, use of what died, cards at a price | Hit fast | Puts prices on heads, and Gambles for more |

## Keywords

### Quickdraw X

*Right before a clash it's in, it deals X damage to the strongest enemy there.*

- Happens after both players passed, as the first part of the clash. Nobody can answer it any more: the number is on the table for all to see, so the time to answer is the showdown before.
- Both sides draw at the same moment: everyone picks a target first, then all damage is dealt. Two that draw pick the same target, even if one was enough.
- Who is destroyed by it deals no damage in the clash. If that leaves only one side, the clash is over.
- It's damage: Shield and Armor stop it.
- Dazed monsters don't draw.
- A kill by Quickdraw counts for On Kill, as part of the clash.
- Quickdraws add up: its own, those of its Gear, and those from Tricks for this turn.
- Only clashes. On Attack damage, Duel or damage by Actions doesn't set it off.

### Bounty X

*A mark on a monster. When it's destroyed, the other player draws X cards.*

- Stays until the monster is gone. Bounties add up, to 9 at most.
- Whoever destroys it, and however, the player who isn't its owner draws. Destroying your own marked monster pays the enemy.
- Being saved by Safety Net, sent to the dock or returned to the hand by a Trick isn't being destroyed. The mark stays on the table with it and is gone from a hand.
- If the monster changes owner, the mark is gone.
- In order: the monster's On Death, then its Gear comes off, then the Bounty is paid, then On Bounty, then On Loss of its owner's others.
- An empty deck pays nothing, but On Bounty still happens.

### Gamble

*Your top 3 cards are laid out face down, and you turn 1 over for both players to see. The card says what wins. Then they all go to the bottom of your deck.*

- Every Gamble asks its player something, also those that start by themselves. Each card has its own game, in `src/shared/gambles.ts`:

| Card | Looks for | Its player decides | Wins |
|---|---|---|---|
| Saloon Bartender | a Monster | which 1 of 3 | 1 card |
| Backstreet Gambler | a Monster with much Power | which 1 of 3 | Weaken by half its Power, rounded up, up to 3 |
| Silas Crow | a Trick | which, up to 2 of 3 | Weaken 2 |
| Cole Maverick | a Monster | which, then take it or go for double | 1 card and Shield, doubled 2 cards and Shield |
| Lucky Star | energy | 3 or less, or 4 or more, then which | 2 energy |
| Dead Man's Hand | the same energy twice | which of 5 open cards to swap, once | Weaken 2 for each card that matches another |
| Lady Velvet | Monster, Trick or Gear | which of the three, then which card | the card, and Weaken 2 if it's no Monster. Wrong: Weaken 1 |

- What's printed on a card counts, without discounts.
- Once it's over, both players see all cards. What's still face down nobody knows: the room only sends its back.
- The row is shuffled with the match's secret `seed`, because players have seen in which order cards went to the bottom.
- With fewer cards in the deck fewer are laid out. With an empty deck you lose, and aren't asked.
- What it wins happens once the effect that set it off is done: Silas weakens after an ordinary Trick. Several wait in a queue.
- 8 seconds for each decision, only between two people. Too late: a card is turned over for them, Cole takes what he has, the poker hand stays.
- Bots judge a Gamble by the odds of what's left in their deck. They never look at a card that's face down.

### New trigger: On Bounty

*Each time you collect a Bounty, on either player's turn.* Once for each monster, whatever its X.

## Cards

Price is energy + Power. "SD" is a Showdown Trick or Action. Prices of Actions are in brackets.

### Cindra

| Id | Card | Rarity | Price, Power | Text | Why |
|---|---|---|---|---|---|
| `cindra-gunner` | Frontier Gunner | C | 3+1, 3 | Quickdraw 1 | Teaches the keyword |
| `cindra-raider` | Dustborn Raider | C | 4+1, 4 | On Attack: Deal 1 damage to all enemies there | A shotgun: good against many small ones |
| `cindra-mustang` | Chrome Mustang | C | 2+1, 2 | Action [2, exhaust]: Ready 1 of your other monsters | A ride for someone who just arrived. It can't ride itself |
| `cindra-reload` | Quick Reload | C Trick SD | 1+1 | Give 1 of your monsters Quickdraw 2 until the end of this turn | Cheap, small, and the enemy can still answer |
| `cindra-draw` | Draw! | C Trick SD | 2+1 | Deal 3 damage to the strongest enemy in this showdown. If it has more Power than your strongest there, deal 3 to yours too | A duel you win if you're bigger |
| `cindra-pistol` | Standard Plasma Pistol | C Gear | 1+1, +1, equip 1 | Gives +1 Power and Quickdraw 1 | The keyword for any monster |
| `cindra-ruby` | Ruby Riot | U | 4+1, 4 | On a Moon: Has +1 Power for each of your Gears, up to 3 | A home for Gear from every set |
| `cindra-amber` | Amber Fang | U | 3+1, 3 | On Attack: Give this monster Surge 1 for each enemy there | Best when outnumbered |
| `cindra-ricochet` | Ricochet | U Trick SD | 4+2 | Deal 3 damage to 1 enemy, then 2 to the strongest other one, then 1 to the next strongest | Damage that wants a full table |
| `cindra-sixshooter` | Six-Shooter Mk. IV | U Gear | 3+1, +1, equip 2 | Action [2, SD, 3 times]: Deal 1 damage to the strongest enemy there. Works 3 times each turn | Turns leftover energy into shots |
| `cindra-cherry` | Cherry Dynamite | R | 5+2, 5 | Action [2, exhaust]: Deal 3 damage to 1 enemy on a moon and 1 to all other enemies there | Fights from the dock, but then she stays there |
| `cindra-dante` | Dante Wildfire | R | 6+2, 6 | Warp. On Kill: Ready this monster | Rides from one moon to the other. His wounds stay |
| `cindra-peacemaker` | The Peacemaker | R Gear | 3+2, +2, equip 2 | Quickdraw 2. On Kill: Draw 1 card | The best gun in the set |
| `cindra-scarlett` | Scarlett Vayne | S | 6+2, 6 | Quickdraw 3. On Kill: Deal 3 damage to the strongest enemy on the other moon | One won fight decides two moons. Shields, Armor and Daze stop her |
| `cindra-jax` | Jax Hellborn | S | 8+3, 8 | On Attack: Use up to 4 of the energy you have left. Deal that much damage to all enemies there | Worth waiting for a turn with 12 energy |

### Vitrix

| Id | Card | Rarity | Price, Power | Text | Why |
|---|---|---|---|---|---|
| `vitrix-bartender` | Saloon Bartender | C | 2+1, 2 | Action [1]: Gamble for a Monster. If you win, draw 1 card | Teaches Gamble |
| `vitrix-deputy` | Colony Deputy | C | 2+1, 2 | On Capture: Pin the strongest enemy in their dock | Small, and buys time |
| `vitrix-courier` | Neon Courier | C | 3+1, 3 | On Capture: Until your next turn, your next Showdown Trick costs 2 energy less, but at least 1 | Delivers an answer for the enemy's turn |
| `vitrix-warning` | Warning Shot | C Trick SD | 2+1 | Send 1 enemy with 4 Power or less from its moon to its dock. Draw 1 card | Weaker than Cold Gust against big ones, but it replaces itself |
| `vitrix-escape` | Emergency Escape | C Trick SD | 1+1 | Send your monsters on 1 moon to your dock and Ready them | Leaves a lost fight |
| `vitrix-cartridges` | Energy Cartridges | C Gear | 2+1, +1, equip 1 | On Reaction: Give this monster Surge 2 | For decks full of Showdown Tricks |
| `vitrix-leon` | Leon Sterling | U | 4+1, 4 | Action [2, SD]: Move this monster from your dock into this showdown | Backup, also when you defend. The open energy gives him away |
| `vitrix-marcus` | Marcus Hale | U | 5+1, 5 | On a Moon: The enemy's Tricks and Actions can only pick this monster there | A riot shield. Effects that pick for themselves still get past |
| `vitrix-duststorm` | Duststorm Ambush | U Trick SD | 2+1 | Swap 1 of your monsters in this showdown with the strongest one in your dock | Whoever steps out of the storm is bigger |
| `vitrix-lasso` | Plasma Lasso | U Gear | 3+1, +1, equip 2 | Action [1+1, SD]: Pull 1 enemy from its dock into this showdown | Catches those who hide. Its Power joins the enemy's side |
| `vitrix-cole` | Cole Maverick | R | 5+2, 5 | Warp. On Move: Gamble for a Monster. If you win, draw 1 card and give this monster Shield. Double or nothing: turn over another, and draw 2 cards if it's a Monster too | Wants to move all the time |
| `vitrix-victoria` | Victoria Steele | R | 6+2, 6 | On Reaction: Send the weakest enemy in that showdown to its dock | Every answer clears the street |
| `vitrix-spurs` | Phantom Spurs | R Gear | 2+2, +1, equip 1 | Drift and Warp. On Move: Give this monster Armor 1 | For everything with On Move |
| `vitrix-nyxara` | Nyxara | S | 6+1, 6 | Warp. Action [1, SD]: Move 1 of your other monsters from your dock to this monster's moon | Opens a rift for the others. 4 places on a moon are the limit |
| `vitrix-seraphine` | Seraphine Six | S | 8+2, 8 | End of Turn: Use up to 6 of the energy you have left. For every 2, Pin the strongest enemy that isn't pinned yet | Costs the energy you'd answer with. Those on moons still fight |

### Mosshara

| Id | Card | Rarity | Price, Power | Text | Why |
|---|---|---|---|---|---|
| `mosshara-prospector` | Asteroid Prospector | C | 3+1, 3 | On Capture: Flip 1 extra energy card | Digs for energy |
| `mosshara-huntress` | Desert Huntress | C | 3+1, 3 | On Play: Put Bounty 1 on the strongest enemy | Teaches Bounty |
| `mosshara-raptor` | Frontier Raptor | C | 4+1, 4 | On Attack: Give this monster Boost 1 | Grows by hunting, not by waiting |
| `mosshara-covering` | Covering Fire | C Trick SD | 2+1 | Give your monsters on 1 moon Armor 1 and deal 1 damage to all enemies there | A little of both |
| `mosshara-sunset` | Into the Sunset | C Trick SD | 2+1 | Send 1 of your monsters from its moon to your dock and give it Boost 2 | Leaves, and comes back stronger |
| `mosshara-holster` | Reinforced Holster | C Gear | 1+1, +1, equip 1 | On Attack: Give this monster Armor 2 | Makes attacking safer |
| `mosshara-ivy` | Ivy Thorn | U | 4+1, 4 | Action [1+1]: Give 1 of your other monsters that costs 3 energy or less Boost 2 | For Thornlings, Mofus and all small ones |
| `mosshara-kai` | Kai Redwood | U | 4+1, 4 | Grow 2. On Bounty: Give this monster Boost 2 | Fine alone, big with a hunt |
| `mosshara-stampede` | Neon Stampede | U Trick SD | 4+2 | Give your monsters on 1 moon Surge 1 for each of them | 1, 4, 9 or 16 Power: needs a herd |
| `mosshara-duster` | Outlaw's Duster | U Gear | 3+1, +1, equip 2 | Start of Turn: Give this monster Armor 3 if it has none | Comes back, but doesn't pile up |
| `mosshara-jade` | Jade Wilder | R | 5+2, 5 | On Kill: Put a new copy of the last monster the enemy lost in your dock, if it costs 5 energy or less | Tames what she catches |
| `mosshara-knox` | Hunter Knox | R | 6+2, 6 | On Play: Put Bounty 1 on all enemies | Every fight after this pays |
| `mosshara-noon` | High Noon | R Trick SD | 4+2 | Give 1 of your monsters Boosts until it has as much Power as the strongest enemy, and Surge 1 | The small one stands up to the big one |
| `mosshara-cross` | Alexander Cross | S | 7+2, 7 | On Bounty: Give all your monsters Boost 1. Action [1]: Put Bounty 1 on 1 enemy on a moon | Brings his own hunt |
| `mosshara-atlas` | Atlas Kane | S | 9+2, 9 | On Capture: Give all your monsters there Boost 2 and Armor 2 | What he builds stays. 11 to pay, and he has to arrive first |

### Nocthra

| Id | Card | Rarity | Price, Power | Text | Why |
|---|---|---|---|---|---|
| `nocthra-enforcer` | Railway Enforcer | C | 4+1, 4 | On Loss: Give this monster Armor 2 | Harder to move with every loss |
| `nocthra-gambler` | Backstreet Gambler | C | 2+1, 2 | On Play: Gamble for a Monster. If you win, give the strongest enemy Weaken by half its Power, rounded up, up to 3 | A small bet with a small body |
| `nocthra-drifter` | Wanted Drifter | C | 3+1, 4 | On Play: Put Bounty 1 on this monster | More Power than he costs, and there's a price on his head |
| `nocthra-collected` | Bounty Collected | C Trick SD | 2+1 | Give 1 enemy Weaken 2. If that destroys it, draw 2 cards | Finishes the job |
| `nocthra-brawl` | Saloon Brawl | C Trick SD | 3+1 | Give the strongest enemy in this showdown Weaken 1 for each other monster there, up to 4 | The more, the merrier |
| `nocthra-bandana` | Outlaw's Bandana | C Gear | 1+1, +1, equip 1 | On Attack: Give the strongest enemy there Weaken 1 | A scary face |
| `nocthra-sierra` | Sierra Frost | U | 4+1, 4 | Action [2, exhaust]: Give 1 enemy on a moon Weaken 1, or Weaken 3 if it has a Bounty | Shoots from afar, and prefers a price |
| `nocthra-silas` | Silas Crow | U | 3+1, 3 | On Trick: Gamble for a Trick, with 2 tries. If you win, give the weakest enemy Weaken 2 | Throws a card with every Trick |
| `nocthra-wanted` | Wanted Dead or Alive | U Trick SD | 1+1 | Put Bounty 2 on 1 enemy and give it Weaken 1 | Two cards, if you get it |
| `nocthra-luckystar` | Lucky Star | U Gear, dock | 2+1 | Start of Turn: Call 3 energy or less, or 4 or more, and Gamble for it. If you win, gain 2 energy | Luck that pays now and then |
| `nocthra-vincent` | Vincent Noir | R | 5+2, 5 | On Bounty: Give the strongest enemy Weaken 2 and put Bounty 1 on it. Action [1+1]: Put Bounty 1 on 1 enemy | One debt leads to the next. Ends when an enemy survives |
| `nocthra-raven` | Raven Lux | R | 5+2, 5 | Stealth. On Attack: Destroy the weakest enemy there if it has 4 Power or less | Finds the weak spot |
| `nocthra-deadman` | Dead Man's Hand | R Trick | 3+2 | Gamble with your top 5 cards, face up. Swap any of them once. For each that costs as much energy as another, give the strongest enemy Weaken 2 | Five cards on the table. Decks with few different costs win more |
| `nocthra-velvet` | Lady Velvet | S | 6+2, 6 | Action [1, twice]: Call Monster, Trick or Gear, and Gamble for it. If you win, put it in your hand, and give the strongest enemy Weaken 2 if it's no Monster. If not, give it Weaken 1. Works twice each turn | The house always wins something |
| `nocthra-lucian` | Lucian Graves | S | 6+2, 6 | On Death: Put this monster back in your dock with 2 Power less, as long as it has any left | 6, 4, 2, gone. Weaken shortens it, Boosts lengthen it |

### Café

| Id | Card | Rarity | Price, Power | Text | Why |
|---|---|---|---|---|---|
| `cafe-whiskey` | Whiskey | R | 4, 4 | Action [1]: Heal 1 of your other monsters and give it Surge 1 and Armor 1 | Helps everyone a little |
| `cafe-express` | Black Market Express | R | 6, 6 | On Move: Look at your top 2 cards. Keep 1, the other goes to the bottom | Has to leave the moon again to deliver twice |
| `cafe-stranger` | The Stranger | S | 9, 9 | On Attack: Daze all others there but the strongest enemy | A duel: his 9 Power against their best, and your own help is dazed too |

## Decided while building

- **Return Ticket** isn't being destroyed as far as a Bounty goes: On Death still happens, but nothing is paid. Lucian Graves with a ticket goes to the hand, and not to the dock too. Comet Phoenix and Lucian Graves come back by themselves, so their Bounty is paid.
- **Lucian Graves** has to fit: with a full dock he's gone. As long as he comes back he isn't the last monster its owner lost, so Jade Wilder can't tame him.
- **4 Power or less** (Warning Shot, Raven Lux) counts what's left after damage, like older cards do.
- **Ruby Riot** counts Gear in the dock and Gear that's worn.
- **Seraphine Six** only uses energy for enemies there are to pin.
- **Moved by a card:** Leon Sterling, Nyxara and Duststorm Ambush can't take a pinned monster to a moon. Plasma Lasso can pull a pinned one, but none in Stealth. None of it is moving or attacking: no On Move, no On Attack.
- **Marcus Hale** is asked again when a Trick or an Action leaves the chain: if he joined in the meantime, what was aimed at others there loses its effect.
- **A side that's gone from a showdown:** it goes on while something is on the chain, so backup that arrives in time keeps it going. With an empty chain and nobody on one side it ends without a clash.
- **Black Market Express** in a showdown: nobody can pass for its owner before they picked a card.

## Checked for trouble

| Danger | Why it can't happen |
|---|---|
| Endless Ready | Chrome Mustang exhausts itself. Dante needs a kill each time, and his wounds stay until the turn ends |
| Endless cards | Every Gamble that draws costs energy or a move. Cole moves once or twice a turn |
| Waiting for a Gamble | 8 seconds for each decision between two people, and the turn's clock stands still that long |
| Endless deaths | Lucian loses 2 Power each time. Vincent's chain needs a dead enemy for each step |
| Bounty on your own monsters | The enemy draws, so destroying Wanted Drifter yourself only helps them |
| Whole table pulled into one fight | A moon has 4 places on each side. Nyxara, Leon and the Lasso all check that |
| Lock by Pin | Seraphine uses the energy up, and pinned monsters on moons still hold and fight |
| Neutral cards in every deck | They cost only energy, so they're a turn later than colored cards of their size and never remove a card from the table by themselves |

## Changes after testing

The numbers below are how much less often a deck of bots wins with two copies than with two Kettle Hounds instead. Large rares of the older
centuries are between -1 and -13. The runs and their limits are in `QA.md`.

| Card | Change | Before | After |
|---|---|---|---|
| Scarlett Vayne | Quickdraw 2 to 3 | -12.1 | -3.2 |
| Nyxara | Power cost 2 to 1, Action 2 to 1 energy | -13.3 | -6.0 |
| Seraphine Six | Power cost 3 to 2 | -15.7 | -10.6 |
| Atlas Kane | Power cost 3 to 2 | -16.1 | -9.7 |

**When each Gamble got its own game**, the seven cards were measured again: how often a deck of bots wins with two copies, old rules against new, about 2,700 games
each. The error of a difference is about 1.4 points, so none of them got clearly stronger or weaker.

| Card | Old | New |
|---|---|---|
| Saloon Bartender | 44.0 | 42.0 |
| Backstreet Gambler | 48.0 | 49.8 |
| Silas Crow | 46.2 | 46.1 |
| Cole Maverick | 44.6 | 45.6 |
| Lucky Star | 45.0 | 45.4 |
| Dead Man's Hand | 49.2 | 48.7 |
| Lady Velvet | 46.2 | 47.6 |

Cole's first win has the Shield too: with it only for doubling, going on was always right, and there was nothing to decide.
