import { Texture } from "pixi.js";
import type { Layout } from "../shared/home.js";

/** Pixels of the floor's picture for each tile. */
const FINE = 96;
const BRASS = [186, 134, 78];

export const isTile = ({ map }: Layout, x: number, z: number) => (map[z]?.[x] ?? " ") !== " ";
type Shade = (much: number, alpha?: number, white?: number) => string;
interface Pen { g: CanvasRenderingContext2D; layout: Layout; /** In pixels. */ width: number; depth: number; shade: Shade; random(): number; }

/** `color` darker or lighter, and mixed with some white, for a canvas. */
export function shades(color: number): Shade {
  const base = [color >> 16, (color >> 8) & 255, color & 255];
  return (much, alpha = 1, white = 0) => `rgba(${base.map((one) => Math.round(Math.min(255, one * much * (1 - white) + 255 * white))).join(", ")}, ${alpha})`;
}
/** The same numbers every time, so a floor or a wall is always painted with the same strokes. */
export function strokesOf(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
const brass = (much: number, alpha = 1) => `rgba(${BRASS.map((one) => Math.round(Math.min(255, one * much))).join(", ")}, ${alpha})`;

/** Broad strokes of paint over a rectangle, some lighter and some darker. */
function strokes({ g, shade, random }: Pen, x: number, y: number, w: number, h: number, count: number, strength = 1) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = random() < 0.5 ? shade(1.7, (0.04 + random() * 0.07) * strength, 0.07) : shade(0.4, (0.04 + random() * 0.07) * strength);
    g.beginPath();
    g.ellipse(x + random() * w, y + random() * h, 14 + random() * 38, 3 + random() * 6, random() * 0.7 - 0.35, 0, Math.PI * 2);
    g.fill();
  }
}

/** A board from its left end, with its grain, light along the upper edge and a gap around it. */
function board(pen: Pen, x: number, y: number, long: number, wide: number) {
  const { g, shade, random } = pen, tone = 0.7 + random() * 0.32;
  g.save();
  g.beginPath();
  g.rect(x, y, long, wide);
  g.clip();
  g.fillStyle = shade(tone);
  g.fillRect(x, y, long, wide);
  for (let i = 0; i < 6; i++) {
    const at = y + random() * wide, bend = (random() - 0.5) * wide * 0.5;
    g.strokeStyle = random() < 0.6 ? shade(0.42, 0.14 + random() * 0.16) : shade(1.7, 0.08 + random() * 0.1, 0.08);
    g.lineWidth = 1 + random() * 2.2;
    g.beginPath();
    g.moveTo(x, at);
    g.bezierCurveTo(x + long * 0.3, at + bend, x + long * 0.6, at - bend, x + long, at + bend * 0.4);
    g.stroke();
  }
  if (random() < 0.22 && long > wide * 3) {
    const kx = x + long * (0.2 + random() * 0.6), ky = y + wide * (0.35 + random() * 0.3);
    for (const [size, much] of [[0.3, 0.5], [0.17, 0.32]]) { g.fillStyle = shade(much, 0.5); g.beginPath(); g.ellipse(kx, ky, wide * size * 1.7, wide * size * 0.8, 0, 0, Math.PI * 2); g.fill(); }
  }
  g.fillStyle = shade(1.8, 0.2, 0.18);
  g.fillRect(x, y + 1.5, long, 2);
  g.fillStyle = shade(0.26, 0.7);
  g.fillRect(x, y + wide - 2, long, 2);
  g.fillRect(x, y, long, 1);
  g.fillRect(x + long - 2, y, 2, wide);
  g.restore();
}

