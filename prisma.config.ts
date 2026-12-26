import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// `neon env pull` writes this file. Only the Prisma CLI reads it by itself: the game doesn't, so it stays in memory here.
if (existsSync(".env.local")) { process.loadEnvFile(".env.local"); }

/** What may touch the real database. `migrate dev`, `migrate reset` and `db push` can empty it, so they don't get its address. */
const safe = process.argv.some((arg) => ["deploy", "status", "resolve"].includes(arg));

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // migrations need the direct connection: Neon's pooler can't hold the lock they take
  datasource: { url: safe ? process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL : undefined },
});
