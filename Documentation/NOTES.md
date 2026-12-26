# Developer notes

Tips and pitfalls that the code doesn't tell you by itself. Add a line when something cost you time, and remove it when it's no longer true.

## Rules and cards
- The rules are pure functions on plain data in `src/shared/rules.ts`, used by the room, the bot, the tests and the client. `CafeRoom` copies the result into the state and paces it.
- `activeSeat(match)` says who can act, not `match.turn`: showdowns differ.
- A new effect needs its text in `cards.ts` and a function in `rules.ts`: `MONSTER_EFFECTS`, `TRICKS`, `ACTIONS` or `ABILITY_EFFECTS`. When it can be used goes in `NEEDS` or `ACTION_NEEDS`.
- Keywords are defined once, in `KEYWORDS`. A test fails for a keyword no card uses, and for a card without a keyword or effect.
- An effect that moves a card has to pass on its `look`, or the card looks new.
- Replace `side.pile`, never change it in place: the bot's trial copies share it.
- Café cards have no planet: use `colorOf()`, not `PLANETS[card.planet]`. A booster's planet can be `"energy"`.
- Card ids are never reused in a room, also not in a rematch, or hands show the wrong pictures.

## Balance
- `scripts/balance.ts <games> cards` rates every card, bot against bot. Run it in the background: 300 games take about 2 minutes.
- Bots play Gear with Actions, sacrifices and extra energy badly, so check those cards with real players.
- If they turn out too strong, first raise the energy cost of Dose of Insanity to 4, Deny to 2 and Deathskull in Space Wood to 7.
- Booster odds and grading prices are tight: a test keeps a booster worth less than it costs.

## Server
- All café floors and matches run in one process, and `LobbyRoom` reads the matches directly.
- Don't add `.view()` to `CafeState`: spectators see what's public, and hands are messages to their owner.
- `pingMaxRetries` in `app.config.ts` is high on purpose: slow computers freeze for seconds while the table is built.
- A paid booster stays in `profile.unopened` until all its cards are turned, so a lost connection loses nothing.
- Trades aren't limited against second accounts yet.

## Client
- Events arrive before the state that goes with them: in `showEvent`, `match` is still the one from before.
- The dash in `reach()` is timed to `resolveClash` in `CafeRoom`: change both together.
- `scene.hit()` is the one place for a blow. Use it for new damage.
- What has to be there on first sight belongs in `arrived()` in `index.ts`: the loading screen waits for it.
- While spectating (`watching`), `seat` is only who's shown at the bottom. Check it for new texts and inputs.
- Put cards on screen with `art.view(id)`.
- After rendering into a texture with mipmaps, call `source.updateMipmaps()`, or it's blank.

## Sound
- `bake.py` makes all sounds equally loud. Set volumes only in `soundConfig.ts`.
- Chimes are in C major, like most of the music.
- `seconds` of a loop must be the length `bake.py` prints.

## Testing
- npm keeps flags for itself unless they come after `--`: `npm run creatures -- --jobs 3`. Ids and names work without.
- Tests share one server from `test/server.ts`: a second one in the same process breaks requests. Runs in separate processes work at the same time if each has its own `TEST_PORT`.
- On Windows "keeps every card in one place when the server is killed" in `trading.test.ts` always fails: there is no `SIGKILL` there to report.
- "seats a guest from the floor right away" in `lesson.test.ts` often times out while waiting for the player's move, also when run alone.
- If the dev server restores a broken room, stop it and delete `.devmode.json`.
- Without a graphics card a frame takes a second or more: give browser scripts long waits.
- To look at one card or effect, use the pages in `scripts/art/gallery/` instead of playing until it shows up.
- `public/assets/` is close to its limit of 20 MB, which a test checks. Make room before adding something large.
