// Pictures of guests and what they wear: node scripts/art/gallery/avatars.mjs <out.png> <what> [options]
//   golden            the two reference characters from all sides, in every light, and in the game's size
//   slot <slot> [ids] everything for one slot, worn, from the front, the side and behind
//   looks <text>…     looks as `packLook` writes them, each from all sides
//   poses [look]      standing, walking, sitting and all emotes
//   random <n> [seed] so many outfits put together by chance, the same for the same seed
//   pairs <slot> <slot> [turn] [pose]  everything for one slot with everything for the other
// More than one sheet at once: put `--` between them. They share one browser.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const jobs = process.argv.slice(2).join("\0").split("\0--\0").map((job) => job.split("\0"));
if (!jobs[0][0]) { console.error("Say where to save it, and what"); process.exit(1); }
const GPU = { darwin: ["--use-angle=metal"], win32: ["--use-angle=d3d11"] }[process.platform] ?? [];
const server = await createServer({ configFile: false, cacheDir: "node_modules/.vite-avatars", optimizeDeps: { entries: ["scripts/art/gallery/avatars.html"] }, server: { port: 0, hmr: false }, logLevel: "error" });
await server.listen();
const { STARTERS, randomLook, packLook } = await server.ssrLoadModule("/src/shared/look.ts");
const { WARDROBE, wearFor } = await server.ssrLoadModule("/src/shared/wardrobe.ts");
const { EMOTES } = await server.ssrLoadModule("/src/shared/emotes.ts");
const { existsSync } = await import("node:fs");
const made = (id) => existsSync(`public/assets/avatars/${id}.bin`);

