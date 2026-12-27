// Pictures of the screens of The Long Night, without a server: node scripts/art/gallery/night.mjs <folder> [form] [scene,scene...]
// `form` is wide, tall or flat (a phone upright or on its side), or all. The scenes are in `night.ts`. Each form becomes one sheet.
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const [out = ".smoke/night", form = "all", only = ""] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const FORMS = { wide: { width: 1280, height: 720, across: 3 }, tall: { width: 390, height: 844, across: 6 }, flat: { width: 844, height: 390, across: 3 } };
const cacheDir = `node_modules/.vite-night-${process.pid}`;
const server = await createServer({ configFile: false, cacheDir, optimizeDeps: { entries: ["scripts/art/gallery/night.html"] }, server: { port: 0, hmr: false }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader", "--enable-gpu", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])] });
let failed = false;
async function shoot(name) {
  const { width, height, across } = FORMS[name], page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: name === "wide" ? 1 : 2 });
  page.on("pageerror", (err) => { failed = true; console.error(name, "pageerror", err.message); });
  page.on("console", (msg) => { if (msg.type() === "error" && !msg.location().url.includes("favicon")) { console.error(name, msg.text().slice(0, 800)); } });
  await page.goto(`http://localhost:${server.httpServer.address().port}/scripts/art/gallery/night.html`);
  await page.waitForSelector("html[data-ready=true]", { state: "attached", timeout: 90_000 });
  const shots = [];
  for (const scene of only ? only.split(",") : await page.evaluate(() => window.scenes)) {
    await page.evaluate((scene) => window.stage(scene), scene);
    await page.waitForTimeout(900);
    const picture = await page.screenshot({ path: only ? join(out, `${name}-${scene}.png`) : undefined, type: "png" });
    shots.push([scene, picture.toString("base64")]);
  }
  const wide = name === "tall" ? 300 : 620;
  await page.setViewportSize({ width: across * (wide + 6) + 6, height: 400 });
  await page.setContent(`<style>body{margin:3px;background:#000;font:600 15px sans-serif;color:#fff;display:flex;flex-wrap:wrap}figure{margin:3px;width:${wide}px}img{width:100%}</style>${shots.map(([scene, shot]) => `<figure>${scene}<img src="data:image/png;base64,${shot}"></figure>`).join("")}`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(out, `${name}.png`), fullPage: true });
  console.log("Saved", join(out, `${name}.png`));
  await page.close();
}
try { await Promise.all((form === "all" ? Object.keys(FORMS) : [form]).map(shoot)); } catch (err) { failed = true; console.error(err.message); } finally { await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); }
process.exit(failed ? 1 : 0);
