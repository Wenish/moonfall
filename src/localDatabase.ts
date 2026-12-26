import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PrismaPGlite } from "pglite-prisma-adapter";

const MIGRATIONS = "prisma/migrations";

/**
 * A real Postgres inside this process, for development and tests. It's in memory, or in a folder when there's one, and
 * brings itself up to date with the same migrations as the real database.
 */
export async function openLocal(folder?: string): Promise<PGlite> {
  const pg = await PGlite.create(folder ? join(folder, "postgres") : "memory://");
  await pg.exec("CREATE TABLE IF NOT EXISTS _local_migrations (name TEXT PRIMARY KEY)");
  const done = new Set((await pg.query<{ name: string }>("SELECT name FROM _local_migrations")).rows.map(({ name }) => name));
  for (const name of readdirSync(MIGRATIONS).sort()) {
    const file = join(MIGRATIONS, name, "migration.sql");
    if (done.has(name) || !existsSync(file)) { continue; }
    await pg.transaction(async (tx) => {
      await tx.exec(readFileSync(file, "utf8"));
      await tx.query("INSERT INTO _local_migrations VALUES ($1)", [name]);
    });
  }
  return pg;
}

export const localDatabase = async (folder?: string) => new PrismaPGlite(await openLocal(folder)).connect();
