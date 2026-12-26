// The game in a made-up Discord: npm run discord. The built client starts as an activity, behind a proxy like Discord's with
// its rules for what a page may do, and signs in by itself. Then a browser outside signs in to the same account through
// Discord's window. Pictures go to dist/discord/. Needs Chrome, and nothing from the real Discord.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer, request } from "node:http";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright-core";

const PORT = Number(process.env.TEST_PORT) || 2599, OUT = "dist/discord", CLIENT = `${OUT}/client`;
const ID = "1234567890", HOST = `${ID}.discordsays.com`, ACTIVITY = `http://${HOST}`;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".mp3": "audio/mpeg" };
/** What Discord sends with every page of an activity, as of December 2026, for http instead of https. */
const RULES = [
  "default-src 'self'", "script-src 'self' 'unsafe-eval' blob:", "style-src 'self' 'unsafe-inline' blob:", "img-src 'self' blob: data:", "font-src 'self' data:",
  `connect-src ${ACTIVITY}/ ws://${HOST}/ data: blob:`, "media-src 'self' blob: data:", `child-src ${ACTIVITY}/ blob:`, `worker-src ${ACTIVITY}/ blob:`,
].join("; ");
/** What Discord's app does around the game's frame. */
const APP = `<!doctype html><title>Made-up Discord</title><style>body { margin: 0; background: #313338; } iframe { border: 0; width: 100vw; height: 100vh; }</style>
<iframe src="/?instance_id=i-1&frame_id=f-1&platform=desktop"></iframe><script>
  addEventListener("message", ({ source, data: [op, message] }) => {
    const answer = (more) => source.postMessage([1, more], "*");
    if (op === 0) { answer({ cmd: "DISPATCH", evt: "READY", nonce: null, data: { v: 1, config: { cdn_host: "cdn", api_endpoint: "//discord.com/api", environment: "production" } } }); }
    if (op === 1 && message.cmd === "AUTHORIZE") { window.scopes = message.args.scope; answer({ cmd: "AUTHORIZE", nonce: message.nonce, evt: null, data: { code: "from-the-activity" } }); }
  });
</script>`;
/** Loaded into the game server: Discord's API, where every code belongs to Ana. */
const API = `const real = fetch; globalThis.fetch = async (url, init) => {
  if (!String(url).startsWith("https://discord.com/")) { return real(url, init); }
  if (String(url).endsWith("/oauth2/token")) {
    const form = new URLSearchParams(init.body), web = form.get("redirect_uri");
    const right = form.get("client_secret") === "secret" && (form.get("code") === "from-the-activity" ? !web : form.get("code") === "from-the-window" && web === "http://localhost:${PORT}/discord/callback");
    return right ? Response.json({ access_token: "token" }) : Response.json({}, { status: 400 });
  }
  return Response.json({ id: "42", username: "ana_1", global_name: "Ana" });
};`;

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/discordApi.mjs`, API);
const env = { ...process.env, VITE_ENDPOINT: `http://localhost:${PORT}`, DATABASE_URL: "", STATE_DIRECTORY: "", RAILWAY_PUBLIC_DOMAIN: "" }; // in memory, never the real database
const build = (...args) => new Promise((resolve, reject) => {
  spawn(process.execPath, ["node_modules/vite/bin/vite.js", "build", "--logLevel", "warn", ...args], { stdio: "inherit", env }).on("exit", (code) => (code ? reject(new Error("The build failed")) : resolve()));
});
// `--built` takes what the last run built
if (!process.argv.includes("--built")) { await Promise.all([build("--mode", "client", "--outDir", CLIENT), build()]); }

const server = spawn(process.execPath, ["--import", `./${OUT}/discordApi.mjs`, "dist/server/server.mjs"], {
  stdio: "inherit", env: { ...env, NODE_ENV: "development", PORT: String(PORT), DISCORD_CLIENT_ID: ID, DISCORD_CLIENT_SECRET: "secret" },
});
/** Discord's proxy, with the two URL mappings from README.md: `/server` is the game server, everything else the page. */
const mapped = (url) => url.replace(/^\/\.proxy/, "").match(/^\/server(\/.*)$/)?.[1];
const proxy = createServer((req, res) => {
  const to = mapped(req.url);
  if (to) {
    return void req.pipe(request({ port: PORT, path: to, method: req.method, headers: { ...req.headers, host: `localhost:${PORT}` } }, (back) => { res.writeHead(back.statusCode, back.headers); back.pipe(res); }).on("error", () => res.writeHead(502).end()));
  }
  if (req.url === "/favicon.ico") { return void res.writeHead(204).end(); }
  if (req.url === "/app") { return void res.writeHead(200, { "content-type": "text/html" }).end(APP); }
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)), file = join(CLIENT, path.endsWith("\\") || path.endsWith("/") ? "index.html" : path);
  if (!existsSync(file) || !statSync(file).isFile()) { return void res.writeHead(404).end(); }
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "content-security-policy": RULES }).end(readFileSync(file));
});
proxy.on("upgrade", (req, socket, head) => {
  const to = mapped(req.url);
  if (!to) { return void socket.destroy(); }
  request({ port: PORT, path: to, headers: { ...req.headers, host: `localhost:${PORT}` } }).on("upgrade", (back, other, rest) => {
    socket.write(`HTTP/1.1 101 Switching Protocols\r\n${Object.entries(back.headers).map(([name, value]) => `${name}: ${value}`).join("\r\n")}\r\n\r\n`);
    if (rest.length) { socket.write(rest); }
    if (head.length) { other.write(head); }
    socket.pipe(other).pipe(socket);
    for (const [one, two] of [[socket, other], [other, socket]]) { one.on("error", () => two.destroy()); }
  }).on("error", () => socket.destroy()).end();
});
await new Promise((resolve) => proxy.listen(0, resolve));

