import { Container3D, Geometry3D, Material3D, Mesh3D } from "@pixi/3d";
import { Texture } from "pixi.js";
import { doorOf, reachOf, type Layout } from "../shared/home.js";
import { paint } from "./artDirection.js";
import { shades, strokesOf } from "./floors.js";
import { build, type Part } from "./models.js";
import { grade, type MaterialKind } from "./style.js";
import { COLORS } from "./theme.js";

/*
 * The back wall of a room, with the lift in it. The free one is a low wall under one long window. All others are as high as the
 * room, with windows cut out of them: `DESIGNS` says how each is shaped, what's painted on it and what's built onto it.
 */

const DARK = 0x2a1f3d, WOOD = 0x5a3352, BRASS = 0xc08a4a, IRON = 0x4a3f66;
/** How high the free one's window begins and ends, as in the café, and how high every wall is. */
const SILL = 0.7, TOP = 2.9, HEIGHT = 3.1;
/** Half as wide as the lift's doorway, and how high that is. */
const DOOR = 0.62, LINTEL = 2.3;
/** How thick a wall is, and pixels of its picture for each unit. */
const THICK = 0.2, FINE = 150;

type Dot = [x: number, y: number];
/** A hole in the wall: its outline from the lower left corner, against the clock. */
interface Hole { x: number; half: number; outline: Dot[]; door: boolean; }
/** What `paint` draws with, in units: 0 is the left end of the wall on the floor, and up is up. */
interface Brush { g: CanvasRenderingContext2D; width: number; shade: ReturnType<typeof shades>; random(): number; holes: Hole[]; }
interface Design {
  /** Half as wide as a window, about how far apart they are, and from where to where they go. */
  half: number; apart: number; from: number; to: number;
  /** The upper edge of a window of this half width, from left to right. */
  arch?(half: number): Dot[];
  round?: boolean;
  /** What frames the windows, how wide, and the line of light around them. */
  frame: [color: number, wide: number, kind: MaterialKind]; light: [color: number, strength: number] | null;
  paint(brush: Brush): void;
  /** What's built onto it, at z = 0 on its front. */
  parts?(left: number, right: number, holes: Hole[]): Part[];
}

const STEPS = 20;
const roundArch = (half: number): Dot[] => Array.from({ length: STEPS + 1 }, (_, i) => { const a = Math.PI - (i / STEPS) * Math.PI; return [Math.cos(a) * half, Math.sin(a) * half]; });
/** Two arcs that meet in a point. */
const pointedArch = (half: number): Dot[] => Array.from({ length: STEPS + 1 }, (_, i) => { const x = (i / STEPS) * 2 - 1; return [x * half, Math.sqrt(4 - (1 + Math.abs(x)) ** 2) * half]; });
const brass = (alpha: number) => `rgba(190, 138, 80, ${alpha})`;

