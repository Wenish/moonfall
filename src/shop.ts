import { isCard } from "./shared/collection.js";
import { newCopy, readWare, wareKey } from "./shared/grading.js";
import { atomically, whatFailed, type Saving } from "./storage.js";

/**
 * The single cards the cashier has: what players sold, less what others bought. Every café floor shares it.
 * They're counted by `wareKey`, which is also what the table's "card" column holds.
 */
export const stock = new Map<string, number>();

/** Puts copies of a kind on the shelf, or takes them off. Returns false, with nothing changed, when there aren't enough. */
export async function restock({ db, afterwards }: Saving, key: string, by: number): Promise<boolean> {
  if (by < 0) {
    const { count } = await db.stock.updateMany({ where: { card: key, count: { gte: -by } }, data: { count: { increment: by } } });
    if (!count) { return false; }
  } else {
    await db.stock.upsert({ where: { card: key }, create: { card: key, count: by }, update: { count: { increment: by } } });
  }
  afterwards(() => {
    const count = (stock.get(key) ?? 0) + by;
    if (count > 0) { stock.set(key, count); } else { stock.delete(key); }
  });
  return true;
}

/** Reads what was saved. Cards sold before there were grades get their condition now. */
export async function loadStock() {
  const rows = await atomically(["stock"], async (saving) => {
    const { stock: table } = saving.db;
    const old = (await table.findMany({ where: { count: { gt: 0 } } })).filter((row) => isCard(row.card));
    for (const { card, count } of old) {
      for (let i = 0; i < count; i++) { await restock(saving, wareKey(card, newCopy(Math.random)), 1); }
      await table.update({ where: { card }, data: { count: 0 } });
    }
    return table.findMany({ where: { count: { gt: 0 } } });
  });
  stock.clear();
  for (const { card, count } of rows) { if (isCard(readWare(card)?.card)) { stock.set(card, count); } }
}

/** Tries again until it works, `pause` ms apart. */
export async function keepTrying(job: () => Promise<void>, pause = 3000) {
  for (;;) {
    try { return await job(); } catch (e) { console.error("start:", whatFailed(e)); }
    await new Promise((resolve) => setTimeout(resolve, pause));
  }
}

/** The shelf is filled once this is through, and so the database was there. Until then nobody gets into the café. */
export const opened = keepTrying(loadStock);
