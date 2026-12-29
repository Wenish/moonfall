/** Looks through every model guests can be or wear, without drawing: npm run avatars:check. `npm test` runs the same checks. */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { readAvatar } from "../../src/client/avatarFile.js";
import { PAINTS } from "../../src/client/avatarRig.js";
import { CHANNELS, WARDROBE } from "../../src/shared/wardrobe.js";

const FOLDER = "public/assets/avatars/", ITEMS = "scripts/avatars/items/";
/** At most so many triangles, and KB for all together. */
const MOST: Record<string, number> = { body: 2400, hair: 3400, headwear: 2200, face: 700, top: 3600, pants: 1800, shoes: 1900, clip: 500, eyes: 900, ears: 1500, neck: 1500, back: 2400, hand: 700 };
const MOST_KB = 3000;
export const loadModel = (id: string) => { const file = gunzipSync(readFileSync(`${FOLDER}${id}.bin`)); return readAvatar(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer); };

/** What's wrong, one line for each. */
export function checkAvatars(): string[] {
  const wrong: string[] = [], scripts = new Set(readdirSync(ITEMS, { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap(({ name }) => readdirSync(ITEMS + name).filter((f) => f.endsWith(".py")).map((f) => f.slice(0, -3))));
  const ids = ["body", ...Object.keys(WARDROBE)];
  for (const id of ids) {
    const say = (what: string) => wrong.push(`${id}: ${what}`), wear = WARDROBE[id], slot = wear?.slot ?? "body";
    if (!scripts.has(id)) { say("has no script in scripts/avatars/items"); }
    if (!existsSync(`${FOLDER}${id}.bin`)) { say(`has no model: npm run avatars ${id}`); continue; }
    const model = loadModel(id);
    if (!model.meshes.full) { say("has no full mesh"); continue; }
    if (slot === "hair" && !model.meshes.hat) { say("has no mesh to go under a hat"); }
    if (slot === "headwear" && !model.fit) { say("doesn't say how it sits: `fit`"); }
    const used = new Set<string>();
    for (const [key, mesh] of Object.entries(model.meshes)) {
      if (mesh.indices.length / 3 > MOST[slot]) { say(`${key} has ${mesh.indices.length / 3} triangles, more than ${MOST[slot]}`); }
      if (mesh.indices.length === 0 && key === "full") { say("is empty"); }
      if (mesh.indices.some((i) => i >= mesh.points)) { say(`${key} has triangles without points`); }
      if (mesh.positions.some((x) => !Number.isFinite(x) || Math.abs(x) > 1.6)) { say(`${key} has points far away`); }
      for (let i = 0; i < mesh.points; i++) { const n = Math.hypot(mesh.normals[i * 3], mesh.normals[i * 3 + 1], mesh.normals[i * 3 + 2]); if (n < 0.8 || n > 1.2) { say(`${key} has a broken normal`); break; } }
      mesh.paint.forEach((paint) => used.add(PAINTS[paint]));
    }
    // what can be chosen has to be on it, and the other way round
    for (const channel of CHANNELS) {
      if (wear && used.has(channel) !== (channel in wear.colors)) { say(used.has(channel) ? `is painted with "${channel}", which nobody can choose` : `has a color "${channel}" that's nowhere on it`); }
    }
  }
  for (const file of readdirSync(FOLDER)) { if (!ids.includes(file.replace(/\.bin$/, ""))) { wrong.push(`${file} isn't in src/shared/wardrobe.ts`); } }
  const size = readdirSync(FOLDER).reduce((sum, file) => sum + statSync(FOLDER + file).size, 0) / 1024;
  if (size > MOST_KB) { wrong.push(`All together ${Math.round(size)} KB, more than ${MOST_KB}`); }
  return wrong;
}
if (process.argv[1]?.replaceAll("\\", "/").endsWith("scripts/avatars/check.ts")) {
  const only = process.argv.slice(2), wrong = checkAvatars().filter((line) => !only.length || only.some((id) => line.startsWith(`${id}:`)));
  console.log(wrong.join("\n") || "All good");
  process.exit(wrong.length ? 1 : 0);
}
