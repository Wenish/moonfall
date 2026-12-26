---
name: resume
description: Go on with interrupted work from a handoff in .claude/handoffs/. Use when the user says "weiter", "mach weiter", "continue", "resume", "wo waren wir", "where were we", names a handoff, or when INDEX.md lists an active handoff that matches the request.
argument-hint: "[handoff slug or path]"
---

# Resume from a handoff

Get the context from the handoff. Don't explore the code again.

1. Open `.claude/handoffs/INDEX.md` and take the handoff in `$ARGUMENTS`, or the only `[active]` one. If several are active and
   it's unclear which, ask. If none is, say so and show `git log --oneline -5` and `git status --short` instead.
2. Read that handoff completely.
3. Check that it's still true:
   - `git status --short` and `git log --oneline -5`
   - `git diff --stat -- <files>` for packages marked `[ ]` or `[~]`: is there work nobody wrote down?
   - Note differences under the package first. Uncommitted changes you can't place may be the user's or another session's:
     leave them alone and ask.
4. Read only the context pointers the **next** package needs.
5. Tell the user in 2 or 3 lines where it stands and what comes next.
6. Go on with the `orchestrator` skill from step 2, at the handoff's **Next step**.
