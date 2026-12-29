# Café regulars, clearer matches and friends

Status: done
Created: 2026-12-29 · Updated: 2026-12-29
Next step: none

## Goal

Make bot matches varied with named café regulars, make every match easier to read and more satisfying to finish, and let people keep friends, choose a name and talk at the table.

## Done when

- [x] Eight regulars with own decks, styles, progress and UI
- [x] Forecasts for moves, Tricks and showdowns
- [x] Recap on the result screen
- [x] Friends, names, mute, block and table talk
- [x] The `verify` skill is green

## Constraints

- Server decides; `src/shared/` stays pure
- No new asset files in `public/assets/`
- Player ids never leave the server
- `nextAction(match, seat)` without a style stays exactly as before

## Context pointers

- `src/shared/bot.ts`: the bot
- `src/rooms/CafeRoom.ts`: matches
- `src/rooms/FloorRoom.ts`: floors
- `src/client/index.ts`: client wiring

## Work packages

### WP-1 Regulars rules [x]
Agent: task-worker
Depends on: none
Files: `src/shared/regulars.ts`, `src/shared/bot.ts`, `test/regulars.test.ts`, `scripts/regulars.ts`
Do: Eight regulars in `src/shared/regulars.ts`. Export `REGULARS` (record by id), `REGULAR_IDS`, `isRegular(id)`, type `RegularId`, `Level = "easy" | "fair" | "hard"`. Each `Regular` has `id, name, about, look: Look, level: Level, deck: string[], style: BotStyle, lines: Partial<Record<TableTalk, string>>` where lines are the regular's personal wording for table talk. TableTalk ids will be `luck`, `nice`, `wow`, `oops`, `thanks`, `gg` (defined in emotes.ts by WP-3). 2 easy, 3 fair, 3 hard. Decks: legal by `whyNotDeck` with `COPIES` of everything, no super rares, two planets. Easy near starter strength, fair a few rares, hard tuned synergy. Looks valid through `cleanLook` and clearly different. Names must not clash with `GUEST_NAMES` or `BOT_NAME`. Export `REGULAR_NAMES`. Export `pickRegular(strong: boolean, beaten: string[], random: () => number, except = ""): RegularId`: weak player gets easy, strong player gets fair or hard, preferring unbeaten. In `bot.ts` add `BotStyle { moons: number; board: number; hand: number; energy: number; attack: number; mistakes: number; deep: boolean }` (1 is neutral for the weights) and `nextAction(match, seat, style?: BotStyle, roll = Math.random-free pure seed number?)`. Use a deterministic roll from the match state plus a seed instead of Math.random: signature `nextAction(match, seat, style?: BotStyle, seed = 0)`. Default behavior unchanged. `deep` looks one step further on the best few candidates with a hard cap. `scripts/regulars.ts <games>` plays each regular against the default bot with random full decks (and easy ones against starter decks too) and prints win rates. Tune until hard wins over 50% against random full decks and easy loses clearly.
Check: `TEST_PORT=2570 npx mocha -r tsx test/regulars.test.ts --exit` and the script.
Result:
- `src/shared/regulars.ts`: `REGULARS`, `REGULAR_IDS`, `REGULAR_NAMES: readonly string[]`, `isRegular`, `pickRegular`, types `Regular`, `RegularId`, `Level`. Ids: pip, odette (easy); bruno, kiko, vesper (fair); ignatius, juniper, sable (hard). Every regular has all six lines.
- `pickRegular` leaves out `except` first, then prefers unbeaten. Deal with `autoEnergy(regular.deck, {})`.
- `src/shared/bot.ts`: `BotStyle`, `nextAction(match, seat, style?, seed = 0)`. `mistakes` is a 0-1 chance of a near-miss; pass one seed per match. `deep` weighs 4 plans with up to 10 follow-ups (cap 40) on its own turn.
- `scripts/regulars.ts [games] [id ...]`, `test/regulars.test.ts` (10 passing).
- 480 games each vs full decks: Pip 37.1, Odette 36.0, Bruno 49.2, Kiko 50.8, Vesper 50.2, Ignatius 65.4, Juniper 70.8, Sable 63.8. Vs starters: Pip 31.7, Odette 33.8.
- Note: plain-bot starter decks themselves win about half against random `buildDeck` decks.
- quick: typecheck ok, all tests passing; milestones then aborted on exit (`UV_HANDLE_CLOSING`), unrelated. Looks rendered and checked.

