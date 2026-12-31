# Neon Outlaws, the 8th century

Status: active
Created: 2026-12-31 · Updated: 2026-12-31
Next step: WP-5 (characters by color, four workers), while the main session makes the café's cards and WP-6

## Goal

A complete expansion of 63 cards, a cyberpunk space western with 34 attractive adult human characters, a visibly better way to make characters, 3 new keywords and 9 super rare entrances. Finished, tested, documented, on the local branch `neon-outlaws`.

## Done when

- [ ] 63 cards in the distribution of `Documentation/Expansions/NeonOutlaws/CARDS.md`, tested
- [ ] A model for every monster and a painting for every card, all looked at
- [ ] 14 rare and 9 super rare worlds, scenes for the rare Tricks and Gear, 9 entrances with sound
- [ ] Bots play the cards, regulars have some of them, balance runs are in `QA.md` with their limits
- [ ] A table with 12 new monsters is at most 10% slower than with 12 old ones
- [ ] The `verify` skill is green

## Constraints

- **Never push.** The user merges the branch, and that publishes it. Commits are local, without AI credit. Subagents don't commit.
- `public/assets` may grow to 36 MB. A person: up to 6,000 points, 140 KB (C, U) or 200 KB (R, S).
- Attractive adults, 24 and up. Crop tops and open shirts as described. No nudity, nothing see-through, no sexualized poses or camera angles.
- Existing cards, creatures and their files stay as they are. Don't rebuild old creatures: another Blender version changes their files.
- `src/shared/` stays pure. Text rules for effects are in `test/rules.test.ts` and `test/uiText.test.ts`.
- Where the user's brief overrides `GAME.md`, for this set only: faces with brows and lids, smooth bodies with painted planes, and a small lasting effect on super rares that never looks like a Shield or a Gear ring.
- Slow commands: split them and run the parts at the same time.

## Context pointers

- `Documentation/Expansions/NeonOutlaws/CARDS.md`: every card, the keyword rules, why
- `src/shared/cards.ts`: `seventh()` is the pattern for `eighth()`. The new block goes after the 7th century, before the energy cards
- `src/shared/rules.ts`: `cleanup` (deaths), `clash`, `take`, `finishTurn`, `whyNotAim`, `ACTION_NEEDS`, `NEEDS`, `cafe-door` as pattern for moving into a showdown
- `src/client/setSymbol.ts:17`, `foil.ts:300` (`WORLDS`), `spellLooks.ts` (`OBJECTS`, `SCENES`), `spellScenes.ts`: what a new card needs on the client
- `src/client/index.ts:1253`: where entrances start. `index.ts:1610`: `creatureSpawn`
- `scripts/creatures/make.mjs`, `texture.py`, `pack.mjs`: what people have to feed. `scripts/avatars/kit/field.py`: distance fields
- Art tools on this machine: `BLENDER="/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" PYTHON="$HOME/moonhold-art/Scripts/python.exe"`

## Work packages

### WP-1 Card design [x]
Agent: inline
Files: `Documentation/Expansions/NeonOutlaws/CARDS.md`
Result: 63 cards, keyword rules, dangers checked on paper.

### WP-2 People kit [x]
Agent: inline
Files: `scripts/creatures/people/`, `scripts/creatures/make.mjs`, `texture.py`, `pack.mjs`, `src/client/artDirection.ts`, `creatures.ts`
Do: smooth bodies, faces with real eyes, hair, clothes, hats, weapons as parts, one mesh each. Moving neon only for people models.
Check: old creatures look the same before and after
Result:

### WP-3 Benchmark [x]
Agent: inline
Depends on: WP-2
Files: `scripts/creatures/roster/cindra-scarlett.py`, `cindra-jax.py`, `vitrix-seraphine.py`, `mosshara-cross.py`
Do: compare with cindra-ronin, vitrix-kunoichi and nocthra-shogun from four sides, portrait, card, table, without neon. No other person before these are clearly better.
Result:

