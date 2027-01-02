# Effects fly from who does them to whom they hit, and aiming tells the enemy nothing

Status: done
Created: 2027-01-02 · Updated: 2027-01-02
Next step: none

## Goal

The player's words: no visual help may tell the enemy more than they'd know anyway, lines are a tangle, and every kind of effect should
always look the same: it visibly goes from its cause (also a monster that's dying) to whoever it's about, who then reacts.

## Done when

- [x] Nothing about aiming or reading a card reaches the server: the message `aim` is gone
- [x] Each kind of effect has one look: what flies, its color, its impact, how the monster reacts
- [x] Numbers, damage and falling wait for the impact, effects that cause others come one after the other
- [x] No lines between cards and monsters. Before playing: only rings and signs, for yourself
- [x] Looked at in pictures, `verify` green

## Constraints

- Rules and balance don't change, nothing extra in trials (`match.trial`). No new texts in a match.
- Supersedes the lines and live aiming of `2027-01-02-effect-reach`.

## Work packages

### WP-1 Rules: finer kinds in `touched`, `gains` for cards and energy, damage marked as an effect's [x]
### WP-2 Server and client: aiming stays private [x]
### WP-3 Client: `effectPlan.ts` (when, pure), `effects.ts` (looks), scene and index [x]
### WP-4 Pictures, docs, checks [x]

## Result

Typecheck, all tests and smoke pass. Looked at: all 16 kinds, and a real match from both sides and as a spectator. Not looked at: The Long
Night for two, a real touch screen, reduced motion.
