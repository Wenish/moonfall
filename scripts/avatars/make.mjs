// Makes what guests are and wear: npm run avatars [<slot/id> or <slot> …], or without a name all of it. `-- --jobs 8` for more side by side.
//   items/<slot>/<id>.py   what it is, from the shapes in kit/
//   build.py               meshes it, in Blender without a window
//   public/assets/avatars/<id>.bin
// BLENDER is the program (5.0 or later: it brings openvdb and numpy).
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";

const places = { darwin: ["/Applications/Blender.app/Contents/MacOS/Blender"], win32: ["5.2", "5.1", "5.0"].map((v) => `C:/Program Files/Blender Foundation/Blender ${v}/blender.exe`) }[process.platform] ?? [];
const BLENDER = process.env.BLENDER ?? places.find(existsSync) ?? "blender", ITEMS = "scripts/avatars/items";
const again = process.argv.includes("--all"), args = process.argv.slice(2).filter((a) => a !== "--all"), option = (name, otherwise) => { const i = args.indexOf(name); return i < 0 ? otherwise : args.splice(i, 2)[1]; };
const jobs = Number(option("--jobs", String(Math.max(2, Math.floor(cpus().length / 3))))), out = option("--out", "public/assets/avatars");
const all = readdirSync(ITEMS, { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap(({ name }) => readdirSync(`${ITEMS}/${name}`).filter((f) => f.endsWith(".py") && !f.startsWith("_")).map((f) => `${name}/${f.slice(0, -3)}`));
const wanted = args.length ? all.filter((name) => args.some((a) => a === name || name.startsWith(`${a}/`) || name.endsWith(`/${a}`))) : all;
if (!wanted.length) { console.error(`Nothing is called ${args.join(", ")}`); process.exit(1); }
mkdirSync(out, { recursive: true });
let failed = false;
const made = {};
// what hasn't changed since it was made here is left alone. `--all` makes it anyway
const NOTES = "node_modules/.cache/avatars.json", read = (file) => readFileSync(file, "utf8"), notes = existsSync(NOTES) ? JSON.parse(read(NOTES)) : {};
const kit = [...readdirSync("scripts/avatars/kit").filter((f) => f.endsWith(".py")).map((f) => `scripts/avatars/kit/${f}`), "scripts/avatars/build.py"].map(read).join("");
const shared = (slot) => (existsSync(`${ITEMS}/${slot}/_shared.py`) ? read(`${ITEMS}/${slot}/_shared.py`) : "");
const print = (name) => createHash("sha256").update(kit).update(read(`${ITEMS}/${name}.py`)).update(shared(name.split("/")[0])).digest("hex").slice(0, 16);
const queue = wanted.filter((name) => again || notes[`${out}/${name}`] !== print(name) || !existsSync(`${out}/${name.split("/")[1]}.bin`));
if (queue.length < wanted.length) { console.log(`${wanted.length - queue.length} haven't changed`); }
await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => {
  while (queue.length) {
    const some = queue.splice(0, Math.max(1, Math.floor(queue.length / jobs / 2)));
    await new Promise((done) => {
      const child = spawn(BLENDER, ["-b", "--factory-startup", "--python-exit-code", "1", "-P", "scripts/avatars/build.py", "--", out, ...some], { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, OPENBLAS_NUM_THREADS: "1" } });
      let text = "", errors = "";
      child.stdout.on("data", (d) => { text += d; }); child.stderr.on("data", (d) => { errors += d; });
      child.on("error", (e) => { failed = true; console.error(`${BLENDER}: ${e.message}`); done(); });
      child.on("exit", (code) => {
        const said = text.split("\n").filter((l) => l.startsWith("MADE")).join("\n");
        if (said) { console.log(said); }
        for (const name of some) { if (text.includes(`TIME ${name} `)) { made[`${out}/${name}`] = print(name); } }
        if (code !== 0) { failed = true; console.error(text.includes("FAILED") ? text.slice(text.indexOf("FAILED")) : (text + errors).slice(-3000)); }
        done();
      });
    });
  }
}));
mkdirSync("node_modules/.cache", { recursive: true });
// others can have made something meanwhile
writeFileSync(NOTES, JSON.stringify({ ...(existsSync(NOTES) ? JSON.parse(read(NOTES)) : {}), ...made }));
process.exit(failed ? 1 : 0);
