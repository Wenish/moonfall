// How much guests cost: node scripts/avatars/measure.mjs [counts…]. Fills the café's floor with so many of them, on a server of its own whose database is in memory.
// The browser draws as fast as it can, so a frame's time is what the game needs. Also works in an older checkout, to compare: it only looks for the files there are.
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { matchMaker } from "colyseus";

// whatever goes wrong, nothing is left running
process.on("unhandledRejection", (err) => { console.error(err); process.exit(1); });
const counts = process.argv.slice(2).map(Number).filter(Boolean), GPU = { darwin: ["--use-angle=metal"], win32: ["--use-angle=d3d11"] }[process.platform] ?? [];
Object.assign(process.env, { DATABASE_URL: "", STATE_DIRECTORY: "" }); // never the real one
const server = await createServer({ server: { port: 0, hmr: false }, logLevel: "error" });
await server.listen();
const url = `http://localhost:${server.httpServer.address().port}/`, dressed = existsSync("src/shared/look.ts");
const { packLook, randomLook } = dressed ? await server.ssrLoadModule("/src/shared/look.ts") : {}, { WARDROBE } = dressed ? await server.ssrLoadModule("/src/shared/wardrobe.ts") : {};
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--disable-gpu-vsync", "--disable-frame-rate-limit", "--mute-audio", ...GPU] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.addInitScript(() => {
  // counts what's drawn
  const stats = window.drawn = { calls: 0, triangles: 0 };
  for (const Gl of [WebGL2RenderingContext]) {
    for (const [name, at] of [["drawElements", 1], ["drawArrays", 2], ["drawElementsInstanced", 1], ["drawArraysInstanced", 2]]) {
      const draw = Gl.prototype[name];
      Gl.prototype[name] = function (...args) { stats.calls++; stats.triangles += (args[0] === 4 ? args[at] / 3 : 0) * (name.endsWith("Instanced") ? args.at(-1) : 1); return draw.apply(this, args); };
    }
  }
});
await page.goto(url);
await page.waitForSelector("html[data-ready=true]", { state: "attached", timeout: 60_000 });
const card = await page.evaluate(() => { const gl = document.createElement("canvas").getContext("webgl2"), info = gl.getExtension("WEBGL_debug_renderer_info"); return gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER); });
console.log(`${dressed ? "Avatars" : "The old guests"}, 1280×720, ${card}`);
const room = matchMaker.getLocalRoomById([...matchMaker.driver.rooms].find(({ name }) => name === "lobby").roomId), [first] = room.state.guests.values();
let seed = 11;
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const measure = () => page.evaluate(() => new Promise((done) => {
  const times = [], began = { ...window.drawn };
  let last = performance.now();
  const start = last, step = (now) => {
    times.push(now - last);
    last = now;
    if (now - start < 2500) { return requestAnimationFrame(step); }
    times.sort((a, b) => a - b);
    done({ ms: times.reduce((a, b) => a + b) / times.length, slow: times[Math.floor(times.length * 0.99)], calls: (window.drawn.calls - began.calls) / times.length, triangles: (window.drawn.triangles - began.triangles) / times.length });
  };
  requestAnimationFrame(step);
}));
let there = 1;
for (const count of counts.length ? counts : [1, 5, 10, 25, 50]) {
  for (; there < count; there++) {
    const one = new first.constructor(), n = there - 1;
    Object.assign(one, { name: `G${there}`, x: -3.1 + (n % 10) * 0.7, z: 0.4 + Math.floor(n / 10) * 0.75, ...(dressed && { look: packLook(randomLook(Object.keys(WARDROBE), random)) }) });
    room.state.guests.set(`crowd-${there}`, one);
  }
  await page.waitForTimeout(3000);
  const { ms, slow, calls, triangles } = await measure();
  console.log(`${String(count).padStart(3)} guests: ${ms.toFixed(2)} ms a frame, 1 in 100 over ${slow.toFixed(1)} ms, ${Math.round(calls)} draw calls, ${Math.round(triangles / 1000)}k triangles`);
}
if (dressed) {
  const looks = Array.from({ length: 40 }, () => packLook(randomLook(Object.keys(WARDROBE), random)));
  const { fresh, known } = await page.evaluate(async (looks) => {
    const { createAvatar, loadAvatar } = await import("/src/client/avatars.ts"), { readLook } = await import("/src/shared/look.ts");
    const time = async (text) => { const start = performance.now(), avatar = createAvatar(readLook(text)); await avatar.ready; const took = performance.now() - start; avatar.destroy(); return took; };
    const fresh = await time(looks[0]);
    await Promise.all(looks.flatMap((look) => Object.values(readLook(look).wear).map(({ id }) => loadAvatar(id))));
    const known = [];
    for (const look of looks.slice(1)) { known.push(await time(look)); }
    return { fresh, known: known.sort((a, b) => a - b) };
  }, looks);
  console.log(`Putting one together with its models loaded: ${known[Math.floor(known.length / 2)].toFixed(1)} ms, at most ${known.at(-1).toFixed(1)} ms. A new look, some models still to load: ${fresh.toFixed(0)} ms`);
}
await browser.close();
await server.close();
process.exit(0);
