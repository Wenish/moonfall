// Pictures of what players' rooms can be made of: node scripts/art/gallery/rooms.mjs <folder> [sheet]
//   floors.png, walls.png    each of them as in the game, and from above or from the front
//   colors.png               each in other colors
//   layouts.png              each wall in every floor plan
// With `sheet`, as "walls", only that one.
import { mkdirSync, rmSync } from "node:fs";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const [out = ".smoke/rooms", only = ""] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const GPU = { darwin: ["--use-angle=metal"], win32: ["--use-angle=d3d11"] }[process.platform] ?? [];
const cacheDir = `node_modules/.vite-rooms-${process.pid}`;
const server = await createServer({ configFile: false, cacheDir, optimizeDeps: { entries: ["scripts/art/gallery/rooms.html"] }, server: { port: 0, hmr: false }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader", "--enable-gpu", ...GPU] });
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
  page.on("pageerror", (err) => { failed = true; console.error("pageerror", err.message); });
  page.on("console", (msg) => { if (["error", "warning"].includes(msg.type()) && !msg.location().url.includes("favicon")) { console.error(msg.text().slice(0, 1500)); } });
  await page.goto(`http://localhost:${server.httpServer.address().port}/scripts/art/gallery/rooms.html`);
  await page.waitForSelector("html[data-ready=true]", { state: "attached", timeout: 60_000 });
  const { floors, walls, floorColors, wallColors, layouts } = await page.evaluate(() => lists);
  const sheets = {
    floors: [3, floors.flatMap((floor) => [{ layout: "studio", floor, wall: "panorama" }]).concat(floors.map((floor) => ({ layout: "studio", floor, wall: "panorama", from: "top" })))],
    walls: [3, walls.map((wall) => ({ layout: "studio", floor: "tiles", wall, wallColor: "violet" })).concat(walls.map((wall) => ({ layout: "studio", floor: "tiles", wall, wallColor: "violet", from: "wall" })))],
    colors: [5, walls.slice(1).flatMap((wall, i) => [0, 2, 5, 6, 7].map((n) => ({ layout: "studio", wall, wallColor: wallColors[n], floor: floors[i + 1], floorColor: floorColors[(n + i) % 8] })))],
    layouts: [6, walls.flatMap((wall) => layouts.map((layout) => ({ layout, wall, floor: "planks", wallColor: "ocean", from: "wall" })))],
  };
  for (const [name, [across, rooms]] of Object.entries(sheets)) {
    if (only && only !== name) { continue; }
    const shots = [];
    for (const one of rooms) { await page.evaluate((one) => room(one), one); shots.push((await page.screenshot({ type: "jpeg", quality: 88 })).toString("base64")); }
    const sheet = await browser.newPage({ viewport: { width: 1900, height: 100 } });
    await sheet.setContent(`<style>body{margin:2px;background:#000;display:grid;grid-template-columns:repeat(${across},1fr);gap:3px}img{width:100%;display:block}</style>${shots.map((shot) => `<img src="data:image/jpeg;base64,${shot}">`).join("")}`);
    await sheet.waitForTimeout(300);
    await sheet.screenshot({ path: `${out}/${name}.png`, fullPage: true });
    await sheet.close();
    console.log("Saved", `${out}/${name}.png`);
  }
} catch (err) { failed = true; console.error(err.message); } finally { await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); }
process.exit(failed ? 1 : 0);