const [A, B] = STARTERS, all = Object.keys(WARDROBE);
const wearing = (look, ...ids) => ({ ...look, wear: { ...look.wear, ...Object.fromEntries(ids.filter(Boolean).map((id) => [WARDROBE[id].slot, { id }])) } });
const without = (look, ...slots) => ({ ...look, wear: Object.fromEntries(Object.entries(look.wear).filter(([slot]) => !slots.includes(slot))) });
const FRAME = { hair: "head", headwear: "head", face: "head", clip: "head", eyes: "head", ears: "head", neck: "body", top: "body", pants: "feet", shoes: "feet", back: "all", hand: "body" };
function plan([what, ...more]) {
  if (what === "golden") {
    const views = [[0, "neutral"], [35, "neutral"], [90, "neutral"], [180, "neutral"], [35, "showcase"], [35, "cafe"]];
    return { across: 6, size: [330, 420], shots: [A, B].flatMap((look) => [...views.map(([turn, light]) => ({ look, turn, light, text: `${light} ${turn}` })), ...[["head", 0, 4, "neutral"], ["head", 35, 8, "showcase"], ["head", 145, 20, "neutral"], ["all", 20, 40, "cafe"], ["all", 200, 40, "cafe"], ["game", 20, 40, "cafe"]].map(([frame, turn, down, light]) => ({ look, frame, turn, down, light, text: `${frame} ${light}` }))]) };
  }
  if (what === "slot") {
    const [slot, wanted] = more, ids = (wanted ? wanted.split(",") : wearFor(slot).map(({ id }) => id)).filter(made), frame = FRAME[slot];
    const base = slot === "hair" ? without(A, "clip") : slot === "headwear" ? A : slot === "face" ? without(B, "clip") : without(A, "headwear");
    return { across: 8, size: [230, 250], shots: ids.flatMap((id, i) => { const look = wearing(i % 2 && slot !== "headwear" ? { ...base, body: "feminine", skin: 0xf0a886 } : base, id); return [[25, 8, "neutral"], [90, 8, "neutral"], [180, 14, "neutral"], [25, 40, "cafe"]].map(([turn, down, light], n) => ({ look, turn, down, light, frame, text: n ? "" : id })); }) };
  }
  if (what === "looks") { return { across: 5, size: [300, 380], shots: more.flatMap((look) => [0, 35, 90, 180].map((turn) => ({ look, turn, light: "neutral" })).concat({ look, turn: 25, down: 40, light: "cafe" })) }; }
  if (what === "poses") {
    const looks = more.length ? more : [packLook(A), packLook(B)], poses = [["stand", {}], ["walk 1", { gait: 1, stride: 1.57 }], ["walk 2", { gait: 1, stride: 3.14 }], ["walk 3", { gait: 1, stride: 4.71 }], ["sit", { sit: 1 }], ["hold", { hold: 1 }], ["drink", { hand: { x: 0.05, y: 0.55, z: 0.24 }, reach: 1 }], ...Object.keys(EMOTES).map((emote) => [emote, { emote, since: 0.9 }])];
    return { across: poses.length, size: [180, 270], shots: looks.flatMap((look) => [25, 110].flatMap((turn) => poses.map(([text, pose]) => ({ look, turn, down: 15, pose, text, light: "neutral", frame: "wide" })))) };
  }
  if (what === "random") {
    let state = Number(more[1] ?? 1) * 7919 + 13; const random = () => { state = (state * 48271) % 2147483647; return state / 2147483647; };
    const owned = all.filter(made), across = 14, looks = Array.from({ length: Number(more[0] ?? 50) }, () => randomLook(owned, random));
    looks.forEach((look) => { for (const [slot, worn] of Object.entries(look.wear)) { if (!made(worn.id)) { delete look.wear[slot]; } } });
    const poses = [{}, { gait: 1, stride: 1.57 }, { sit: 1 }, { emote: "dance", since: 1.3 }, { gait: 1, stride: 3.6 }, { emote: "cheer", since: 0.8 }];
    if (more[2]) { writeFileSync(more[2], looks.map(packLook).join("\n")); }
    return { across, size: [138, 205], shots: looks.map((look, i) => ({ look, turn: [25, -40, 150, 80, 205][i % 5], down: 22, light: "neutral", pose: poses[i % poses.length], frame: "wide", text: String(i + 1) })) };
  }
  if (what === "pairs") {
    const [one, two, turn = "30", pose = "{}"] = more, rows = wearFor(one).filter(({ id }) => made(id)), columns = wearFor(two).filter(({ id }) => made(id)), frame = FRAME[one] === FRAME[two] ? FRAME[one] : "all";
    return { across: columns.length, size: [Math.min(190, Math.floor(1900 / columns.length)), Math.min(190, Math.floor(1900 / columns.length))], shots: rows.flatMap((a, i) => columns.map((b) => ({ look: wearing(i % 2 ? { ...A, body: "feminine", skin: 0xf0a886 } : A, a.id, b.id), turn: Number(turn), down: 14, light: "neutral", frame, pose: JSON.parse(pose), text: i ? "" : b.id.replace(/^[^-]*-/, "") }))) };
  }
  throw new Error(`I can't draw "${what}"`);
}

const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader", "--enable-gpu", ...GPU] });
let failed = false;
try {
  await Promise.all(jobs.map(async ([out, ...what]) => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
    page.on("pageerror", (err) => { failed = true; console.error("pageerror", err.message); });
    page.on("console", (msg) => { if (["error", "warning"].includes(msg.type()) && !msg.location().url.includes("favicon")) { console.error(msg.text().slice(0, 1200)); } });
    await page.goto(`http://localhost:${server.httpServer.address().port}/scripts/art/gallery/avatars.html`);
    await page.waitForSelector("html[data-ready=true]", { state: "attached", timeout: 60_000 });
    const { shots, across, size } = plan(what), [width, height] = await page.evaluate(([shots, across, size]) => sheet(shots, across, size), [shots, across, size]);
    await page.setViewportSize({ width, height });
    mkdirSync(dirname(out), { recursive: true });
    await page.screenshot({ path: out });
    console.log("Saved", out, `${width}×${height}`);
    await page.close();
  }));
} catch (err) { failed = true; console.error(err.message); } finally { await browser.close(); await server.close(); }
process.exit(failed ? 1 : 0);
