# The Long Night for two: see whose turn it is and what the other does

Status: done
Created: 2027-01-02 · Updated: 2027-01-02
Next step: none

## Goal

For two, whoever has nothing to decide only sees a map where nothing can be clicked. They should always see who has to do something and
what, and be able to look on.

## Done when

- [x] A bar for two between fights says what each of them does
- [x] What the partner decides for both opens to look at, with what they have picked marked live, and can be folded away
- [x] What the partner does for themselves is named on the map, with a button to watch
- [x] The `verify` skill is green, and the pictures look right on all three forms

## Constraints

- Rules, saves and balance don't change. Alone, all looks as before.
- No seed, no hands and no player ids in what clients get.

## Context pointers

- `src/shared/night.ts`: `viewOf()`, `decider()`, `leaveRun()`
- `src/rooms/NightRoom.ts`: `messages`, `sendRun()`
- `src/client/night.ts`: `offerFor()`, `lookAt()` (what spectators see), `arrange()`

## Work packages

### WP-1 Server and words [x]
Agent: inline
Files: `src/shared/night.ts`, `src/rooms/NightRoom.ts`, `src/client/nightWords.ts`, tests
Check: `test/night.test.ts`, `test/NightRoom.test.ts`

### WP-2 Client [x]
Agent: inline
Depends on: WP-1
Files: `src/client/night*.ts`, `src/client/index.ts`, `scripts/art/gallery/night.ts`, `states.mjs`
Check: `night.mjs <folder> all`, `states.mjs <folder> night pair`

### WP-3 Documentation [x]
Agent: inline
Files: `GAME.md`, `Documentation/NOTES.md`, `CLAUDE.md`

## Decisions

- 2027-01-02: the user wants shared decisions to open by themselves with live marks, and the partner's own ones only on a click

## Ruled out

## Open questions
