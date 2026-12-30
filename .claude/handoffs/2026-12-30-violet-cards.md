# Violet cards worth playing, and 1 energy for 1 Power on every monster

Status: done
Created: 2026-12-30 · Updated: 2026-12-30
Next step: none. Real players should try the cards bots play badly: sacrifices and Actions

## Goal

Violet cards should be clear advantages, not bargains that hurt: players should want many of them in their deck.
Monsters of all colors cost as much energy as they have Power. The approved plan with every number (in German) is in
`C:\Users\Jonas\.claude\plans\kannst-du-einmal-die-bubbly-fountain.md` on the user's machine.

## Done when

- [x] Only Dark Roast, Eclipse Pact, Final Bow, Count Vole and Eclipse Censer sacrifice, and each pays well. No violet card weakens its own
- [x] A test holds every monster to energy = Power, with the exceptions listed in it
- [x] Bot against bot: violet 50 to 54%, the others 47 to 52%, about 9 rounds. The Long Night within 5 points of 16%
- [x] The `verify` skill is green

## Constraints

- Colored cards from the 3rd century on cost at least 1 Power, the Mofus exactly 2 energy, 4th and 6th century monsters and Gear have an Action (tests).
- Balance with Power cost, then effect, then a surcharge of 1 energy. No new drawbacks.
- Red, blue, green and café: only the energy cost of monsters changes.

## Work packages

### WP-1 Violet cards [x]
Agent: inline
Files: `src/shared/cards.ts`, `src/shared/rules.ts`, `src/client/spellLooks.ts`, `test/`
Result: as planned, with other numbers after WP-3. `cards.ts` has the final ones.

### WP-2 Costs of all other monsters [x]
Agent: inline
Depends on: WP-1
Files: `src/shared/cards.ts`, `tactics.ts`, `lesson.ts`, `collection.ts` (`CURVE`), `test/`
Result: done. `CURVE` stayed, bots' decks are fine. One puzzle and the lesson's draws changed with the costs.

### WP-3 Balance [x]
Agent: inline
Do: `scripts/balance.ts` (`300 cards`, `20`, `2400 night 0`) and `scripts/regulars.ts`, against the numbers from before
Result: Cindra 48.9, Vitrix 47.4, Mosshara 51.2, Nocthra 52.5, 8.2 rounds. The Long Night on level 0: 22% alone (was 19%), 45% for two (was 42%), after raising `GOALS` and adding `MORE_FOR_TWO`. Eight red and blue monsters cost 1 Power less than before. Regulars: some decks and mistakes changed, Pip and Odette stay the easy ones.

### WP-4 Look at it, GAME.md and NOTES.md [x]
Agent: inline
Result:

## Decisions

- 2026-12-30: The user chose all colors at 1:1, and few but strong sacrifices.
- 2026-12-30: Costs go down and Power stays, because puzzles, tests and what's on the table keep their numbers.

## Ruled out

## Open questions
