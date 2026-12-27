// Pictures of furniture being unpacked: node scripts/art/gallery/parcels.mjs <out.png> [ids] [seconds] [width] [height]
//   a row for each piece, as "sofa,bed" (all without it), and a column for each of the seconds, as "0.9,1.4,3". Space opens the parcel at 1 second
//   With CALM=1, as for people whose system asks for less motion
import { rmSync } from "node:fs";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const [out = ".smoke/parcels.png", wanted = "", at = "0.9,1.45,1.8,2.2,3.9", width = "640", height = "400"] = process.argv.slice(2);
const GPU = { darwin: ["--use-angle=metal"], win32: ["--use-angle=d3d11"] }[process.platform] ?? [];
const cacheDir = `node_modules/.vite-parcels-${process.pid}`, times = at.split(",").map(Number);
const server = await createServer({ configFile: false, cacheDir, server: { port: 0, hmr: false }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader", "--enable-gpu", ...GPU] });
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width: Number(width), height: Number(height) } });
  if (process.env.CALM) { await page.emulateMedia({ reducedMotion: "reduce" }); }
  page.on("pageerror", (err) => { failed = true; console.error("pageerror", err.message); });
  page.on("console", (msg) => { if (["error", "warning"].includes(msg.type()) && !msg.location().url.includes("favicon")) { console.error(msg.text().slice(0, 1500)); } });
  await page.goto(`http://localhost:${server.httpServer.address().port}/scripts/art/gallery/index.html?view=parcel&after=0`);
  await page.waitForSelector("html[data-ready=true]", { state: "attached", timeout: 60_000 });
  const ids = wanted ? wanted.split(",") : await page.evaluate(async () => Object.keys((await import("/src/shared/furniture.ts")).FURNITURE)), shots = [];
  for (const id of ids) {
    await page.evaluate((id) => { app.ticker.stop(); unpack(id); }, id);
    for (const [i, time] of times.entries()) {
      await page.evaluate((seconds) => { forward(seconds); app.render(); }, time - (times[i - 1] ?? 0));
      shots.push((await page.screenshot({ type: "jpeg", quality: 88 })).toString("base64"));
    }
  }
  const small = Math.min(Number(width), Math.floor(1900 / times.length)), sheet = await browser.newPage({ viewport: { width: small * times.length + (times.length - 1) * 4, height: 100 } });
  await sheet.setContent(`<style>body{margin:0;background:#000;display:grid;grid-template-columns:repeat(${times.length},1fr);gap:4px}img{width:100%;display:block}</style>${shots.map((shot) => `<img src="data:image/jpeg;base64,${shot}">`).join("")}`);
  await sheet.waitForTimeout(300);
  await sheet.screenshot({ path: out, fullPage: true });
  console.log("Saved", out);
} catch (err) { failed = true; console.error(err.message); } finally { await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); }
process.exit(failed ? 1 : 0);