const PAINTERS: Record<string, (pen: Pen) => void> = {
  /** Tile by tile in two shades, with a groove between them and a diamond in the lighter ones. */
  tiles(pen) {
    const { g, layout, shade } = pen;
    layout.map.forEach((row, z) => [...row].forEach((_, x) => {
      if (!isTile(layout, x, z)) { return; }
      g.save();
      g.translate(x * FINE, z * FINE);
      g.beginPath();
      g.rect(0, 0, FINE, FINE);
      g.clip();
      const odd = (x + z) % 2 === 1;
      g.fillStyle = shade(odd ? 1 : 0.77);
      g.fillRect(0, 0, FINE, FINE);
      strokes(pen, 0, 0, FINE, FINE, 16);
      if (odd) { g.strokeStyle = shade(1.7, 0.3, 0.08); g.lineWidth = 2.5; g.translate(FINE / 2, FINE / 2); g.rotate(Math.PI / 4); g.strokeRect(-FINE * 0.2, -FINE * 0.2, FINE * 0.4, FINE * 0.4); g.rotate(-Math.PI / 4); g.translate(-FINE / 2, -FINE / 2); }
      g.fillStyle = shade(1.8, 0.24, 0.2);
      g.fillRect(3, 3, FINE - 6, 3);
      g.fillStyle = shade(0.3, 0.55);
      for (const [a, c, w, h] of [[0, 0, FINE, 3], [0, FINE - 3, FINE, 3], [0, 0, 3, FINE], [FINE - 3, 0, 3, FINE]]) { g.fillRect(a, c, w, h); }
      g.restore();
    }));
  },
  /** Long boards from side to side, their ends never in one line. */
  planks(pen) {
    const wide = FINE / 3;
    for (let y = 0; y < pen.depth; y += wide) { for (let x = -pen.random() * FINE * 3; x < pen.width;) { const long = FINE * (1.8 + pen.random() * 2); board(pen, x, y, long, wide); x += long; } }
  },
  /** Short boards that meet at right angles, in zigzags away from you. */
  herringbone(pen) {
    const { g, width, depth } = pen, wide = FINE / 4, times = 4, far = Math.ceil((width + depth) / wide / Math.SQRT2) + times * 2;
    g.save();
    g.translate(width / 2, 0);
    g.rotate(Math.PI / 4);
    const step = times * 2, seen = (x: number, y: number) => { const a = (x - y) * wide * Math.SQRT1_2 + width / 2, b = (x + y) * wide * Math.SQRT1_2, edge = FINE * 1.5; return a > -edge && a < width + edge && b > -edge && b < depth + edge; };
    for (let row = -far; row < far; row++) {
      for (let at = row - Math.ceil((row + far) / step) * step; at < far; at += step) {
        if (seen(at, row)) { board(pen, at * wide, row * wide, times * wide, wide); }
        // the same one, standing: it ends where the lying one begins
        if (seen(row, at + 1)) { g.save(); g.translate((row + 1) * wide, (at + 1) * wide); g.rotate(Math.PI / 2); board(pen, 0, 0, times * wide, wide); g.restore(); }
      }
    }
    g.restore();
  },
  /** Stones with six sides in three shades. */
  honeycomb(pen) {
    const { g, shade, width, depth, random } = pen, size = FINE * 0.42, across = size * Math.sqrt(3), up = size * 1.5;
    const hexagon = (x: number, y: number, r: number, from = 0, to = 6) => { g.beginPath(); for (let i = from; i <= to; i++) { const a = (i * Math.PI) / 3 - Math.PI / 2; g[i === from ? "moveTo" : "lineTo"](x + Math.cos(a) * r, y + Math.sin(a) * r); } };
    g.fillStyle = shade(0.32);
    g.fillRect(0, 0, width, depth);
    for (let row = 0; row * up < depth + size; row++) {
      for (let i = 0; i * across < width + across; i++) {
        const x = (i + (row % 2) / 2) * across, y = row * up, tone = (((i - (row >> 1) - (row % 2 ? 1 : 0)) % 3) + 3 + (row % 2 ? 2 : 0)) % 3;
        g.save();
        hexagon(x, y, size - 2);
        g.clip();
        g.fillStyle = shade([0.74, 0.88, 1.04][tone] + random() * 0.06);
        g.fillRect(x - size, y - size, size * 2, size * 2);
        strokes(pen, x - size, y - size, size * 2, size * 2, 9);
        g.lineWidth = 6;
        g.strokeStyle = shade(1.8, 0.26, 0.2);
        hexagon(x, y, size - 2, 5, 7);
        g.stroke();
        g.strokeStyle = shade(0.3, 0.45);
        hexagon(x, y, size - 2, 2, 4);
        g.stroke();
        g.restore();
      }
    }
  },
  /** One smooth floor full of chips, in slabs of two by two tiles with brass between them. */
  terrazzo(pen) {
    const { g, shade, width, depth, random } = pen;
    g.fillStyle = shade(0.8);
    g.fillRect(0, 0, width, depth);
    strokes(pen, 0, 0, width, depth, (width * depth) / 700, 0.9);
    const chips = (width * depth) / 330;
    for (let i = 0; i < chips; i++) {
      const x = random() * width, y = random() * depth, size = 2 + random() ** 2.6 * 10, kind = random(), corners = 4 + Math.floor(random() * 3), turn = random() * 6;
      g.fillStyle = kind < 0.4 ? shade(1.4, 0.5, 0.05) : kind < 0.8 ? shade(0.5, 0.5) : kind < 0.9 ? shade(1.4, 0.4, 0.3) : kind < 0.96 ? brass(0.95, 0.5) : kind < 0.975 ? "rgba(255, 120, 190, 0.3)" : "rgba(90, 225, 215, 0.3)";
      g.beginPath();
      for (let c = 0; c < corners; c++) { const a = turn + (c / corners) * Math.PI * 2, r = size * (0.65 + random() * 0.5); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.85); }
      g.fill();
    }
    for (const [far, down] of [[width, false], [depth, true]] as const) {
      for (let at = FINE * 2; at < far; at += FINE * 2) {
        for (const [off, thick, color] of [[-3, 6, shade(0.3, 0.6)], [-1.5, 3, brass(0.95, 0.9)]] as const) { g.fillStyle = color; if (down) { g.fillRect(0, at + off, width, thick); } else { g.fillRect(at + off, 0, thick, depth); } }
      }
    }
  },
  /** Dark slabs with a moon of brass let into every other one, a little fuller each time. */
  phases(pen) {
    const { g, layout, shade } = pen, r = FINE * 0.27;
    layout.map.forEach((row, z) => [...row].forEach((_, x) => {
      const moon = (x + z) % 2 === 1, cx = (x + 0.5) * FINE, cy = (z + 0.5) * FINE;
      g.save();
      g.beginPath();
      g.rect(x * FINE, z * FINE, FINE, FINE);
      g.clip();
      g.fillStyle = shade(moon ? 0.72 : 0.86);
      g.fillRect(x * FINE, z * FINE, FINE, FINE);
      strokes(pen, x * FINE, z * FINE, FINE, FINE, 13);
      g.fillStyle = shade(1.8, 0.18, 0.2);
      g.fillRect(x * FINE + 2, z * FINE + 2, FINE - 4, 2);
      g.strokeStyle = shade(0.28, 0.7);
      g.lineWidth = 3;
      g.strokeRect(x * FINE, z * FINE, FINE, FINE);
      if (moon) {
        // from new to full and back, along the room
        const phase = ((x >> 1) + z * 3) % 8, lit = phase / 4, grows = lit <= 1, bulge = grows ? 1 - 2 * lit : 2 * lit - 3;
        g.fillStyle = shade(0.36, 0.75);
        g.beginPath();
        g.arc(cx, cy, r + 4, 0, Math.PI * 2);
        g.fill();
        if (phase) {
          g.fillStyle = brass(0.92);
          g.beginPath();
          g.arc(cx, cy, r - 2, -Math.PI / 2, Math.PI / 2, !grows);
          g.ellipse(cx, cy, Math.abs(bulge) * (r - 2), r - 2, 0, Math.PI / 2, -Math.PI / 2, bulge > 0 === grows);
          g.fill();
          g.save();
          g.clip();
          for (const [a, b, size] of [[-0.35, -0.3, 0.2], [0.3, 0.1, 0.26], [-0.1, 0.45, 0.15], [0.4, -0.5, 0.12]]) { g.fillStyle = brass(0.66, 0.6); g.beginPath(); g.arc(cx + a * r, cy + b * r, size * r, 0, Math.PI * 2); g.fill(); }
          g.restore();
        }
        g.strokeStyle = brass(1.1, 0.9);
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(cx, cy, r + 3, 0, Math.PI * 2);
        g.stroke();
      }
      g.restore();
    }));
    // a small star wherever four slabs meet
    for (let z = 1; z * FINE < pen.depth; z++) {
      for (let x = 1; x * FINE < pen.width; x++) {
        g.fillStyle = brass(1);
        g.beginPath();
        for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, far = i % 2 ? 2.6 : 9; g.lineTo(x * FINE + Math.sin(a) * far, z * FINE - Math.cos(a) * far); }
        g.fill();
      }
    }
  },
};