### WP-4 Rules, state, bot and tests [x]
Agent: task-worker
Files: `src/shared/**`, `src/state*.ts` or wherever the room state is, `src/bot*.ts`, `scripts/balance.ts` if needed, `src/client/` only for what doesn't compile or doesn't show the marks (HUD, play log, glossary), `test/rules.test.ts`, `test/neonOutlaws.test.ts`, `src/shared/milestones.ts`
Do: all 63 cards of CARDS.md with their exact ids, `CENTURIES` id 8 "Neon Outlaws", keywords `quickdraw`, `bounty`, `gamble`, trigger `collecting` ("On Bounty"), new fields `bounty` and `quick` (Quickdraw from Tricks, until the end of the turn) on `Monster` and in the room state, events for a draw, a Gamble and a paid Bounty, `forecast.ts` with Quickdraw, the bot. The bot tries actions on copies of the match: in those a Gamble must not see the real next card.
Check: `npm run typecheck`, `npm test`. `art.test.ts` and `spells.test.ts` stay red until WP-5 and WP-6, nothing else may.
Result: all 63 cards, 3 keywords, On Bounty, marks on the table, Gamble row (`src/client/gambles.ts`), play log, set symbol, bot and forecast work.
- **Open, breaks the game:** nobody can buy a booster. The client sends all card ids (`known`, `index.ts`), now about 4.8 KB, and the server drops messages over 4 KB. Fix: `maxPayload: 16 * 1024` in `transportOptions` in `src/app.config.ts`, not in this WP's files. 4 tests of `collection.test.ts` are red until then. With 16 KB, tried for one run from outside the repo, all 27 pass.
- Checks: typecheck clean. `test/neonOutlaws.test.ts` 106 pass in 4 s, with 300 random and 30 bot matches. Pure tests 257 pass, 4 fail (3 in `art.test.ts`, 1 in `spells.test.ts`, as expected). All other room tests pass. No smoke test, no balance run.
- Looked at on desktop and phone with stand-ins for missing models and paintings: marks, Gamble row, log, aiming past Marcus Hale. Not looked at: the set symbol up close, and the glossary.
- `clash()` now cleans up after a standoff: monsters whose Power counts only on a moon (Ruby Riot, also the old `mosshara-bear`) stayed with nothing left.
- Old and left alone: Power that depends on whose turn it is (`nocthra-g`) can leave a monster at 0 from the end of a turn to the next action.
- `CARDS.md`: 7 texts reworded, rulings under "Decided while building".
- For others: `states.mjs` puts monsters without `bounty` and `quick` on the table. `GAME.md` and `NOTES.md` don't know the new keywords yet.

### WP-5 Models and paintings [~]
Each color is a package for one `task-worker`: 5a Cindra, 5b Vitrix, 5c Mosshara, 5d Nocthra. The main session makes the café's three. First the monsters, then the 24 Tricks and Gear as 5e to 5h.
Read: `Documentation/CreatureArt/PEOPLE_PIPELINE.md` (how), `Documentation/Expansions/NeonOutlaws/LOOKS.md` (who looks how)
Files: only `scripts/creatures/roster/<id>.py` (Tricks and Gear: `objects/<id>.py`), and what the scripts write to `public/assets/`. Not `scripts/creatures/people/**`: what's missing there goes into the Result.
Check: looked at from all sides, on the table and as a card, `npm run creatures:check <ids>`

#### WP-5a Cindra: raider, mustang, ruby, amber, dante [ ]
Result:

#### WP-5b Vitrix: bartender, deputy, courier, leon, marcus, cole, nyxara [ ]
Result:

#### WP-5c Mosshara: prospector, huntress, raptor, ivy, kai, jade, knox, atlas [ ]
Result:

#### WP-5d Nocthra: enforcer, gambler, drifter, sierra, silas, vincent, raven, velvet, lucian [ ]
Result:

### WP-6 Rare worlds, spell scenes and looks [ ]
Agent: task-worker
Files: `src/client/foilEighth.ts`, `foil.ts`, `spellScenes.ts`, `spellLooks.ts`, `setSymbol.ts`
Result:

### WP-7 Nine entrances and sounds [ ]
Depends on: WP-3
Files: `src/client/entrances/`, `index.ts`, `soundConfig.ts`, `scripts/audio/bake.py`
Result:

### WP-8 Integration [ ]
Do: regulars' decks, limits in tests and docs, chips on phones, numbers in `GAME.md`
Result:

### WP-9 Balance [ ]
Depends on: WP-4
Result:

### WP-10 Contact sheets, speed, polish, documents [ ]
Result:

## Decisions

- 2026-12-31: Branch, and the user merges (the user's choice)
- 2026-12-31: Limit for assets 36 MB (the user's choice)
- 2026-12-31: Gamble turns over the top card, because `src/shared` has no randomness
- 2026-12-31: Quickdraws add up, and those who draw at the same moment pick the same target: easy to foresee
- 2026-12-31: Titles like "Queen of the Outlaws" are the card's `flavor`, so names fit the card

## Ruled out

- Reusing café avatars on the table: other format, other proportions, no textures
- Black Market Express with On Capture and `look()`: the turn is over by then, so its player couldn't pick
- Neon Courier that readies others as it moves: two of them would go on forever

## Open questions

- None
