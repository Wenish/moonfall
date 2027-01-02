# Less Power cost in every color, Actions worth using, and four champions

Status: active
Created: 2027-01-02 · Updated: 2027-01-02
Next step: WP-7, merge and push

## Goal

Every color should feel equally fair: about 60% of its cards cost Power besides energy, instead of 84 to 89%. Actions should be worth
using, Mosshara and Vitrix stronger, the neutral cards more even. The four strongest decks after that become champions to choose at the table.

## Done when

- [x] The targets in WP-5 are met, or it's said which aren't: all but how often Actions are used
- [x] Four champions can be chosen, and never come by themselves
- [ ] `verify` is green, merged into `main`, pushed, CI green, the worktree gone

## Constraints

- Branch `deck-lab` in `.claude/worktrees/deck-lab`, one commit per package. The user asked for the merge into `main` and the push at the end.
- Push only with everything green and nothing clearly worse: it publishes the game and restarts the server. Otherwise ask first.
- At most one round of corrections (a second one was the user's choice), so four deck runs: `npx tsx scripts/decks/run.ts --blocks 9 --rounds 4 --chunks 4`.
- Dr. Mofu keeps his numbers (7 energy, 4 Power cost), unless he gets more than 3 points stronger. He did: 5 Power cost.

## Work packages

### WP-1 Decks without a planet can't be played [x]
### WP-2 Before: actions, decks, random decks, The Long Night, Dr. Mofu [x]
### WP-3 Power costs: 60% in each color. Commons 40%, uncommons 60%, rares and super rares as they are [x]
### WP-4 Cheaper Actions, then the neutral cards [x]
### WP-5 After: the same runs [x]
Targets: Actions can be used in 65% of turns and are in 30% (25% in each color). Mosshara and Vitrix alone win 42% with their best deck.
No pair wins more than 65%. Random decks 47 to 53% for each planet. The Long Night within 3 points. Lotus, Cartographer, Scout and Chubei in 6 of 10 best decks at most.
### WP-6 Four champions in `regulars.ts`, only by choice [x]
### WP-7 Merge, push, CI, clean up [ ]

## Decisions

- 2027-01-02: 60% was the user's choice, for all four colors
- 2027-01-02: champions don't count for "House Champion", or the title would get easier
- 2027-01-02: cheaper Actions hardly change what bots do (fits 27 to 30% of turns, used 19%): they never weigh the price and spend everything on cards first. So the 65% and 30% of WP-5 can't be met by prices. Letting a monster pay Exhaust on the turn it arrives would help most, but that changes a rule: ask the user
- 2027-01-02: first run after the changes: neutral cards, Vitrix (44%) fine, Mosshara 37%, Nocthra too strong (68.8% with Vitrix). The round of corrections: 8 strong small Nocthra cards cost Power again and 8 weak ones don't, Grandmother Oak 5 energy, Watering Elephant Boost 2, Dr. Mofu 5 Power cost (he had gained 4 points on Kettle Hound). The boss goals of The Long Night come last
- 2027-01-02: Void Scout draws a card on capture instead of looking at two, because a turn is over by then and nobody can pick
- 2027-01-02: after the first correction Vitrix + Nocthra won 71.4%, mostly because Ninja Kitten no longer cost Power. The user chose a second correction: three cards cost Power again, three others don't. Now 64.1% at most, Mosshara and Vitrix alone 42 and 43%. All numbers are in `Documentation/DeckLab.md`
- 2027-01-02: enemies take fewer points in The Long Night for two (`MORE_FOR_TWO`), or it would have fallen from 40 to 33%. Now 37%
