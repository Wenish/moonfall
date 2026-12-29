# Plain punctuation in the UI

Status: done
Created: 2026-12-29 · Updated: 2026-12-29
Next step: None

## Goal

Take the middle dot out of every piece of UI text that still has it, and keep em dashes and semicolons out of UI text too.

## Done when

- [x] No UI string in `src/` or the pages of `public/` uses `·`, `—` or a semicolon
- [x] The `verify` skill is green

## Constraints

- Only player-facing text changes. Code, shaders and comments stay as they are.
- Commit and push at the end, as the user asked.

## Context pointers

- `src/client/forecast.ts:9-16` and `src/client/showdown.ts:50-80`: the showdown splits the forecast text on `·`.
- `src/client/hud.ts`, `friends.ts`, `regulars.ts`, `nightGate.ts`, `night.ts`, `index.ts:2488`
- `public/privacy.html:7`, `public/terms.html:7`
- `scripts/art/gallery/states.mjs:1032` looks for `Pip · Easy`

## Work packages

### WP-1 Rewrite UI punctuation [x]
Agent: inline
Depends on: none
Files: the files above, `test/uiText.test.ts`, `Documentation/NOTES.md`
Do: Replace separators with parentheses, a comma or plain words. Pass the forecast's parts separately to the showdown.
Check: `npm run typecheck`, `test/uiText.test.ts`, `node scripts/art/gallery/states.mjs <folder> social`
Result:
Rewrote the strings with parentheses, commas and plain words. The showdown now gets the forecast's parts separately. Added test/uiText.test.ts. Typecheck, tests, smoke and the social gallery run passed.

## Decisions

- 2026-12-29: Counts and levels go in parentheses, as the friends tabs already do.
- 2026-12-29: List bullets become hyphens and the score separator becomes a plain hyphen, so no other dot or long dash is left in UI text.

## Ruled out

## Open questions
