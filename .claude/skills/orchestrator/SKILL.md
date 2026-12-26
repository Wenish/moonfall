---
name: orchestrator
description: Working mode for any larger task in this repo (several steps, more than 2 files, needs exploration, or more than ~15 tool calls). Writes goal and plan to a handoff in .claude/handoffs/ BEFORE the work, splits it into work packages, gives self-contained ones to subagents, and keeps the handoff current so a new session can go on from it. Use also when the user says "orchestrate", "plan this", "use subagents", "big task", "mach einen Handoff", "Übergabe", or asks for a new card set, feature or screen.
---

# Orchestrator

Finish large tasks with a small main context, and make each one resumable from one file. The handoff is the source of
truth, not the conversation.

## 0. Is it large enough?

- **Small** (a question, one file, under ~5 tool calls): just do it, without a handoff.
- **Larger**: check `.claude/handoffs/INDEX.md` first. If an `[active]` handoff has the same topic, use the `resume` skill.
- **The user wants a handoff for work already under way**: write it from what you know (step 1), with the uncommitted files,
  what's checked and what isn't, and approaches that didn't work. Then stop, unless they want you to go on.

## 1. Write the handoff first

Before reading code in depth or changing anything:

1. Create `.claude/handoffs/YYYY-MM-DD-<slug>.md` from [handoff-template.md](handoff-template.md). What you don't know is an
   open question, not a guess.
2. Add a line at the top of the list in `INDEX.md`: `- [active] YYYY-MM-DD <slug>: <one-line goal>`.

Gather only what the plan needs: the file table in `CLAUDE.md`, and `grep -n` in `GAME.md` and `Documentation/NOTES.md`. If it
needs real exploration, that is WP-0, for an `Explore` agent.

## 2. Work packages

Each has one clear result, its files and a check, and fits in about 30 tool calls. After each, two people can still play:
a rule, its text and its test belong in the same package.

Give a package to a subagent when it's self-contained and reads a lot or prints a lot. Do it yourself when it's small, needs
the nuances of the conversation, or is a decision for the user.

| Package | Agent |
|---|---|
| Find code, map a system | `Explore` |
| Compare designs | `Plan` |
| Build and test one package | `task-worker` |
| A second opinion on a diff | `general-purpose`, with the diff and not your conclusion |

Usual cuts: rules (`src/shared/`, `test/`), server (`src/rooms/`), client (`src/client/`), art (`scripts/`, `public/assets/`).

Independent packages start in **one message with several Agent calls**. They share one working tree, so:
- Packages that touch the same file run one after another. `cards.ts`, `rules.ts`, `index.ts` and `GAME.md` are the usual ones.
- Give each worker its own `TEST_PORT` in the brief (2570, 2580, 2590, …).
- Only you run `npm run smoke`: it uses a fixed port, `dist/` and `.smoke/`.

## 3. Brief through the handoff

Use [subagent-brief.md](subagent-brief.md): the handoff's path, the package, and only what the handoff doesn't say.

## 4. After each package: checkpoint

- Set its marker: `[x]` done, `[~]` partly, `[!]` blocked and why.
- Update **Next step** at the top, and add decisions with their reason.
- Check it yourself with the `verify` skill, and look at the pictures of anything visible. A worker's "tests pass" isn't enough.
- Commit the package and the handoff together and push, as `CLAUDE.md` says. Stage files by name: another worker's
  unfinished files may be in the tree.

Checkpoint **before** anything long, too. The context can end at any tool call.

## 5. Finish

1. Run the whole `verify` skill once.
2. Update `GAME.md` if the design changed, and `Documentation/NOTES.md` if the next developer needs to know something.
   What has to last goes there: nobody reads old handoffs.
3. Set `Status: done` in the handoff and `[done]` in `INDEX.md`. Commit and push.
4. Tell the user what changed, what was checked and what wasn't, and what's open.

## Keep the context small

- `GAME.md` has 800 lines, some very long. Find the part with `grep -n`, then read only that.
- `rules.ts`, `index.ts`, `foil.ts` and `deckView.ts` have over 1,300 lines each: read ranges.
- Point to code as `src/shared/rules.ts:120-180` instead of quoting it.