/** Strokes of paint over a rectangle. */
function strokes({ g, shade, random }: Brush, x: number, y: number, w: number, h: number, count: number, strength = 1) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = random() < 0.5 ? shade(1.6, (0.05 + random() * 0.09) * strength, 0.06) : shade(0.4, (0.05 + random() * 0.1) * strength);
    g.beginPath();
    g.ellipse(x + random() * w, y + random() * h, 0.08 + random() * 0.24, 0.015 + random() * 0.04, random() * 0.8 - 0.4, 0, Math.PI * 2);
    g.fill();
  }
}
/** A block or a board: its own tone, light on its upper edge and shade below. */
function block(brush: Brush, x: number, y: number, w: number, h: number, tone: number, gap = 0.012, count = 3) {
  const { g, shade } = brush;
  g.save();
  g.beginPath();
  g.rect(x + gap / 2, y + gap / 2, w - gap, h - gap);
  g.clip();
  g.fillStyle = shade(tone);
  g.fillRect(x, y, w, h);
  strokes(brush, x, y, w, h, count);
  g.fillStyle = shade(1.7, 0.3, 0.14);
  g.fillRect(x, y + h - gap / 2 - 0.016, w, 0.016);
  g.fillStyle = shade(0.35, 0.55);
  g.fillRect(x, y + gap / 2, w, 0.016);
  g.restore();
}
/** Wedges around an opening, along `way`, whose middle is `x` and `y`. */
function wedges(brush: Brush, way: Dot[], x: number, y: number, deep: number, tone: number, each: number) {
  const { g, shade, random } = brush;
  for (let i = 0; i + each < way.length + each - 1; i += each) {
    const part = way.slice(i, i + each + 1);
    if (part.length < 2) { continue; }
    const outer = part.map(([a, b]): Dot => { const far = Math.hypot(a - x, b - y) || 1; return [a + ((a - x) / far) * deep, b + ((b - y) / far) * deep]; });
    g.beginPath();
    for (const [a, b] of [...part, ...outer.reverse()]) { g.lineTo(a, b); }
    g.closePath();
    g.fillStyle = shade(tone + random() * 0.24);
    g.fill();
    g.strokeStyle = shade(0.3, 0.9);
    g.lineWidth = 0.014;
    g.stroke();
  }
}
const rail = (color: number, left: number, right: number, y: number, high: number, deep: number, kind: MaterialKind, holes: Hole[], glow?: number): Part[] => {
  const [door] = holes.filter((hole) => hole.door);
  // never across the lift
  return (y > LINTEL ? [[left, right]] : [[left, door.x - door.half - 0.06], [door.x + door.half + 0.06, right]]).filter(([a, b]) => b - a > 0.05).map(([a, b]): Part => ["box", color, [(a + b) / 2, y, deep / 2], [b - a, high, deep], undefined, glow, glow ? undefined : kind]);
};

