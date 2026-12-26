// Copies players, accounts, logins and the cashier's stock from the game.db of before Prisma into the database of
// DATABASE_URL: npm run db:import <path to game.db>. Run it with the server stopped.
// Nothing gets replaced: what's in both stays as it is in the new one, so running it twice does no harm.
import { existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { db } from "../../src/storage.js";

const [file] = process.argv.slice(2);
if (!file || !existsSync(file)) { console.error("Usage: npm run db:import <path to game.db>"); process.exit(1); }
if (!process.env.DATABASE_URL) { console.error("DATABASE_URL isn't set, so there's nowhere to copy it to"); process.exit(1); }

const old = new DatabaseSync(file, { readOnly: true });
/** Large tables go in parts. */
async function copy(table: string, order: string, add: (rows: any[]) => Promise<{ count: number }>) {
  const rows = old.prepare(`SELECT * FROM ${table} ORDER BY ${order}`).all();
  let added = 0;
  for (let i = 0; i < rows.length; i += 500) { added += (await add(rows.slice(i, i + 500))).count; }
  console.log(`${table}: ${rows.length} in the file, ${added} copied`);
}
await copy("players", "id", (rows) => db.player.createMany({ data: rows.map(({ id, data }) => ({ id, data: JSON.parse(data) })), skipDuplicates: true }));
await copy("accounts", "key", (rows) => db.account.createMany({ data: rows, skipDuplicates: true }));
// in the order of the logins: an account stays logged in on its latest browsers
await copy("sessions", "rowid", (rows) => db.session.createMany({ data: rows, skipDuplicates: true }));
await copy("stock", "card", (rows) => db.stock.createMany({ data: rows, skipDuplicates: true }));
old.close();
await db.$disconnect();
