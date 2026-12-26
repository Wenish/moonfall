---
name: verify
description: Check the project with short output - typecheck, all tests at the same time, and the smoke test with its screenshot. Use after code changes, before a commit or before saying something is done, and when the user asks to "test", "check", "verify", "prüfen" or "testen".
argument-hint: "[quick|all]"
---

# Verify

`quick` is without the smoke test, for in between. `all` (the default) is needed before a commit that changes code.
If `node_modules` is missing, run `pnpm install --frozen-lockfile` first.

Run this in Bash from the repo's folder. It takes under a minute instead of two, because each test file that starts a server
gets a process and a port of its own. For `quick`, leave out the `smoke` line.

```bash
L=$(mktemp -d); P=${TEST_PORT:-2570}
t() { n=$1; shift; "$@" >"$L/$n.log" 2>&1; echo "$n: exit $? $(grep -hE '[0-9]+ (passing|failing)' "$L/$n.log" | tr -s ' \n' ' ')"; }
m() { node node_modules/mocha/bin/mocha.js -r tsx "$@" --exit --timeout 15000; }
t typecheck pnpm typecheck &
t pure m $(grep -LE 'from "\./server' test/*.test.ts) &
for f in $(grep -lE 'from "\./server' test/*.test.ts); do P=$((P+1)); TEST_PORT=$P t "$(basename "$f" .test.ts)" m "$f" & done
t smoke pnpm smoke &
wait; echo "logs: $L"
```

Every line must say `exit 0`. Then look at `.smoke/screenshot.png`: does it look right, and does it fit the art direction?

One test: `node node_modules/mocha/bin/mocha.js -r tsx test/rules.test.ts --exit -g "<part of its name>"`

More, depending on the change:
- Creatures: `pnpm creatures:check`, and look at the renders.
- Tricks and Gear: `node scripts/art/gallery/spells.mjs <out.png> <ids>`, and look at it.
- Costs, Power or effects of cards: `scripts/balance.ts`, in the background (see `Documentation/NOTES.md`).

## When something fails

1. Look only at that part: `sed -n '/failing/,$p' "$L/<name>.log" | head -40`, or `tail -20` for typecheck and smoke.
2. Compare it with the known failures under "Testing" in `Documentation/NOTES.md`. Anything else comes from the change until
   shown otherwise.
3. Fix the cause. Never skip, delete or weaken a test to get to green. If the test is wrong, say why.

## Report

One line for each part, e.g. `typecheck ok · tests 185 passing · smoke ok, screenshot looked at`. Name what failed, also known
failures, and what didn't run.
