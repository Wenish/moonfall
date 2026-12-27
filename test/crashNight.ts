import { writeSync } from "node:fs";
import { openNight, saveNight } from "../src/nights.js";
import { endFight } from "../src/shared/night.js";
import { db } from "../src/storage.js";

/*
 * Run by NightRoom.test.ts in a process of its own: "ana" wins the fight she's in, and the process gets killed where the argument
 * says. "between" is after the run is written and before her coins are. See crash.ts.
 */
const when = process.argv[2];
const die = (where: string) => { writeSync(1, where); process.kill(process.pid, "SIGKILL"); for (;;) { /* until it's there */ } };
const { run, step } = await openNight("ana", "");
if (when === "between") {
  const real = db.$transaction.bind(db) as any;
  (db as any).$transaction = (job: (tx: any) => unknown) => real((tx: any) => job(new Proxy(tx, {
    get: (target, key) => key !== "player" ? target[key] : { findUnique: (query: unknown) => target.player.findUnique(query), upsert: () => die("between") },
  })));
}
await saveNight([{ player: "ana", step }], "Ana", run, [endFight(run, true, 2)]);
die("after");
