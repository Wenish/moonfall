// Pictures of the furniture for rooms: node scripts/art/gallery/furniture.mjs <folder> [ids]
//   sheet.png    each piece from the front, from its side, from behind, and with guests on it. White lines are its tiles
//   room.png     all of them on the café's floor, and room-off.png with the lamps switched off
// With `ids`, as "sofa,lift", only the sheet of these.
import { mkdirSync, rmSync } from "node:fs";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const [out = ".smoke/furniture", wanted = ""] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const GPU = { darwin: ["--use-angle=metal"], win32: ["--use-angle=d3d11"] }[process.platform] ?? [];
const cacheDir = `node_modules/.vite-furniture-${process.pid}`;
const server = await createServer({ configFile: false, cacheDir, optimizeDeps: { entries: ["scripts/art/gallery/furniture.html"] }, server: { port: 0, hmr: false }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader", "--enable-gpu", ...GPU] });
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width: 420, height: 340 } });
  page.on("pageerror", (err) => { failed = true; console.error("pageerror", err.message); });
  page.on("console", (msg) => { if (["error", "warning"].includes(msg.type()) && !msg.location().url.includes("favicon")) { console.error(msg.text().slice(0, 1500)); } });
  await page.goto(`http://localhost:${server.httpServer.address().port}/scripts/art/gallery/furniture.html`);
  await page.waitForSelector("html[data-ready=true]", { state: "attached", timeout: 60_000 });
  const ids = wanted ? wanted.split(",") : await page.evaluate(() => ids), sets = [];
  for (const id of ids) {
    const shots = [];
    for (const [turn, on, seated, tiles] of [[0, true, false, false], [1, false, false, true], [2, true, false, true], [0, false, true, true]]) {
      await page.evaluate((args) => one(...args), [id, turn, on, seated, tiles]);
      shots.push((await page.screenshot({ type: "jpeg", quality: 90 })).toString("base64"));
    }
    sets.push([id, shots]);
  }
  if (!wanted) {
    await page.setViewportSize({ width: 1672, height: 941 });
    await page.waitForTimeout(300);
    for (const [name, on] of [["room", true], ["room-off", false]]) { await page.evaluate((on) => all(on, false, 0), on); await page.screenshot({ path: `${out}/${name}.png` }); }
  }
  // two pieces in a row, up to 8 on a sheet
  for (let i = 0; i < sets.length; i += 8) {
    const sheet = await browser.newPage({ viewport: { width: 1700, height: 100 } }), name = `${out}/sheet${sets.length > 8 ? i / 8 + 1 : ""}.png`;
    await sheet.setContent(`<style>body{margin:2px;background:#000;font:600 14px sans-serif;color:#fff;display:grid;grid-template-columns:repeat(${sets.length > 3 ? 2 : 1},1fr);gap:6px}div{display:grid;grid-template-columns:repeat(4,1fr);gap:2px}img{width:100%}p{margin:2px;grid-column:1/5}</style>${sets.slice(i, i + 8).map(([id, shots]) => `<div><p>${id}</p>${shots.map((shot) => `<img src="data:image/jpeg;base64,${shot}">`).join("")}</div>`).join("")}`);
    await sheet.waitForTimeout(300);
    await sheet.screenshot({ path: name, fullPage: true });
    await sheet.close();
    console.log("Saved", name);
  }
} catch (err) { failed = true; console.error(err.message); } finally { await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); }
process.exit(failed ? 1 : 0);
