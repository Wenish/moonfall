import { chromium } from "playwright-core"; import { createServer } from "vite";
const server = await createServer({ configFile: false, cacheDir: "node_modules/.vite-avatars", server: { port: 0, hmr: false }, logLevel: "error" }); await server.listen();
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11"] }); const p = await b.newPage({ viewport: { width: 1960, height: 800 } });
await p.goto(`http://localhost:${server.httpServer.address().port}/scripts/art/gallery/avatars.html`); await p.waitForSelector("html[data-ready=true]", { state: "attached" });
await p.evaluate(async () => { const { STARTERS: [A, B] } = await import("/src/shared/look.ts");
  await sheet([[A, 25, "neutral"], [B, 25, "neutral"], [A, 25, "showcase"], [B, -25, "showcase"]].map(([look, turn, light]) => ({ look, turn, light, down: 6 })), 4, [490, 800]); });
await p.screenshot({ path: ".smoke/av/probe.png" }); await b.close(); await server.close();
