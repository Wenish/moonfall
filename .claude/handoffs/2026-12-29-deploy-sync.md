# Keep the server in step with the client

Status: done
Created: 2026-12-29 · Updated: 2026-12-29
Next step: None in the code. The change is live once it is on `main`.

## Goal

Publish the client only when the live server matches it, and don't leave a guest behind after a lost connection. Opening Friends had disconnected players on production, because Railway had skipped the commit with the friends server code.

## Done when

- [x] Server and client releases are ordered by CI
- [x] Dropped guests don't linger when the same player joins again
- [x] The `verify` skill is green

## Constraints

- Player ids never go into state, messages or logs.

## Context pointers

- `.github/workflows/ci.yml`, `.github/workflows/release.yml`, `.railway/railway.ts`: checks and deploys.
- `src/health.ts`: health endpoints.
- `src/rooms/FloorRoom.ts`: `welcome()`, `onDrop()`, `onLeave()`.

## Work packages

### WP-1 Server version [x]
Agent: inline
Depends on: none
Files: `src/health.ts`, `test/health.test.ts`
Do: `/health/version` with Railway's commit.
Check: `health.test.ts`
Result: Passes.

### WP-2 Release workflow [x]
Agent: inline
Depends on: WP-1
Files: `.github/workflows/ci.yml`, `.github/workflows/release.yml`, `scripts/deploy/serverMatches.ts`, `test/railway.test.ts`
Do: Wait for a matching server before publishing the client.
Check: `railway.test.ts`
Result: Passes. The script matched, refused and skipped as expected against a stand-in server.

### WP-3 Leftover guests [x]
Agent: inline
Depends on: none
Files: `src/rooms/FloorRoom.ts`, `test/LobbyRoom.test.ts`
Do: End stale dropped guests.
Check: `LobbyRoom.test.ts`
Result: Passes. The new guest is added before the old one is removed, so `HomeRoom` needed no change.

## Decisions

- 2026-12-29: Client publishing goes into a `workflow_run` workflow, because Railway waits for the push workflow before it deploys.
- 2026-12-29: `checkReconnectionToken()` is overridden, because replacing a stale connection also closes it with `WITH_ERROR`.

## Ruled out

- Waiting for Railway inside `ci.yml`: that deadlocks with Railway's Wait for CI.

## Open questions

- None