### WP-2 Forecast and recap rules [x]
Agent: task-worker
Depends on: none
Files: `src/shared/forecast.ts`, `src/shared/recap.ts`, `test/forecast.test.ts`
Do: `src/shared/forecast.ts` exports:
- `publicMatch(match: Match, viewer: number): Match` deep copy that hides other hands and all decks ("?" placeholders), emptying everyone's but viewer's hand (keeps count with placeholder cards), clears viewer=-1 all hands.
- `forecastClash(match, viewer): Outcome | null` resolves current showdown chain then clash.
- `forecastAction(match, seat, action, crew?): Outcome | null` applies the action; a move that starts a showdown then resolves it to clash; a Trick on the chain is resolved too.
- `forecastEnd(match, seat): number` points seat gains by ending the turn now.
- `Outcome { moon: number; holder: number (-1 empty, or seat left standing); power: [number, number]; fallen: number[]; changes: { id: number; by: number; damage: number }[]; standoff: boolean }`
Never throw: catch and return null. Co-op passed bits: passThrough may loop in co-op; handle it.
`src/shared/recap.ts`: `createRecap()`, `noteRecap(recap, before: Snapshot, after: Match, events)` or a cleaner recorder API like `class Recorder { see(match, events); result(): Recap }` that keeps previous state internally. `Recap { rounds: [number, number][]; sides: { captures; showdowns; defeated; best: { card; look; power } | null }[]; comeback: { seat; by } | null }`. Detect fallen monsters by ids disappearing. Pack as JSON string with `writeRecap`/`readRecap`.
Check: `TEST_PORT=2580 npx mocha -r tsx test/forecast.test.ts --exit`
Result:
- `src/shared/forecast.ts`: `publicMatch`, `forecastClash`, `forecastAction`, `forecastEnd`, `Outcome`. Accepts the client's match (`nextId` 0, `""` placeholders, -1 on the chain). `changes` are deltas of Power and damage for surviving monsters; `power` is each seat's clash Power after the chain.
- `src/shared/recap.ts`: `RecapRecorder(match)`, `observe(match, events, wasMonsters?)` with the match after the events, `result(match)`, `writeRecap`, `readRecap` (null if invalid).
- Recap fields: `rounds` is the score at the end of each round; `showdowns` are won showdowns; `defeated` are enemy monsters destroyed; `best` is the peak Power; `comeback` is the winner's largest deficit.
- Checks: 12/12 in `test/forecast.test.ts`, 250 pure tests pass. Typecheck only fails in `src/friends.ts` (WP-3); `together` hit an occupied port 2593 and `milestones` passed and then crashed on exit.

### WP-3 Friends storage [x]
Agent: task-worker
Depends on: none
Files: `prisma/schema.prisma`, `prisma/migrations/*`, `src/friends.ts`, `src/shared/friends.ts`, `src/shared/emotes.ts`, `test/friendsStore.test.ts`
Do: New `Bond` table: `id String @id`, `from String`, `to String`, `kind String` ("ask" | "friend" | "block"), `at DateTime @default(now())`, unique on [from,to], index on to. Create migration with `npm run db:migration friends`, inspect SQL, `npx prisma generate`. Never db:deploy.
`src/friends.ts`: `askFriend(a,b)`, `answerFriend(player, id, yes)`, `removeFriend(player,id)`, `blockPlayer(a,b)`, `unblock(player,id)`, `bondsOf(player)` returning server-side rows `{ id, other, kind: "friend"|"incoming"|"outgoing"|"blocked" }`, `otherOf(player, id)` only for rows the player may act on, `blocked(a,b)` boolean either way, `blockers(player)` set of players that `player` blocked. Max 50 friends, max 100 blocks, cooldown after refusal in memory. All writes in `atomically`. Ids random opaque.
`src/shared/friends.ts`: constants and client view types `FriendsView { friends: FriendView[]; incoming: RequestView[]; blocked: RequestView[] }`, `FriendView { id; name; look; where: "offline"|"cafe"|"home"|"store"|"match"; here: string /*session on my floor or ""*/; home: string }`, `RequestView { id; name; look }`, `RequestView`/`FriendsView`. Nicknames: `cleanNickname(value): string | null` 3 to 16 letters/digits with inner spaces.
`src/shared/emotes.ts`: `TABLE_TALK = { luck: "Good luck", nice: "Nice move", wow: "Wow", oops: "Oops", thanks: "Thank you", gg: "Good game" }`, `TableTalk`, `isTableTalk`.
Check: `TEST_PORT=2590 npx mocha -r tsx test/friendsStore.test.ts --exit`
Result:
- `Bond` table and migration `20261229034826_friends` (create only, not deployed); `src/friends.ts`, `src/shared/friends.ts`, `test/friendsStore.test.ts`. emotes.ts untouched.
- One row for a request or friendship; one block per direction. All writes in `atomically` locking both players.
- Writes return a reason string or null. Asking someone who asked you makes you friends. `removeFriend` also withdraws an outgoing request.
- 5 min cooldown (`ASK_AGAIN_AFTER`) after a no or a withdrawn request. At most 50 outgoing requests. `otherOf` gives string | null.
- `related` returns "blocked" when both block each other. Views use packed look strings; home is "" when none.
- `cleanNickname` tidies spaces and returns null for bad input.
- 8 tests pass; typecheck ok; quick verify otherwise ok (milestones crashed on exit on Windows once, passed on rerun).

### WP-4 Server wiring [x]
Agent: inline
Depends on: WP-1, WP-2, WP-3
Files: `src/rooms/*`, `src/profiles.ts`, `src/shared/collection.ts`, `src/shared/milestones.ts`, `src/shared/lobby.ts`
Do: wire everything into rooms
Check: tests
Result:
- Regulars, recap, talk and friends after a match in `CafeRoom`; friends, blocks, travel and nicknames in `FloorRoom`; `test/friends.test.ts`.

### WP-5 Client [x]
Agent: inline
Depends on: WP-4
Files: `src/client/*`
Do: screens
Check: gallery
Result:
- `regulars.ts`, `forecast.ts`, `recap.ts`, `friends.ts`, `tableTalk.ts`, `portraits.ts`, `silence.ts`; `social` part of `states.mjs`.

### WP-6 Docs and verification [x]
Agent: inline
Depends on: WP-5
Files: `GAME.md`, `Documentation/NOTES.md`, `public/privacy.html`
Do: document and verify
Check: verify skill
Result:
- typecheck ok · tests 437 passing · smoke ok · `npm run discord` ok.

## Decisions

- 2026-12-29: Regulars stored as `profile.regulars`

## Ruled out

- New super rares: `public/assets/` is near its limit
- ELO: it pulls against the cozy player card

## Open questions
