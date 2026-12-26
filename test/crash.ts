import { writeSync } from "node:fs";
import { swapCards } from "../src/profiles.js";
import { db } from "../src/storage.js";

/*
 * Run by trading.test.ts in a process of its own: swaps cards between "ana" and "ben", and gets killed where the
 * argument says. "between" is after Ana's cards are written and before Ben's are. It prints where it is right before,
 * because Windows doesn't tell a killed process from one that failed.
 */
const when = process.argv[2];
const die = (where: string) => { writeSync(1, where); process.kill(process.pid, "SIGKILL"); for (;;) { /* until it's there */ } };
if (when === "between") {
  const real = db.$transaction.bind(db) as any;
  (db as any).$transaction = (job: (tx: any) => unknown) => real((tx: any) => job(new Proxy(tx, {
    get: (target, key) => key !== "player" ? target[key] : {
      findUnique: (query: unknown) => target.player.findUnique(query),
      upsert: async (query: unknown) => { await target.player.upsert(query); die("between"); },
    },
  })));
}
await swapCards([{ player: "ana", gives: [{ card: "cindra-m1", id: 1 }] }, { player: "ben", gives: [{ card: "vitrix-m1", id: 1 }, { card: "vitrix-m1", id: 2 }] }]);
die("after");
