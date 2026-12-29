# Moonfall

![Moonfall: two dragons face each other before a breaking moon](cover.png)

A cozy neon card game for two. Send monsters to the moons on a café table, and be the first to 8 points. Between matches you walk
around the café with everyone else, open boosters, trade cards and build decks.

## Start

Needs Node 22.12+ (npm comes with it) and Chrome (for the smoke test).

```sh
npm install
npm run dev      # http://localhost:5173, open two tabs to play against yourself
```

There's no database to set up: a Postgres in memory comes with it, and starts empty every time.

## Develop

1. Change something. The page reloads by itself.
2. Check it: `npm run typecheck`, `npm test` and `npm run smoke` (two real browsers play the production build).
3. Commit and push to `main`. GitHub runs the same checks again.

| Folder | What's in it |
|---|---|
| `src/shared/` | the rules and cards, used by server and browser |
| `prisma/` | the database: its schema and migrations, with [Prisma](https://prisma.io) |
| `src/rooms/` | the server, with [Colyseus](https://colyseus.io) |
| `src/client/` | the browser, drawn with [PixiJS](https://pixijs.com) and `@pixi/3d` |
| `test/` | the tests |
| `scripts/` | makes the art and sounds, and measures the balance |
| `public/assets/` | finished models, pictures and sounds |

## Host

The server and the client are hosted separately. Players' data is in Postgres on [Neon](https://neon.com).

| Variable of the server | What it is |
|---|---|
| `DATABASE_URL` | Neon's pooled address, for the game. **Without it nothing is saved** |
| `DATABASE_URL_UNPOOLED` | Neon's direct address, for migrations |
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | the application at Discord. Without them nobody can sign in with Discord |

`.env.example` lists them. `neon env pull` writes both into `.env.local`. The game doesn't read that file by itself, so it can't happen by accident.

```sh
# Server, on port 2567 or PORT, with the variables set. Migrations come first, on every deploy.
npm run build
npm run db:deploy
NODE_ENV=production npm start

# The same on your computer, with the real database
NODE_ENV=production node --env-file=.env.local dist/server/server.mjs

# Once, when there's a game.db from before Neon: copies it over, and replaces nothing
npm run db:import path/to/game.db

# Client: static files in dist/client, for any web host. Which server it talks to is in .env.client
npm run build:client
```

### On Railway

The settings are in [.railway/railway.ts](.railway/railway.ts): build, start, healthcheck, migrations, replicas and which files deploy.
Every push to `main` that passes the checks puts them on Railway (job `railway` in `.github/workflows/ci.yml`), so change them there: the
job undoes what was changed in the dashboard. It fails instead of deleting something. Once, by hand in the dashboard:

- **Variables:** `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `PORT=2567`,
  `RAILPACK_NODE_VERSION=22`. The file never touches them
- **Networking:** generate a domain with target port 2567, and put it in `.env.client`
- **Token:** in the project's Settings → Tokens, one for `production`. On GitHub, under Settings → Secrets and variables → Actions, it's
  the secret `RAILWAY_TOKEN`. Without it the job only warns

To see what would change: `npm install -g @railway/cli@latest`, `railway login`, `railway link`, `railway config plan`. On Windows use
PowerShell: in Git Bash the plan says that the CLI is too old.

`/health` shows whether the database answers (503 when not), and `saves: false` when `DATABASE_URL` is missing. Don't give that one
to Railway: it asks all the time, so an outage at Neon would restart the server, and Neon could never sleep.

A push to `main` that changes the server deploys, and ends the matches being played. Which files those are is `watchPatterns` in
`.railway/railway.ts`: `npm test` fails when the server needs one that's missing there.

CI runs on `main` are never cancelled by a newer push, because Railway skips deploying a commit whose CI was cancelled.
Once CI passes, `.github/workflows/release.yml` asks `/health/version` which commit the server runs. It waits up to 15 minutes until
that server has the same server files as the commit, and only then publishes the client. If the server never gets there, the
release fails and the old client stays up: deploy that commit on Railway and re-run the release.

### On itch.io

Every push to `main` that passes the checks puts the client on [voxelcorelab.itch.io/moonfall](https://voxelcorelab.itch.io/moonfall) once the live server fits it (job `itch` in `.github/workflows/release.yml`). It needs, once:

1. **On GitHub**, under Settings → Secrets and variables → Actions: the secret `BUTLER_API_KEY`, a key from
   [itch.io](https://itch.io/user/settings/api-keys). Without it the job only warns. For another page, change `ITCH_GAME` in the job.
2. **On itch.io**, in Edit game: "Kind of project" is HTML, and after the first upload "This file will be played in the browser" on the
   channel `html5`.

The page's text is in `ITCH.md` and its cover is `cover.png`. Both are put there by hand.

Its theme (Edit theme) is set by hand too: BG `#11111f`, BG 2 `#211b35`, Text `#f6efff`, Link `#ffb45e`. The pictures for it are in `itch/`:
`banner.png` for Banner, `background.jpg` for Background and `embed.jpg` for Embed BG. `sh scripts/itch/make.sh` makes them in about a minute.

### On Discord

People can sign in with Discord everywhere, and play inside Discord as an activity. Discord gets the activity's page from
[wenish.github.io/moonfall](https://wenish.github.io/moonfall/), where every push to `main` that passes the checks puts it once the live server fits it (job `pages` in `.github/workflows/release.yml`).
Once, by hand:

1. **On GitHub**, under Settings → Pages: the source is "GitHub Actions". Without it the job only warns.
2. **In the [Discord Developer Portal](https://discord.com/developers/applications)**, a new application:
   - **OAuth2:** the redirect `https://moonfall-production.up.railway.app/discord/callback`. The client id and secret go to Railway's variables,
     and nowhere else.
   - **Activities → URL Mappings:** the prefix `/` goes to `wenish.github.io/moonfall`, and `/server` to `moonfall-production.up.railway.app`.
   - **Activities → Settings:** turn activities on, also for iOS and Android.

The terms and the privacy policy Discord asks for are [terms.html](https://wenish.github.io/moonfall/terms.html) and
[privacy.html](https://wenish.github.io/moonfall/privacy.html), from `public/`.

`npm run discord` plays the built client in a made-up Discord, with the same rules for what a page may do, and signs in both ways.

## Read more

- [GAME.md](GAME.md): all rules, cards and the design
- [CLAUDE.md](CLAUDE.md): how the code is organized, and its rules
- [Documentation/NOTES.md](Documentation/NOTES.md): tips and pitfalls for developers
- [Documentation/ArtDirection](Documentation/ArtDirection/README.md): how the art is made
- [CREDITS.md](CREDITS.md): art and sound from others
