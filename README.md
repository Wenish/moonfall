# Moonhold Café

![Moonhold Café](cover.png)

A cozy neon 1v1 card game: play monster cards, send them to the two moons on a café table, and be the first to 8 points. Between
matches you walk around the café with everyone else, open boosters, trade cards and build decks.

## How to play

- **Goal:** capture a moon by ending your turn alone on it (1 point). Each moon you still hold gives 1 more as your next turn starts.
  The last point must be a capture.
- **In a match:** drag cards onto the table and rested monsters onto a moon. Hover a card, or hold a finger on it, to read it. Space
  ends your turn or passes.
- **In the café:** walk with WASD, the arrow keys, a click or a tap. Space does what the big button says, Enter opens the chat.
- **New here?** "Learn to play" in the list of first steps leads to a 2-minute tutorial. If nobody sits down with you within
  10 seconds, a bot does.

## Run it

Needs Node 22 or newer and pnpm.

```sh
pnpm install
pnpm start      # http://localhost:5173, open two tabs
pnpm typecheck
pnpm test
pnpm smoke      # two real browsers against the production build, needs Chrome
```

`src/rooms/` is the server, made with [Colyseus](https://colyseus.io). `src/client/` is the browser, drawn with
[PixiJS](https://pixijs.com) and `@pixi/3d`. `src/shared/` has the rules and runs on both.

GitHub Actions runs the type check, the tests and the smoke test for every pull request and every push to `main`.

## Host it

Nothing is deployed automatically yet. The game has two parts, and they can be on different hosts.

**The server** runs on Node and listens on port 2567:

```sh
pnpm build
STATE_DIRECTORY=/path/that/lasts NODE_ENV=production node dist/server/server.mjs
```

`STATE_DIRECTORY` is an existing folder for `game.db`, a SQLite file with everyone's cards, coins and accounts. Without it,
everything is gone when the server stops.

**The client** is static files for any web host, like itch.io. The server doesn't serve them. Build them with the server's address:

```sh
VITE_ENDPOINT=https://your-server pnpm build:client   # in dist/client
```

## Read more

- `GAME.md`: what the game is, with all rules and cards
- `LOG.md`: what was built, and what was learned
- `CLAUDE.md`: how the code is organized and the project's rules
- `Documentation/`: how the art is made
- `CREDITS.md`: art and sound from others, and their licenses
