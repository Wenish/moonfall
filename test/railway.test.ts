import assert from "assert";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import railway from "../.railway/railway.js";

/** Railway deploys only when a file in `watchPatterns` changed: what isn't in there never gets to the players. */
describe("railway", () => {
  const [server] = (railway as any)({}).resources;
  const patterns: string[] = server.build.watchPatterns;
  /** `*` is anything in one folder, `**` anything below it. */
  const rules = patterns.map((p) => new RegExp("^" + p.replace(/[.+()[\]{}^$|?\\]/g, "\\$&").replace(/\*+/g, (stars) => stars === "*" ? "[^/]*" : ".*") + "$"));
  const deploys = (file: string) => rules.some((rule) => rule.test("/" + file));

  /** Every file of ours that the server imports, from its first one on. */
  function serverFiles() {
    const found = new Set<string>(), open = ["src/app.config.ts"];
    while (open.length) {
      const file = open.pop()!;
      if (found.has(file)) continue;
      found.add(file);
      for (const { fileName } of ts.preProcessFile(readFileSync(file, "utf8")).importedFiles) {
        if (!fileName.startsWith(".")) continue;
        const to = path.posix.join(path.posix.dirname(file), fileName), source = [to.replace(/\.js$/, ".ts"), `${to}.ts`, to].find((f) => existsSync(f));
        assert.ok(source, `${file} imports ${fileName}, which isn't there`);
        // Prisma makes these from prisma/schema.prisma, and they aren't in the repo
        if (!source.startsWith("src/generated/")) open.push(source);
      }
    }
    return [...found];
  }

  it("deploys when a file of the server changes", () => {
    const files = serverFiles();
    assert.ok(files.includes("src/rooms/LobbyRoom.ts") && files.includes("src/shared/rules.ts"), "found what the server imports");
    const built = ["package.json", "package-lock.json", "tsconfig.json", "vite.config.ts", "prisma.config.ts", "prisma/schema.prisma",
      ...readdirSync("prisma/migrations").filter((name) => !name.includes(".")).map((name) => `prisma/migrations/${name}/migration.sql`)];
    assert.deepStrictEqual([...files, ...built].filter((file) => !deploys(file)), [], "add these to watchPatterns in .railway/railway.ts");
  });

  it("doesn't deploy, and end the matches, for the client, art, texts and tests", () => {
    const others = [...readdirSync("src/client").map((name) => `src/client/${name}`), "public/assets/x.glb", "index.html", "README.md", "GAME.md",
      ".env.client", ".github/workflows/ci.yml", "test/rules.test.ts", "scripts/balance.ts"];
    assert.deepStrictEqual(others.filter(deploys), []);
  });
});