export const DESIGNS: Record<string, Design> = {
  lattice: {
    half: 0.62, apart: 1.75, from: 1.0, to: 2.62, frame: [WOOD, 0.09, "painted"], light: null,
    paint(brush) {
      const { g, width, shade, random } = brush;
      for (let x = 0; x < width; x += 0.24) { block(brush, x, 0.86, 0.24, HEIGHT - 0.86, 0.72 + random() * 0.22, 0.014, 12); }
      // panels below the windows, each a little deeper than its frame
      const each = width / Math.round(width / 0.62);
      for (let i = 0; i * each < width - 0.01; i++) {
        const x = i * each;
        block(brush, x, 0, each, 0.88, 0.94, 0.008, 10);
        g.fillStyle = shade(0.4, 0.8);
        g.fillRect(x + 0.085, 0.16, each - 0.17, 0.6);
        block(brush, x + 0.1, 0.175, each - 0.2, 0.57, 0.74 + random() * 0.1, 0.008, 6);
      }
    },
    parts: (left, right, holes) => [
      ...rail(WOOD, left, right, 0.88, 0.07, 0.07, "painted", holes), ...rail(WOOD, left, right, 0.06, 0.12, 0.04, "painted", holes), ...rail(COLORS.pink, left, right, 0.935, 0.022, 0.05, "painted", holes, 1.5),
      ...holes.filter(({ door }) => !door).flatMap(({ x, half }): Part[] => [
        ...[-1, 1].map((s): Part => ["box", WOOD, [x + (s * half) / 3, 1.81, -0.07], [0.035, 1.62, 0.05]]),
        ...[1, 2, 3].map((i): Part => ["box", WOOD, [x, 1.0 + i * 0.405, -0.07], [half * 2, 0.035, 0.05]]),
      ]),
    ],
  },
  cabin: {
    half: 0.52, apart: 1.7, from: 1.2, to: 2.24, round: true, frame: [BRASS, 0.12, "metal"], light: [COLORS.teal, 1.3],
    paint(brush) {
      const { g, width, shade, random } = brush, each = width / Math.round(width / 1.7);
      for (let i = 0; i * each < width - 0.01; i++) {
        for (const [y, h] of [[0, 0.78], [0.78, 1.72], [2.5, 0.6]]) {
          const x = i * each;
          block(brush, x, y, each, h, (y ? 0.74 : 0.55) + random() * 0.12, 0.022, 26);
          for (const [a, b, long, down] of [[x + 0.09, y + 0.08, each - 0.18, false], [x + 0.09, y + h - 0.08, each - 0.18, false], [x + 0.09, y + 0.08, h - 0.16, true], [x + each - 0.09, y + 0.08, h - 0.16, true]] as const) {
            const count = Math.round(long / 0.2);
            for (let n = 0; n <= count; n++) {
              const px = down ? a : a + (n / count) * long, py = down ? b + (n / count) * long : b;
              for (const [dx, dy, size, color] of [[0.004, -0.006, 0.024, shade(0.3, 0.8)], [0, 0, 0.018, shade(1.35, 1, 0.08)], [-0.004, 0.005, 0.008, shade(1.9, 0.9, 0.3)]] as const) { g.fillStyle = color; g.beginPath(); g.arc(px + dx, py + dy, size, 0, Math.PI * 2); g.fill(); }
            }
          }
        }
      }
    },
    parts: (left, right, holes) => [
      // a pipe along the wall, and eight bolts in each porthole
      ...rail(IRON, left, right, 0.78, 0.06, 0.05, "metal", holes), ...rail(BRASS, left, right, 2.5, 0.05, 0.06, "metal", holes), ...rail(COLORS.pink, left, right, 0.83, 0.024, 0.05, "painted", holes, 1.5),
      ...holes.filter(({ door }) => !door).flatMap(({ x, half }) => Array.from({ length: 8 }, (_, i): Part => { const a = ((i + 0.5) / 8) * Math.PI * 2; return ["ball", 0xe0b070, [x + Math.cos(a) * (half + 0.062), 1.72 + Math.sin(a) * (half + 0.062), 0.05], [0.05, 0.05, 0.04], undefined, undefined, "metal"]; })),
    ],
  },
  arches: {
    half: 0.6, apart: 1.75, from: 0.85, to: 2.6, arch: roundArch, frame: [DARK, 0.05, "stone"], light: [COLORS.lamp, 1.1],
    paint(brush) {
      const { g, width, shade, random, holes } = brush, high = 0.115, long = 0.29;
      g.fillStyle = shade(0.34);
      g.fillRect(0, 0, width, HEIGHT);
      for (let row = 0; row * high < HEIGHT; row++) { for (let x = -(row % 2) * long * 0.5; x < width; x += long) { block(brush, x, row * high, long, high, 0.68 + random() ** 2 * 0.5, 0.018, 2); } }
      for (const { x, outline, door } of holes) { if (!door) { wedges(brush, outline.slice(2), x, 2.0, 0.21, 0.82, 2); } }
      for (let x = 0; x < width; x += 0.72) { block(brush, x, 0, 0.72, 0.24, 0.55 + random() * 0.1, 0.02, 6); }
    },
    parts: (left, right, holes) => [
      ...rail(DARK, left, right, 0.25, 0.05, 0.05, "stone", holes), ...rail(DARK, left, right, 2.94, 0.1, 0.07, "stone", holes),
      ...holes.filter(({ door }) => !door).map(({ x, half }): Part => ["box", DARK, [x, 0.82, 0.02], [half * 2 + 0.24, 0.07, 0.2], undefined, undefined, "stone"]),
    ],
  },
  moongate: {
    half: 1.0, apart: 2.5, from: 0.72, to: 2.72, round: true, frame: [DARK, 0.06, "stone"], light: [COLORS.violet, 1.5],
    paint(brush) {
      const { g, width, shade, random, holes } = brush;
      g.fillStyle = shade(0.32);
      g.fillRect(0, 0, width, HEIGHT);
      for (let y = 0; y < HEIGHT;) {
        const high = 0.34 + random() * 0.16;
        for (let x = -random() * 0.6; x < width;) { const long = 0.5 + random() * 0.6; block(brush, x, y, long, high, 0.62 + random() * 0.3, 0.024, 9); x += long; }
        y += high;
      }
      for (const { x, outline, door } of holes) { if (!door) { wedges(brush, [...outline, outline[0]], x, 1.72, 0.2, 0.86, 3); } }
    },
    parts: (left, right, holes) => [...rail(DARK, left, right, 0.05, 0.1, 0.06, "stone", holes), ...rail(DARK, left, right, 3.0, 0.14, 0.09, "stone", holes)],
  },
  observatory: {
    half: 0.4, apart: 1.12, from: 0.8, to: 2.66, arch: pointedArch, frame: [BRASS, 0.045, "metal"], light: [COLORS.teal, 1.2],
    paint(brush) {
      const { g, width, shade, random, holes } = brush;
      for (let row = 0; row < 6; row++) { for (let x = -(row % 2) * 0.55; x < width; x += 1.1) { block(brush, x, row * 0.52, 1.1, 0.52, 0.56 + random() * 0.14, 0.012, 16); } }
      // constellations of brass over the windows and between them
      const star = (x: number, y: number, size: number) => { g.fillStyle = brass(0.9); g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, far = i % 2 ? size * 0.3 : size; g.lineTo(x + Math.sin(a) * far, y + Math.cos(a) * far); } g.fill(); };
      const free = (x: number, y: number) => y > 2.76 || y < 0.62 || holes.every((hole) => Math.abs(x - hole.x) > hole.half + 0.1);
      let before: Dot | null = null;
      for (let x = 0.2; x < width - 0.1; x += 0.3 + random() * 0.25) {
        const y = 2.8 + random() * 0.2;
        if (before) { g.strokeStyle = brass(0.4); g.lineWidth = 0.008; g.beginPath(); g.moveTo(...before); g.lineTo(x, y); g.stroke(); }
        star(x, y, 0.03 + random() * 0.03);
        before = random() < 0.25 ? null : [x, y];
      }
      for (let i = 0; i < width * 6; i++) { const x = random() * width, y = 0.3 + random() * 2.4; if (free(x, y)) { star(x, y, 0.012 + random() * 0.018); } }
      g.fillStyle = shade(0.4, 0.6);
      g.fillRect(0, 0, width, 0.2);
    },
    parts: (left, right, holes) => [
      ...rail(BRASS, left, right, 0.7, 0.035, 0.05, "metal", holes), ...rail(BRASS, left, right, 0.21, 0.025, 0.03, "metal", holes), ...rail(COLORS.pink, left, right, 0.735, 0.02, 0.04, "painted", holes, 1.5),
      ...holes.filter(({ door }) => !door).flatMap(({ x, half }): Part[] => [
        // a star in the point of each window, on two bars
        ...[0, 1, 2, 3].map((i): Part => ["box", BRASS, [x, 2.14, -0.07], [i % 2 ? 0.022 : 0.034, i % 2 ? 0.3 : 0.44, 0.02], [0, 0, (i * Math.PI) / 4], undefined, "metal"]),
        ["ball", 0xe0b070, [x, 2.14, -0.06], [0.08, 0.08, 0.05], undefined, undefined, "metal"],
        ["box", BRASS, [x, 1.92, -0.07], [half * 2, 0.026, 0.03], undefined, undefined, "metal"], ["box", BRASS, [x, 1.36, -0.07], [0.026, 1.12, 0.03], undefined, undefined, "metal"],
      ]),
    ],
  },
};

