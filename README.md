# Moonhold Café

![Moonhold Café](cover.png)

A cozy neon card game for two. Send monsters to the moons on a café table, and be the first to 8 points. Between matches you walk
around the café with everyone else, open boosters, trade cards and build decks.

## Start

Needs Node 22+ (npm comes with it) and Chrome (for the smoke test).

```sh
npm install
npm start        # http://localhost:5173, open two tabs to play against yourself
```

## Develop

1. Change something. The page reloads by itself.
2. Check it: `npm run typecheck`, `npm test` and `npm run smoke` (two real browsers play the production build).
3. Commit and push to `main`. GitHub runs the same checks again.

| Folder | What's in it |
|---|---|
| `src/shared/` | the rules and cards, used by server and browser |
| `src/rooms/` | the server, with [Colyseus](https://colyseus.io) |
| `src/client/` | the browser, drawn with [PixiJS](https://pixijs.com) and `@pixi/3d` |
| `test/` | the tests |
| `scripts/` | makes the art and sounds, and measures the balance |
| `public/assets/` | finished models, pictures and sounds |

## Host

The server and the client are hosted separately.

```sh
# Server, on port 2567. STATE_DIRECTORY is an existing folder for the database: without it, nothing is saved.
npm run build
STATE_DIRECTORY=/path/to/data NODE_ENV=production node dist/server/server.mjs

# Client: static files in dist/client, for any web host
VITE_ENDPOINT=https://your-server npm run build:client
```

## Read more

- [GAME.md](GAME.md): all rules, cards and the design
- [CLAUDE.md](CLAUDE.md): how the code is organized, and its rules
- [Documentation/NOTES.md](Documentation/NOTES.md): tips and pitfalls for developers
- [Documentation/ArtDirection](Documentation/ArtDirection/README.md): how the art is made
- [CREDITS.md](CREDITS.md): art and sound from others
