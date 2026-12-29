import { Container3D, FlatMaterial, Mesh3D, PlaneGeometry, PointLight } from "@pixi/3d";
import { Texture } from "pixi.js";
import { SETS } from "../shared/furniture.js";
import { inRoom } from "../shared/home.js";
import { HOME_AREAS, PLANTERS, SHOWROOMS, STORE, STORE_SPINE, STORE_WAY, barrierAt, type Showroom } from "../shared/store.js";
import { BARRIER_DARK as DARK, BARRIER_LOOKS, barrierParts } from "./furniture/barriers.js";
import { shades, strokesOf } from "./floors.js";
import { build, type Part } from "./models.js";

/** The look of each showroom: its floor, its wall and its light. */
type Floor = { floor: number; pattern: "tiles" | "planks" | "checks" | "slabs" };
const FLOORS: Record<string, Floor> = {
  cafe: { floor: 0x5a3c6e, pattern: "tiles" },
  legends: { floor: 0x4a2a48, pattern: "slabs" },
  pop: { floor: 0x2f6a78, pattern: "checks" },
  loft: { floor: 0x4a4a5e, pattern: "slabs" },
  cabin: { floor: 0x6a4a32, pattern: "planks" },
  frost: { floor: 0x5a7aa8, pattern: "tiles" },
  manor: { floor: 0x5a2e2a, pattern: "planks" },
  castle: { floor: 0x3e3460, pattern: "slabs" },
};
const LOOKS: Record<string, Floor & { light: number }> = Object.fromEntries(Object.entries(FLOORS).map(([set, floor]) => [set, { ...floor, light: BARRIER_LOOKS[`${set}-barrier`].light }]));
const PIXELS = 40, BRASS = 0xc08a4a, WAY = 0xffb45e;
const SQUARE = new PlaneGeometry({ width: 1, height: 1, flipV: true });
const hex = (color: number) => `#${color.toString(16).padStart(6, "0")}`;

/** The store's floor from above: stone tiles, the way along the aisles, and a floor of its own in each showroom. */
export function drawStoreFloor(): Texture {
  const across = STORE.map[0].length, deep = STORE.map.length, canvas = document.createElement("canvas");
  canvas.width = across * PIXELS; canvas.height = deep * PIXELS;
  const g = canvas.getContext("2d"), random = strokesOf(11), base = shades(0x3e3060);
  for (let z = 0; z < deep; z++) {
    for (let x = 0; x < across; x++) {
      g.fillStyle = base((x + z) % 2 ? 1 : 0.86);
      g.fillRect(x * PIXELS, z * PIXELS, PIXELS, PIXELS);
      g.fillStyle = base(0.4, 0.5);
      g.fillRect(x * PIXELS, z * PIXELS, PIXELS, 1.5);
      g.fillRect(x * PIXELS, z * PIXELS, 1.5, PIXELS);
    }
  }
  // the way
  g.lineJoin = "round"; g.lineCap = "round";
  const trace = () => { g.beginPath(); STORE_WAY.forEach(([x, z], i) => (i ? g.lineTo(x * PIXELS, z * PIXELS) : g.moveTo(x * PIXELS, z * PIXELS))); };
  trace(); g.strokeStyle = "rgba(255, 180, 94, 0.35)"; g.lineWidth = PIXELS * 1.5; g.stroke();
  trace(); g.strokeStyle = "#5a4478"; g.lineWidth = PIXELS * 1.36; g.stroke();
  for (const room of SHOWROOMS) {
    const { floor, light, pattern } = LOOKS[room.set], shade = shades(floor), x0 = room.x * PIXELS, y0 = room.z * PIXELS, w = room.across * PIXELS, h = room.deep * PIXELS;
    g.save();
    g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    g.fillStyle = shade(1); g.fillRect(x0, y0, w, h);
    if (pattern === "planks") {
      for (let y = y0; y < y0 + h; y += PIXELS / 3) {
        for (let x = x0 - random() * PIXELS * 2; x < x0 + w;) {
          const long = PIXELS * (1.5 + random() * 2);
          g.fillStyle = shade(0.8 + random() * 0.35); g.fillRect(x, y, long - 1.5, PIXELS / 3 - 1.5);
          x += long;
        }
      }
    } else {
      const size = pattern === "slabs" ? PIXELS * 2 : pattern === "checks" ? PIXELS / 2 : PIXELS;
      for (let y = 0; y * size < h; y++) {
        for (let x = 0; x * size < w; x++) {
          g.fillStyle = pattern === "checks" ? ((x + y) % 2 ? shade(1.15, 1, 0.08) : shade(0.9)) : shade(0.85 + random() * 0.25);
          g.fillRect(x0 + x * size, y0 + y * size, size - 1.5, size - 1.5);
        }
      }
    }
    for (let i = 0; i < 160; i++) {
      g.fillStyle = random() < 0.5 ? shade(1.6, 0.06, 0.1) : shade(0.4, 0.08);
      g.beginPath(); g.ellipse(x0 + random() * w, y0 + random() * h, 10 + random() * 24, 2 + random() * 4, random() - 0.5, 0, Math.PI * 2); g.fill();
    }
    if (room.set !== "cafe" && room.set !== "legends") {
      // bedroom, living room and kitchen, each a shade of its own
      HOME_AREAS.forEach(([from, to], i) => {
        g.fillStyle = i === 1 ? shade(1.4, 0.18, 0.1) : shade(0.5, i ? 0.22 : 0.12);
        g.fillRect(x0 + from * PIXELS, y0, (to - from) * PIXELS, h);
        if (i) { g.fillStyle = hex(light); g.globalAlpha = 0.3; g.fillRect(x0 + from * PIXELS - 1, y0, 2, h); g.globalAlpha = 1; }
      });
    }
    g.restore();
    g.strokeStyle = hex(light); g.globalAlpha = 0.55; g.lineWidth = 3; g.strokeRect(x0 + 1.5, y0 + 1.5, w - 3, h - 3); g.globalAlpha = 1;
  }
  return Texture.from({ resource: canvas, autoGenerateMipmaps: true }, true);
}