/** Where the windows of a design go in a wall from `left` to `right`, and the lift's doorway. Where one doesn't fit, there's none. */
function holesIn({ half, apart, from, to, arch, round }: Design, left: number, right: number, door: number): Hole[] {
  const outlineAt = (x: number, wide: number, low: number, high: number): Dot[] => {
    if (round) { return Array.from({ length: STEPS * 2 }, (_, i) => { const a = Math.PI + (i / STEPS) * Math.PI; return [x + Math.cos(a) * wide, (low + high) / 2 + Math.sin(a) * wide]; }); }
    const upper = arch ? arch(wide) : [[-wide, 0], [wide, 0]] as Dot[], tall = Math.max(...upper.map(([, y]) => y));
    return [[x - wide, low], [x + wide, low], ...upper.reverse().map(([a, y]): Dot => [x + a, high - tall + y])];
  };
  const holes: Hole[] = [{ x: door, half: DOOR, outline: [[door - DOOR, 0], [door + DOOR, 0], [door + DOOR, LINTEL], [door - DOOR, LINTEL]], door: true }];
  for (const [a, b] of [[left, door - DOOR], [door + DOOR, right]]) {
    const long = b - a, least = half * 2 + 0.28, count = Math.min(Math.round(long / apart) || 1, Math.floor(long / least));
    for (let i = 0; i < count; i++) { const x = a + (long * (i + 0.5)) / count; holes.push({ x, half, outline: outlineAt(x, half, from, to), door: false }); }
  }
  return holes.sort((a, b) => a.x - b.x);
}

