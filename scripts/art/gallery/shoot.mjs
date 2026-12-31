// Takes pictures in the art review room: node scripts/art/gallery/shoot.mjs <out.png> "<query>" [width] [height]
import { chromium } from "playwright-core";
import { createServer } from "vite";

const BROWSER = { channel: "chrome" };
const GPU = { darwin: ["--use-angle=metal"], win32: ["--use-angle=d3d11"] }[process.platform] ?? []; // without it the processor draws, too slowly to ever get ready
const shots = [];
for (let i = 2; i < process.argv.length; i += 4) { shots.push(process.argv.slice(i, i + 4)); }

const server = await createServer({ configFile: false, cacheDir: process.env.VITE_CACHE, server: { port: 0, hmr: false }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ ...BROWSER, args: ["--enable-unsafe-swiftshader", "--enable-gpu", ...GPU] });
let failed = false;
try {
  const take = async ([out, query, width = 1672, height = 941]) => {
    const page = await browser.newPage({ viewport: { width: Number(width), height: Number(height) } });
    // a page that broke won't get ready: don't wait for it
    let broken; const breaks = new Promise((_, reject) => { broken = reject; }); breaks.catch(() => {});
    page.on("pageerror", (err) => { failed = true; console.error("pageerror", err.message); broken(err); });
    page.on("console", (msg) => { if (msg.type() === "error" || msg.type() === "warning") { console.error(msg.type(), msg.text().slice(0, 1500)); } });
    await page.goto(`http://localhost:${server.httpServer.address().port}/scripts/art/gallery/index.html?${query}`);
    await Promise.race([page.waitForSelector("html[data-ready=true]", { state: "attached", timeout: 60_000 }), breaks]);
    await page.screenshot({ path: out });
    console.log("Saved", out);
    await page.close();
  };
  for (let i = 0; i < shots.length; i += 3) { await Promise.all(shots.slice(i, i + 3).map(take)); }
} catch (err) { failed = true; console.error(err.message); } finally {
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
