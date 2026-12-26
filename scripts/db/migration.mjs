// Writes the SQL for what changed in prisma/schema.prisma since the last commit: npm run db:migration <name>
// It compares the two files, so it needs no database and can't touch the real one. Read what it wrote before committing.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SCHEMA = "prisma/schema.prisma";
const [name] = process.argv.slice(2);
if (!/^[a-z0-9_]+$/.test(name ?? "")) { console.error("Usage: npm run db:migration <name>, with a-z, 0-9 and _"); process.exit(1); }

const temp = mkdtempSync(join(tmpdir(), "schema-"));
try {
  let from = ["--from-empty"];
  if (execFileSync("git", ["ls-tree", "HEAD", SCHEMA], { encoding: "utf8" })) {
    const old = join(temp, "old.prisma");
    writeFileSync(old, execFileSync("git", ["show", `HEAD:${SCHEMA}`]));
    from = ["--from-schema", old];
  }
  const sql = execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "diff", ...from, "--to-schema", SCHEMA, "--script"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  if (/^-- This is an empty migration/.test(sql.trim())) { console.log("Nothing changed"); } else {
    const folder = join("prisma/migrations", `${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}_${name}`);
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "migration.sql"), sql);
    console.log(`${sql}\nSaved ${folder}`);
  }
} finally { rmSync(temp, { recursive: true, force: true }); }