/** Collects quads and triangles. */
function shape() {
  const positions: number[] = [], normals: number[] = [], uvs: number[] = [], indices: number[] = [];
  return {
    /** Four corners against the clock, seen from where `normal` points. */
    quad(corners: [number, number, number][], normal: [number, number, number], uv: (x: number, y: number) => Dot = () => [0, 0]) {
      const first = positions.length / 3;
      for (const [x, y, z] of corners) { positions.push(x, y, z); normals.push(...normal); uvs.push(...uv(x, y)); }
      indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
    },
    done: () => new Geometry3D({ positions: new Float32Array(positions), normals: new Float32Array(normals), uvs: new Float32Array(uvs), indices: new Uint32Array(indices) }),
  };
}
/** The wall's front around its holes, in columns from the floor to the top. */
function cutFront(left: number, right: number, holes: Hole[]): Geometry3D {
  const front = shape(), uv = (x: number, y: number): Dot => [(x - left) / (right - left), 1 - y / HEIGHT];
  const column = (a: Dot, b: Dot, c: Dot, d: Dot) => front.quad([[...a, 0], [...b, 0], [...c, 0], [...d, 0]], [0, 0, 1], uv);
  let at = left;
  for (const { x, half, outline } of holes) {
    column([at, 0], [x - half, 0], [x - half, HEIGHT], [at, HEIGHT]);
    at = x + half;
    // the outline's lower and upper edge, both from left to right
    const end = outline.reduce((best, [a], i) => (a > outline[best][0] + 1e-6 ? i : best), 0), low = outline.slice(0, end + 1), high = [...outline.slice(end), outline[0]].reverse();
    for (const [edge, floor] of [[low, true], [high, false]] as const) {
      for (let i = 0; i + 1 < edge.length; i++) {
        const [a, b] = [edge[i], edge[i + 1]];
        if (b[0] - a[0] < 1e-6) { continue; }
        if (floor) { column([a[0], 0], [b[0], 0], b, a); } else { column(a, b, [b[0], HEIGHT], [a[0], HEIGHT]); }
      }
    }
  }
  column([at, 0], [right, 0], [right, HEIGHT], [at, HEIGHT]);
  return front.done();
}
/** A band around an outline, `wide` outward from `gap` away, that stands out from `back` to `front`. */
function band(outline: Dot[], gap: number, wide: number, back: number, front: number, open: boolean): Geometry3D {
  const ring = shape(), count = outline.length;
  const away = outline.map(([x, y], i): Dot => {
    // straight out of both edges that meet here
    const [px, py] = outline[(i + count - 1) % count], [nx, ny] = outline[(i + 1) % count], side = (ax: number, ay: number): Dot => { const long = Math.hypot(ax, ay) || 1; return [ay / long, -ax / long]; };
    const [a, b] = side(x - px, y - py), [c, d] = side(nx - x, ny - y), more = 1 + Math.max(-0.5, a * c + b * d);
    return [(a + c) / more, (b + d) / more];
  });
  const at = (i: number, far: number): Dot => [outline[i][0] + away[i][0] * far, outline[i][1] + away[i][1] * far];
  // a doorway has no frame on the floor
  for (let i = open ? 1 : 0; i < count; i++) {
    const n = (i + 1) % count, a = at(i, gap), b = at(n, gap), c = at(n, gap + wide), d = at(i, gap + wide), long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / long, ny = (b[0] - a[0]) / long;
    ring.quad([[...a, front], [...d, front], [...c, front], [...b, front]], [0, 0, 1]);
    ring.quad([[...a, front], [...b, front], [...b, back], [...a, back]], [nx, ny, 0]);
    ring.quad([[...c, front], [...d, front], [...d, back], [...c, back]], [-nx, -ny, 0]);
  }
  return ring.done();
}

