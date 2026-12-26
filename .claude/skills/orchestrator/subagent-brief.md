# Brief for a subagent

Keep it short. The handoff carries the context.

```
Handoff: .claude/handoffs/<file>.md. Do WP-<n> "<name>".
Read Goal, Constraints, Context pointers and WP-<n> there first.

Not in the handoff: <only if needed: what the user meant, an approach already ruled out>
TEST_PORT: <2570, 2580, … a different one for each worker running now>
Others working in this tree: <none, or WP-<m> on these files>
Only change the files listed in WP-<n>. If you need others, stop and report.
Done when: <the package's Check>

Write your Result into the handoff, set the marker, and return at most 15 lines: outcome, files, checks, what's open.
No diffs, no file contents. Don't commit.
```

`Explore` and `Plan` agents can't edit files. Ask them for `path:line: what it means`, and put it in the handoff yourself.
