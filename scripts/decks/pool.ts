import { fork } from "node:child_process";
import { fileURLToPath } from "node:url";
import type { Job, Play } from "./play.js";

/** Matches a worker gets at once: few enough that all of them finish at about the same time. */
const PORTION = 8;

/**
 * Plays matches on several cores. Which worker plays what makes no difference: each match has its own seed, and results come back in order.
 * They're processes with little room for young objects, because that plays a quarter more matches than threads do: memory is what's slow here.
 */
export function openPool(size: number): { play: Play; close: () => void } {
  const workers = Array.from({ length: size }, () => {
    const child = fork(fileURLToPath(new URL("./worker.ts", import.meta.url)), { execArgv: ["--import", "tsx", "--max-semi-space-size=1"], stdio: ["ignore", "ignore", "pipe", "ipc"] });
    const worker = { child, said: "" };
    child.stderr.on("data", (text) => { worker.said += text; });
    return worker;
  });
  const play: Play = (jobs) => new Promise((resolve, reject) => {
    const results = Array<number>(jobs.length);
    let next = 0, open = 0;
    const end = (error?: Error) => {
      for (const { child } of workers) { for (const event of ["message", "error", "close"]) { child.removeAllListeners(event); } }
      if (error) { reject(error); } else { resolve(results); }
    };
    const give = (worker: (typeof workers)[number]) => {
      if (next >= jobs.length) { return; }
      worker.child.send({ id: next, jobs: jobs.slice(next, next + PORTION) });
      next += PORTION;
      open++;
    };
    if (jobs.length === 0) { resolve([]); return; }
    for (const worker of workers) {
      worker.child.on("message", ({ id, results: part }: { id: number; results: number[] }) => {
        part.forEach((result, i) => { results[id + i] = result; });
        open--;
        give(worker);
        if (open === 0) { end(); }
      });
      worker.child.on("error", end);
      worker.child.on("close", (code) => end(new Error(`A worker stopped with code ${code}: ${worker.said.trim()}`)));
      give(worker);
    }
  });
  return { play, close: () => { for (const { child } of workers) { child.kill(); } } };
}
