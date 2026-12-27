import { writeSync } from "node:fs";
import { placePiece } from "../src/homes.js";
import { updateProfile } from "../src/profiles.js";
import { db } from "../src/storage.js";

/*
 * Run by homes.test.ts in a process of its own: "ana" puts her chair into her room "den", and the process gets killed where the
 * argument says. "between" is after the room is written and before her inventory is. See crash.ts.
 */
const when = process.argv[2];
const die = (where: string) => { writeSync(1, where); process.kill(process.pid, "SIGKILL"); for (;;) { /* until it's there */ } };
if (when === "between") {
  const real = db.$transaction.bind(db) as any;
  (db as any).$transaction = (job: (tx: any) => unknown) => real((tx: any) => job(new Proxy(tx, {
    get: (target, key) => key !== "player" ? target[key] : { findUnique: (query: unknown) => target.player.findUnique(query), upsert: () => die("between") },
  })));
}
await updateProfile("ana", (profile, saving) => placePiece(saving, "ana", profile, "den", { kind: "chair", x: 3, z: 3, turn: 0 }));
die("after");
