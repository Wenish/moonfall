import type { Application } from "express";
import { opened } from "./shop.js";
import { db, saves, whatFailed } from "./storage.js";

/** Neon needs a moment to wake up, but nobody should wait much longer than that for an answer. */
const TIMEOUT_MS = 5000;
/** However many ask, the database is only asked this often. */
const KEEP_MS = 5000;

/**
 * Two questions, because they have different answers when the database is away:
 * - `/health`: does everything work? Asks the database, and says 503 when it doesn't answer. For people and monitoring.
 * - `/health/live`: does this server have to be restarted? For the host, which asks all the time and restarts it on a 503.
 *   It's fine once the database was read at the start, and never asks it again: a restart wouldn't bring the database
 *   back but would end all matches, and asking all the time would never let Neon sleep.
 */
export function addHealth(app: Application, ping: () => Promise<unknown> = () => db.$queryRaw`SELECT 1`, timeout = TIMEOUT_MS) {
  let started = false;
  opened.then(() => { started = true; });

  async function ask() {
    const since = performance.now();
    let timer: NodeJS.Timeout;
    try {
      await Promise.race([ping(), new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("no answer in time")), timeout); })]);
      return { up: true, database: { status: "up", responseTime: Math.round(performance.now() - since), saves } };
    } catch (e) {
      console.error("health:", whatFailed(e)); // only here: the answer is for everyone
      return { up: false, database: { status: "down", responseTime: Math.round(performance.now() - since), saves } };
    } finally {
      clearTimeout(timer);
    }
  }
  let last: { at: number; answer: ReturnType<typeof ask> } | null = null;

  app.get("/health", async (_req, res) => {
    if (!last || performance.now() - last.at > KEEP_MS) { last = { at: performance.now(), answer: ask() }; }
    const { up, database } = await last.answer;
    res.status(up ? 200 : 503).set("Cache-Control", "no-store")
      .json({ status: up ? "ok" : "error", info: up ? { database } : {}, error: up ? {} : { database }, details: { database } });
  });

  app.get("/health/live", (_req, res) => {
    res.status(started ? 200 : 503).set("Cache-Control", "no-store").json({ status: started ? "ok" : "starting" });
  });

  /** Which commit is running here, so `.github/workflows/release.yml` publishes the client once the server fits it. */
  app.get("/health/version", (_req, res) => {
    res.set("Cache-Control", "no-store").json({ commit: process.env.RAILWAY_GIT_COMMIT_SHA ?? "" });
  });
}