function drawWall(design: Design, left: number, right: number, holes: Hole[], color: number): Texture {
  const canvas = document.createElement("canvas"), width = right - left;
  canvas.width = Math.round(width * FINE);
  canvas.height = Math.round(HEIGHT * FINE);
  const g = canvas.getContext("2d");
  g.setTransform(canvas.width / width, 0, 0, -canvas.height / HEIGHT, 0, canvas.height);
  const moved = holes.map((hole) => ({ ...hole, x: hole.x - left, outline: hole.outline.map(([x, y]): Dot => [x - left, y]) }));
  // a wall gets less light than the floor
  const shade = shades(color);
  design.paint({ g, width, shade: (much, alpha, white) => shade(much * 1.42, alpha, white), random: strokesOf(11), holes: moved });
  return Texture.from({ resource: canvas, autoGenerateMipmaps: true }, true);
}

/** The free one: a low wall, and a window from one end to the other. */
function buildPanorama(layout: Layout, wall: number): Part[] {
  const reach = reachOf(layout), door = doorOf(layout), back = -reach.z - 0.08, left = -reach.x - 0.08, right = reach.x + 0.08, parts: Part[] = [];
  for (const [a, b] of [[left, door.x - DOOR], [door.x + DOOR, right]]) {
    if (b - a < 0.1) { continue; }
    parts.push(["box", wall, [(a + b) / 2, SILL / 2, back], [b - a, SILL, 0.16]], ["box", COLORS.pink, [(a + b) / 2, SILL + 0.02, back + 0.05], [b - a, 0.03, 0.05], undefined, 1.6]);
  }
  parts.push(["box", wall, [0, TOP + 0.1, back], [right - left, 0.2, 0.16]], ["box", COLORS.teal, [0, TOP - 0.02, back + 0.05], [right - left, 0.03, 0.05], undefined, 1.6]);
  // posts at the ends, beside the lift, and wherever the window would get too wide
  const posts = [left, right], wide = right - door.x - 0.7, more = Math.floor(wide / 3.4);
  for (let i = 0; i <= more; i++) { posts.push(door.x + 0.7 + (wide * i) / (more + 1)); }
  parts.push(...posts.map((x): Part => ["box", DARK, [x, TOP / 2, back], [0.14, TOP, 0.16], undefined, undefined, "metal"]));
  return parts;
}

/** A wall of `WALL_KINDS` in a color, for the back of a room, and how to throw away what only it uses. */
export function buildWall(kind: string, layout: Layout, color: number): { node: Container3D; destroy(): void } {
  const design = DESIGNS[kind];
  if (!design) { const node = build(buildPanorama(layout, color)); return { node, destroy: () => node.destroy({ children: true }) }; }
  const reach = reachOf(layout), left = -reach.x - 0.08, right = reach.x + 0.08, holes = holesIn(design, left, right, doorOf(layout).x), node = new Container3D();
  node.position.z = -reach.z;
  const picture = drawWall(design, left, right, holes, grade(color)), surface = new Material3D({ baseColorTexture: picture, roughness: kind === "cabin" ? 0.45 : 0.75 }), made: Geometry3D[] = [];
  const add = (geometry: Geometry3D, material: Material3D, castShadow = false) => { made.push(geometry); node.addChild(new Mesh3D({ geometry, material, castShadow })); };
  add(cutFront(left, right, holes), surface);
  const [trim, wide, stuff] = design.frame;
  for (const { outline, door } of holes) {
    add(band(outline, 0, wide, -THICK, 0.045, door), paint(trim, 0, stuff));
    if (design.light && !door) { add(band(outline, wide, 0.022, 0, 0.03, false), paint(...design.light)); }
  }
  node.addChild(build([
    ...design.parts?.(left, right, holes) ?? [],
    // its top, and its two ends
    ["box", DARK, [0, HEIGHT + 0.03, -THICK / 2 + 0.03], [right - left + 0.1, 0.06, THICK + 0.1], undefined, undefined, "stone"],
    ...[left, right].map((x): Part => ["box", DARK, [x, HEIGHT / 2, -THICK / 2 + 0.03], [0.12, HEIGHT, THICK + 0.08], undefined, undefined, "stone"]),
  ]));
  return { node, destroy() { node.destroy({ children: true }); for (const geometry of made) { geometry.destroy(); } surface.destroy(); picture.destroy(true); } };
}

/** From where to where one sees out of a wall's windows. */
export const windowOf = (kind: string): { from: number; to: number } => DESIGNS[kind] ?? { from: SILL, to: TOP };