let browser, failed = false;
const problems = [];
const watch = (page, name) => {
  page.on("pageerror", (e) => problems.push(`${name}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && problems.push(`${name}: ${m.text()} ${m.location().url}`));
};
const until = async (what, check) => {
  for (let i = 0; i < 100; i++) { if (await check()) { return; } await new Promise((resolve) => setTimeout(resolve, 250)); }
  throw new Error(`Timed out waiting until ${what}`);
};
/** Whether this browser is logged in with Discord. */
const session = (frame) => frame.evaluate(() => { const keys = JSON.parse(localStorage.getItem("moonhold-key")); return !!keys?.session && keys.discord === true; });
try {
  await until("the server is ready", () => fetch(`http://localhost:${PORT}/health/live`).then((r) => r.ok, () => false));
  browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader", `--host-resolver-rules=MAP ${HOST}:80 127.0.0.1:${proxy.address().port}`, `--unsafely-treat-insecure-origin-as-secure=${ACTIVITY}`] });

  const app = await (await browser.newContext({ viewport: { width: 1100, height: 620 } })).newPage();
  watch(app, "activity");
  await app.goto(`${ACTIVITY}/app`);
  await until("the game's frame is there", () => app.frames().length > 1);
  const game = app.frames()[1];
  await game.waitForSelector("html[data-ready=true]", { state: "attached", timeout: 120_000 });
  await until("the activity is signed in", () => session(game));
  const scopes = await app.evaluate(() => window.scopes);
  if (String(scopes) !== "identify") { problems.push(`asked for more than the name: ${scopes}`); }
  await app.waitForTimeout(3000);
  await app.screenshot({ path: `${OUT}/activity.png` });

  const context = await browser.newContext({ viewport: { width: 1100, height: 620 } });
  // Discord's own page, where they say yes: what the server sends them to is answered here, and never asked for
  await context.route("**/discord/login?*", async (route) => {
    const { searchParams, origin } = new URL((await route.fetch({ maxRedirects: 0 })).headers().location);
    if (origin !== "https://discord.com" || searchParams.get("client_id") !== ID) { problems.push("The window doesn't go to Discord"); }
    await route.fulfill({ status: 302, headers: { location: `${searchParams.get("redirect_uri")}?${new URLSearchParams({ code: "from-the-window", state: searchParams.get("state") })}` } });
  });
  const site = createServer((req, res) => {
    if (req.url === "/favicon.ico") { return void res.writeHead(204).end(); }
    const file = join(CLIENT, new URL(req.url, "http://x").pathname.replace(/\/$/, "/index.html"));
    if (!existsSync(file)) { return void res.writeHead(404).end(); }
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
  });
  await new Promise((resolve) => site.listen(0, resolve));
  const web = await context.newPage();
  watch(web, "browser");
  await web.goto(`http://localhost:${site.address().port}/`);
  await web.waitForSelector("html[data-ready=true]", { state: "attached", timeout: 120_000 });
  await web.waitForTimeout(2500);
  await web.screenshot({ path: `${OUT}/web.png` });
  await web.mouse.click(787, 38); // "Log in" is drawn on the canvas
  await web.waitForSelector("#account .discord", { state: "visible", timeout: 10_000 });
  await web.screenshot({ path: `${OUT}/login.png` });
  await web.click("#account .discord");
  await until("the browser is signed in", () => session(web));
  await web.waitForTimeout(1500);
  await web.screenshot({ path: `${OUT}/web-after.png` });
  site.close();
  if (problems.length) { throw new Error(problems.join("\n")); }
  console.log("Discord test passed: signed in as an activity and through the window, no errors");
} catch (e) {
  console.error(`Discord test failed\n${[e.message, ...problems].join("\n")}`);
  failed = true;
} finally {
  await browser?.close();
  server.kill();
  proxy.close();
}
process.exit(failed ? 1 : 0);