function signOf(text: string, color: number): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 112;
  const g = canvas.getContext("2d");
  g.fillStyle = "#151024"; g.beginPath(); g.roundRect(4, 4, 504, 104, 22); g.fill();
  g.strokeStyle = hex(color); g.lineWidth = 6; g.stroke();
  g.fillStyle = "#f6efff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `900 58px "Alegreya Sans", "Trebuchet MS", sans-serif`;
  g.fillText(text, 256, 60, 470);
  return Texture.from({ resource: canvas, autoGenerateMipmaps: true }, true);
}

/** The walls, signs, arrows and lights of the store. */
export function buildStoreHall() {
  const root = new Container3D(), parts: Part[] = [];
  const at = (x: number, z: number) => inRoom(STORE, x, z);

  // low walls, one box for each straight stretch
  const across = (x: number, z: number) => x !== STORE_SPINE && STORE.map[z][x] === "W";
  STORE.map.forEach((row, z) => {
    for (let x = 0; x < row.length; x++) {
      if (!across(x, z)) { continue; }
      const from = x, kind = barrierAt(x, z);
      while (across(x + 1, z) && barrierAt(x + 1, z) === kind) { x++; }
      const a = at(from, z), b = at(x + 1, z + 1);
      // up to the wall between the wings
      const left = from === STORE_SPINE + 1 ? a.x - 0.3 : a.x, right = x === STORE_SPINE - 1 ? b.x + 0.3 : b.x;
      parts.push(...barrierParts(kind, (left + right) / 2, (a.z + b.z) / 2 + 0.2, right - left, 0.04));
    }
  });
  // the wall between the wings, lit on both sides
  for (let z = 0; z < STORE.map.length; z++) {
    if (STORE.map[z][STORE_SPINE] !== "W") { continue; }
    const from = z;
    while (STORE.map[z + 1]?.[STORE_SPINE] === "W") { z++; }
    const a = at(STORE_SPINE, from), b = at(STORE_SPINE + 1, z + 1), x = (a.x + b.x) / 2, mid = (a.z + b.z) / 2;
    for (const [shape, color, [px, py, pz], [w, h, d], turn, glow] of barrierParts("store-barrier", 0, 0, b.z - a.z, 0.04, [1, -1])) {
      parts.push([shape, color, [x + pz, py, mid + px], [d, h, w], turn, glow]);
    }
  }

  // arrows along the way
  for (let i = 1; i < STORE_WAY.length; i++) {
    const [x0, z0] = STORE_WAY[i - 1], [x1, z1] = STORE_WAY[i], long = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / long, dz = (z1 - z0) / long, turn = Math.atan2(dx, dz);
    for (let s = 2; s < long - 1; s += 3) {
      const p = at(x0 + dx * s, z0 + dz * s);
      for (const side of [-1, 1]) {
        const angle = turn + side * 0.75, ox = -Math.sin(angle) * 0.14, oz = -Math.cos(angle) * 0.14;
        parts.push(["box", WAY, [p.x + ox, 0.012, p.z + oz], [0.07, 0.012, 0.34], [0, angle, 0], 1.1]);
      }
    }
  }

  // planters along the welcome
  for (const x of PLANTERS) {
    const p = at(x + 1.5, 0.5);
    parts.push(["box", DARK, [p.x, 0.2, p.z], [2.4, 0.4, 0.6], undefined, undefined, "stone"], ["box", BRASS, [p.x, 0.41, p.z], [2.46, 0.04, 0.66], undefined, undefined, "metal"]);
    for (let k = -1; k <= 1; k++) { parts.push(["ball", k ? 0x2f8a5a : 0x7a3ac0, [p.x + k * 0.75, 0.58, p.z], [0.7, 0.42, 0.5], undefined, undefined, "cloth"]); }
  }
  root.addChild(build(parts));

  const rooms = SHOWROOMS.map((room: Showroom) => {
    const look = LOOKS[room.set], set = SETS.find(({ id }) => id === room.set), node = new Container3D({ parent: root });
    const middle = at(room.x + room.across / 2, room.z - 0.5);
    const board = new Container3D({ parent: node });
    const sign = new Mesh3D({ geometry: SQUARE, material: new FlatMaterial({ baseColorTexture: signOf(set.name, look.light), alphaMode: "mask" }), castShadow: false, parent: board });
    sign.scale.set(2.2, 0.48, 1);
    sign.position.set(middle.x, 1.75, middle.z + 0.2);
    sign.rotation.x = -0.35;
    board.addChild(build([-1, 1].map((s): Part => ["box", BRASS, [middle.x + s * 0.9, 1.1, middle.z + 0.12], [0.06, 0.9, 0.06], undefined, undefined, "metal"])));
    const center = at(room.x + room.across / 2, room.z + room.deep / 2);
    const lights = [-1, 1].map((s) => new PointLight({ color: look.light, intensity: 10, range: 9, position: { x: center.x + s * 4, y: 2.6, z: center.z } }));
    node.addChild(...lights);
    return { node, board, center, back: middle.z };
  });

  return {
    root,
    /** Only what's near is lit, and signs in front of the camera stay out of the way. */
    follow(x: number, z: number, guest: number) {
      for (const { node, board, center, back } of rooms) {
        node.visible = Math.abs(center.x - x) < 22 && Math.abs(center.z - z) < 16;
        board.visible = back < guest;
      }
    },
  };
}
