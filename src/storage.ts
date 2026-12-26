import { PrismaNeon } from "@prisma/adapter-neon";
import type { SqlDriverAdapterFactory } from "@prisma/client/runtime/client";
import { Prisma, PrismaClient } from "./generated/prisma/client.js";

// Prisma's generated client sets this for everyone, and Colyseus then takes this for a CommonJS process and can't start.
// Prisma only needs it for engine files, which this version doesn't have.
delete (globalThis as { __dirname?: string }).__dirname;

/** Postgres on neon.com. Without it everything is in memory, so development and tests start empty every time. */
const url = process.env.DATABASE_URL;
if (!url && process.env.NODE_ENV === "production") { console.warn("DATABASE_URL isn't set: nothing gets saved to the real database"); }

/** Whether what's saved is still there after a restart. */
export const saves = !!(url || process.env.STATE_DIRECTORY);

/** Opened by the first query. The live server needs neither this nor its packages. */
const local: SqlDriverAdapterFactory = {
  provider: "postgres",
  adapterName: "local",
  connect: async () => (await import("./localDatabase.js")).localDatabase(process.env.STATE_DIRECTORY),
};
const adapter = url ? new PrismaNeon({ connectionString: url, connectionTimeoutMillis: 10_000 }) : local;

/**
 * The game's own database, for what has to outlive a room or a deploy: scores, coins, unlocks.
 * Neon sleeps when nobody plays and takes a moment to wake up, so nothing gives up quickly.
 */
export const db = new PrismaClient({ adapter, transactionOptions: { maxWait: 10_000, timeout: 15_000 } });

/** The database, or a change to it that isn't through yet. */
export type Db = Prisma.TransactionClient;

/** What was saved for a player, or `undefined` the first time. */
export async function loadPlayer<T>(id: string, from: Db = db): Promise<T | undefined> {
  return (await from.player.findUnique({ where: { id } }))?.data as T | undefined;
}

export async function savePlayer(id: string, data: object, to: Db = db) {
  const json = data as Prisma.InputJsonObject;
  await to.player.upsert({ where: { id }, create: { id, data: json }, update: { data: json } });
}

/** A change that's saved all at once. */
export interface Saving {
  /** Reads and writes as part of it. Never use the other `db` within a change: it would wait for the change to end. */
  db: Db;
  /** Does this once everything is saved, for what's kept in memory too. */
  afterwards: (job: () => void) => void;
}

/** Changes that aren't through yet. */
const underWay = new Set<Promise<unknown>>();

/**
 * Saves everything `change` does, or nothing of it: when it throws, or the server stops in the middle of it, the
 * database is as it was before. Nobody else can change these players until it's through.
 */
export async function atomically<T>(players: string[], change: (saving: Saving) => T | Promise<T>): Promise<T> {
  const jobs: (() => void)[] = [];
  const work = db.$transaction(async (tx) => {
    // always in the same order, so two changes never wait for each other. It also works for players without a row yet
    for (const player of [...new Set(players)].sort()) { await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${player}::text, 0))`; }
    return change({ db: tx, afterwards: (job) => { jobs.push(job); } });
  });
  underWay.add(work);
  try {
    const result = await work;
    for (const job of jobs) { job(); }
    return result;
  } finally {
    underWay.delete(work);
  }
}

/** Waits for what's being saved right now, so a server that stops doesn't cut it off. */
export async function settled() { await Promise.allSettled(underWay); }

/** What went wrong, for the log. Prisma's own messages can quote the data, and with it player ids. */
export function whatFailed(e: unknown): string {
  // the connection to Neon fails with an event
  if (!(e instanceof Error)) { return typeof e === "string" ? e : "no connection"; }
  const { code } = e as { code?: string };
  return e.name.startsWith("Prisma") ? `${e.name} ${code ?? ""}`.trim() : e.message;
}
