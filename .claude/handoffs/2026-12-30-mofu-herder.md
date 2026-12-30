# Chubei, the Mofu Herder

Status: done
Created: 2026-12-30 · Updated: 2026-12-30
Next step: none

## Goal

A neutral super rare the Mofus gather around: an old rat with a shepherd's crook. It has to be playable and fun.

## Done when

- [x] `cafe-herder` calls 2 Mofus of its player's colors and whistles them ready, with tests
- [x] It has a model, a painted card and a world of its own
- [x] Two copies win about as often as two Mofus do (55 to 62%, bot against bot)
- [x] The `verify` skill is green, and it was seen in a real match

## Constraints

- Its id is saved with players: never rename it
- An own character, not a copy of Splinter (`CLAUDE.md`, Art)
- Everything goes to `main` in one commit: a card without its art fails `test/art.test.ts` and would be live

## Context pointers

- `src/shared/cards.ts`: the Mofus, at the end of the 7th century, and `explain()`
- `src/shared/rules.ts`: `MONSTER_EFFECTS`, `ACTIONS`, `ACTION_NEEDS`, `sprout()`
- `src/client/foilSeventh.ts`: `FLUFFY`, the worlds of the Mofus

## Work packages

### WP-1 Rules, texts and tests [x]
Agent: inline
Result: `flock()` in `rules.ts`, `isMofu()` in `cards.ts`, a test in `stealth.test.ts`

### WP-2 Model, card and world [x]
Agent: inline
Result: `scripts/creatures/roster/cafe-herder.py`, framed by `FRAMES` in `scripts/art/paint.py`, world in `foilSeventh.ts`

### WP-3 Balance [x]
Agent: inline
Result: 5 energy, 2 Power: 57.3% (two Kettle Hounds 53.9%). The Long Night, level 0, 1000 runs each: 21.0% won with the card, 21.3% without. For two not measured

### WP-4 GAME.md, checks, commit [x]
Agent: inline
Result: `states.mjs <folder> herder` plays him in a real match

## Decisions

- 2026-12-30 (user): calls the flock and whistles, instead of leading it onto a moon or training it
- 2026-12-30: which Mofus come is read from `side.energies`, because the server fills up `side.planets` of decks with one color
- 2026-12-30: always 2 Mofus, also with 3 or 4 planets in The Long Night

## Ruled out

- A Mofu on his shoulder: too small to look good, and the user wanted it better or gone
- A crook that leans behind his head, to keep it clear of the cost badge: the user liked the upright one better, so the card's framing makes room instead

## Open questions