/** Large floors get fewer pixels for each tile, so the picture stays at most this wide. */
const MOST = 2048;
function canvasFor(layout: Layout) {
  const canvas = document.createElement("canvas"), width = layout.map[0].length * FINE, depth = layout.map.length * FINE, scale = Math.min(1, MOST / Math.max(width, depth));
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(depth * scale);
  const g = canvas.getContext("2d");
  g.scale(canvas.width / width, canvas.height / depth);
  return { canvas, g, width, depth };
}
const textureOf = (canvas: HTMLCanvasElement) => Texture.from({ resource: canvas, autoGenerateMipmaps: true }, true);

/** A floor of `FLOOR_KINDS` from above, in a color. Clear where the room has no tiles. */
export function drawFloor(kind: string, layout: Layout, color: number): Texture {
  const { canvas, g, width, depth } = canvasFor(layout);
  g.beginPath();
  layout.map.forEach((row, z) => [...row].forEach((_, x) => { if (isTile(layout, x, z)) { g.rect(x * FINE, z * FINE, FINE, FINE); } }));
  g.clip();
  (PAINTERS[kind] ?? PAINTERS.tiles)({ g, layout, width, depth, shade: shades(color), random: strokesOf(7) });
  return textureOf(canvas);
}
/** The lines between the tiles, for furnishing. The one in front of the lift is warm. */
export function drawGrid(layout: Layout): Texture {
  const { canvas, g } = canvasFor(layout);
  g.lineWidth = 3;
  layout.map.forEach((row, z) => [...row].forEach((tile, x) => {
    if (tile === " ") { return; }
    g.strokeStyle = tile === "D" ? "rgba(255, 194, 94, 0.8)" : "rgba(70, 230, 236, 0.5)";
    g.strokeRect(x * FINE + 1, z * FINE + 1, FINE - 2, FINE - 2);
  }));
  return textureOf(canvas);
}
/** How much each shines: old wood hardly, polished stone more. */
export const ROUGHNESS: Record<string, number> = { planks: 0.62, herringbone: 0.55, terrazzo: 0.42, phases: 0.44 };
