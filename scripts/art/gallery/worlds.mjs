// The worlds behind rare cards by themselves, to check that their shaders work and what they look like: node scripts/art/gallery/worlds.mjs <out.png> <id…>
// A gray figure stands where the painting would.
import { chromium } from "playwright-core";
import { createServer } from "vite";

const [out, ...ids] = process.argv.slice(2), GPU = { darwin: ["--use-angle=metal"], win32: ["--use-angle=d3d11"] }[process.platform] ?? [];
const server = await createServer({ configFile: false, cacheDir: process.env.VITE_CACHE, server: { port: 0, hmr: false }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", ...GPU] }), across = Math.min(ids.length, 8), page = await browser.newPage({ viewport: { width: across * 240, height: Math.ceil(ids.length / across) * 333 } });
await page.goto(`http://localhost:${server.httpServer.address().port}/scripts/art/gallery/worlds.html`);
const wrong = await page.evaluate(async ({ ids, across }) => {
  const { createFoil } = await import("/src/client/foil.ts"), { Texture } = await import("/node_modules/.vite/deps/pixi__js.js").catch(() => import("pixi.js")), wrong = [];
  const canvas = document.body.appendChild(Object.assign(document.createElement("canvas"), { width: innerWidth, height: innerHeight })), gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, premultipliedAlpha: true });
  const texture = (unit, draw) => { const c = Object.assign(document.createElement("canvas"), { width: 256, height: 256 }); draw(c.getContext("2d")); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); };
  texture(0, (g) => { g.fillStyle = "#667"; g.beginPath(); g.ellipse(128, 70, 26, 32, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(128, 190, 52, 90, 0, 0, 7); g.fill(); });
  texture(1, (g) => { g.fillStyle = "#777"; g.fillRect(0, 0, 256, 256); }); texture(2, (g) => { g.fillStyle = "#1a1430"; g.fillRect(0, 0, 256, 256); }); texture(3, () => {}); texture(4, () => {});
  const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-150, -208, 150, -208, -150, 208, 150, 208]), gl.STATIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  ids.forEach((id, i) => {
    const white = Texture.WHITE, foil = createFoil(id, { figure: white, depth: white, back: white }, white, white), { vertex, fragment } = (foil.shader ?? foil).glProgram, program = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { wrong.push(`${id}: ${gl.getShaderInfoLog(s).slice(0, 600)}`); } gl.attachShader(program, s); }
    gl.bindAttribLocation(program, 0, "aPosition"); gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { return; }
    gl.useProgram(program); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); const at = (name) => gl.getUniformLocation(program, name), one = [1, 0, 0, 0, 1, 0, 0, 0, 1], w = innerWidth, h = innerHeight, x = (i % across) * 240 + 120, y = Math.floor(i / across) * 333 + 166;
    gl.uniformMatrix3fv(at("uProjectionMatrix"), false, [2 / w, 0, 0, 0, -2 / h, 0, -1, 1, 1]); gl.uniformMatrix3fv(at("uWorldTransformMatrix"), false, one); gl.uniformMatrix3fv(at("uTransformMatrix"), false, [0.78, 0, 0, 0, 0.78, 0, x, y, 1]); gl.uniform4f(at("uWorldColorAlpha"), 1, 1, 1, 1); gl.uniform4f(at("uColor"), 1, 1, 1, 1); gl.uniform2f(at("uTilt"), 0.35 - (i % 2) * 0.7, 0.2); gl.uniform1f(at("uTime"), 21.4 + i);
    ["uSubject", "uDepth", "uBack", "uFront", "uWear"].forEach((name, unit) => gl.uniform1i(at(name), unit)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  });
  return wrong;
}, { ids, across });
if (wrong.length) { console.error(wrong.join("\n")); }
await page.screenshot({ path: out }); console.log("Saved", out); await browser.close(); await server.close(); process.exit(wrong.length ? 1 : 0);
