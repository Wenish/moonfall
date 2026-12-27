import { Container3D } from "@pixi/3d";
import type { Wrap } from "../shared/furniture.js";
import { crescent } from "./homeParts.js";
import { build, pair, type Part } from "./models.js";
import { PALETTE } from "./style.js";

/** What fits into a parcel, or how large it is outside. */
export interface Size { wide: number; tall: number; deep: number; }
/** Seconds since it was cut: from when to when the tie goes, the lid opens, the walls fold down and are put away, and when what's in it jumps out and lands. */
export interface Schedule { tie: [number, number]; lid: [number, number]; walls: [number, number]; away: [number, number]; out: number; land: number; }
/** The more precious, the longer it takes. */
export const SCHEDULES: Record<Wrap, Schedule> = {
  plain: { tie: [0, 0.1], lid: [0.1, 0.42], walls: [0.42, 0.8], away: [0.78, 1.1], out: 0.3, land: 1.05 },
  ribbon: { tie: [0, 0.3], lid: [0.2, 0.95], walls: [0.55, 0.95], away: [0.95, 1.25], out: 0.42, land: 1.25 },
  lacquer: { tie: [0, 0.42], lid: [0.36, 0.8], walls: [0.72, 1.2], away: [1.3, 1.65], out: 0.66, land: 1.6 },
  vault: { tie: [0, 0.85], lid: [0.8, 1.6], walls: [1.25, 1.8], away: [1.85, 2.25], out: 1.2, land: 2.25 },
};
/** What it feels like: the color of its light, and of the scraps that fly. */
export const WRAP_LOOKS: Record<Wrap, { light: number; scraps: number[] }> = {
  plain: { light: 0xffcf9a, scraps: [0xc89468, 0xe8c49a, 0xf6efff] },
  ribbon: { light: PALETTE.pink, scraps: [PALETTE.pink, PALETTE.amber, 0xf6efff] },
  lacquer: { light: PALETTE.amber, scraps: [PALETTE.amber, 0xffe0b0, 0xc83a7c] },
  vault: { light: PALETTE.cyan, scraps: [PALETTE.cyan, PALETTE.violet, PALETTE.pink, 0xf6efff] },
};

/** Room around what's in it, and how thick its walls are. */
const ROOM = 0.05, THICK: Record<Wrap, number> = { plain: 0.025, ribbon: 0.03, lacquer: 0.04, vault: 0.07 };
const CARD = 0xa8784e, CARD_LIGHT = 0xc09060, TAPE = 0xe0c088, INK_BROWN = 0x4a2a24, PAPER = 0xf0e4d4;
const BOX = 0x54348a, BOX_LID = 0x6a44a8, RIBBON = 0xe8408c, MOON = 0xffd9a0;
const LACQUER = 0x2a1838, VELVET = 0x8a2f5a, BRASS = 0xc89048, STONE = 0x4a3c74, IRON = 0x8a7cc0, OFF = 0x2a2144;

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
/** Past its goal and back. */
const spring = (x: number) => { const t = clamp(x) - 1; return 1 + t * t * (2.7 * t + 1.7); };
/** Falls, and bounces once. */
const fall = (x: number) => { const t = clamp(x); return t < 0.62 ? (t / 0.62) ** 2 : 1 - 0.09 * Math.sin(((t - 0.62) / 0.38) * Math.PI); };
const part = ([from, to]: [number, number], t: number) => clamp((t - from) / (to - from));

/** A wall, drawn as if you stood in front of it: x to the right, y up from the floor, and its outer face at z = 0. `hinge` is what folds. */
interface Wall { place: Container3D; hinge: Container3D; wide: number; way: [x: number, z: number]; from: [x: number, z: number]; }

/** How large the parcel is around something this large. */
export function parcelSize(wrap: Wrap, { wide, tall, deep }: Size): Size {
  const more = (ROOM + THICK[wrap]) * 2;
  return { wide: wide + more, tall: tall + ROOM + THICK[wrap] * 2, deep: deep + more };
}

/** A parcel that stands on y = 0 around its middle, made to measure. `open` shows it so many seconds after it was cut. */
export function createParcel(wrap: Wrap, { wide: W, tall: H, deep: D }: Size) {
  const root = new Container3D(), thick = THICK[wrap], when = SCHEDULES[wrap], small = Math.min(W, H, D);
  const holder = (parent: Container3D, parts: Part[], x = 0, y = 0, z = 0) => { const node = build(parts); node.position.set(x, y, z); parent.addChild(node); return node; };
  const [front, right, back, left] = [0, 1, 2, 3].map((i): Wall => {
    const side = i % 2 === 1, a = i * (Math.PI / 2), way: [number, number] = [Math.round(Math.sin(a)), Math.round(Math.cos(a))], out = side ? W / 2 : D / 2;
    const place = new Container3D({ parent: root }), hinge = new Container3D({ parent: place });
    place.rotation.y = a;
    return { place, hinge, wide: side ? D - thick * 2 : W, way, from: [way[0] * out, way[1] * out] };
  });
  const walls = [front, right, back, left], isSide = (wall: Wall) => wall === left || wall === right;
  /** Everything that moves by itself, at so many seconds. */
  const moves: ((t: number) => void)[] = [];
  let lidTop = H;
  const floor = (color: number, kind: Part[6]) => holder(root, [["box", color, [0, thick / 2, 0], [W - thick * 2, thick, D - thick * 2], undefined, undefined, kind]]);

  if (wrap === "plain") {
    const bottom = floor(CARD, "painted"), tape = Math.min(0.11, small * 0.24);
    moves.push((t) => bottom.scale.set(1 - smooth(part(when.away, t))));
    for (const wall of walls) {
      holder(wall.hinge, [
        ["box", CARD, [0, H / 2, -thick / 2], [wall.wide, H, thick]],
        // paler inside
        ["box", CARD_LIGHT, [0, H / 2, -thick - 0.001], [wall.wide - 0.02, H - 0.02, 0.004]],
      ]);
      const long = isSide(wall) ? Math.min(W * 0.32, D / 2) : D / 2, flap = new Container3D({ parent: wall.hinge });
      // the short ones lie under the long ones
      flap.position.set(0, H - (isSide(wall) ? thick : 0), 0);
      holder(flap, [["box", isSide(wall) ? CARD_LIGHT : CARD, [0, long / 2, -thick / 2], [wall.wide - 0.006, long - 0.004, thick]], ...(isSide(wall) ? [] : [["box", TAPE, [0, long - tape / 4, 0.003], [wall.wide, tape / 2, 0.006], undefined, undefined, "ceramic"] as Part])]);
      if (isSide(wall)) { holder(wall.hinge, [["box", TAPE, [0, H - 0.1 * H - 0.02, 0.003], [tape, 0.2 * H + 0.04, 0.006], undefined, undefined, "ceramic"]]); }
      const late = isSide(wall) ? 0.12 : 0;
      moves.push((t) => { flap.rotation.x = -Math.PI / 2 + spring(part([when.lid[0] + late, when.lid[1] + late], t)) * (isSide(wall) ? 3.3 : 3.7); });
    }
    // the café's moon, stamped on, and who it's for
    const mark = Math.min(0.3, small * 0.62, W * 0.33);
    const sign = (x: number, y: number): Part[] => crescent(INK_BROWN, x, y, 0.002, mark, 8, 0.008);
    holder(front.hinge, [...sign(W * 0.5 - mark * 0.8, H - mark * 0.75), ...note(-W * 0.5 + mark * 0.85, Math.min(H * 0.42, mark * 1.1), mark)]);
    holder(right.hinge, D > 0.5 ? sign(0, H * 0.42) : []);
  } else {
    const tone = wrap === "ribbon" ? BOX : wrap === "lacquer" ? LACQUER : STONE, inner = wrap === "ribbon" ? 0x7a5ac0 : wrap === "lacquer" ? VELVET : 0x241c40, kind: Part[6] = wrap === "ribbon" ? "painted" : wrap === "lacquer" ? "ceramic" : "stone";
    const bottom = floor(inner, wrap === "vault" ? "stone" : "cloth");
    moves.push((t) => bottom.scale.set(1 - smooth(part(when.away, t))));
    for (const wall of walls) {
      holder(wall.hinge, [["box", tone, [0, H / 2, -thick / 2], [wall.wide, H, thick], undefined, undefined, kind], ["box", inner, [0, H / 2, -thick - 0.002], [wall.wide - 0.03, H - 0.03, 0.006], undefined, undefined, "cloth"]]);
    }
    if (wrap === "ribbon") { ribbon(); } else if (wrap === "lacquer") { lacquer(); } else { vault(); }
  }

  /** A slip of paper with lines on it. */
  function note(x: number, y: number, size: number): Part[] {
    return [["box", PAPER, [x, y, 0.003], [size * 1.15, size * 0.72, 0.006]], ...[0.16, 0, -0.16].map((up, i): Part => ["box", i ? 0x8a6a78 : 0xb8347a, [x - (i === 2 ? size * 0.14 : 0), y + up * size, 0.007], [size * (i === 2 ? 0.6 : 0.88), size * 0.06, 0.004]])];
  }

  function ribbon() {
    const band = Math.min(0.13, small * 0.26), over = 0.022, rim = Math.min(0.14, H * 0.24), high = 0.035;
    for (const wall of walls) {
      const strip = holder(wall.hinge, [["box", RIBBON, [0, (H - rim) / 2, 0.004], [band, H - rim, 0.01], undefined, undefined, "cloth"]]);
      // cut, it drops to the floor
      moves.push((t) => strip.scale.set(1, Math.max(0.001, 1 - smooth(part(when.tie, t))), 1));
      const stars: Part[] = [];
      for (let x = -wall.wide / 2 + 0.12, i = 0; x < wall.wide / 2 - 0.08; x += 0.19, i++) {
        for (let y = 0.1 + (i % 2) * 0.12; y < H - rim - 0.05; y += 0.24) { if (Math.abs(x) > band / 2 + 0.04) { stars.push(["ball", MOON, [x, y, 0.001], [0.036, 0.036, 0.008]]); } }
      }
      holder(wall.hinge, stars);
    }
    const lid = new Container3D({ parent: root }), w = W + over * 2, d = D + over * 2;
    lid.position.set(0, H - rim, 0);
    holder(lid, [
      ["box", BOX_LID, [0, rim + high / 2 - 0.004, 0], [w, high, d]],
      ...pair((s) => ["box", BOX_LID, [0, rim / 2, s * (d / 2 - over / 2)], [w, rim, over]]), ...pair((s) => ["box", BOX_LID, [s * (w / 2 - over / 2), rim / 2, 0], [over, rim, d - over * 2]]),
      ["box", RIBBON, [0, rim + high, 0], [band, 0.012, d + 0.012], undefined, undefined, "cloth"], ["box", RIBBON, [0, rim + high, 0], [w + 0.012, 0.012, band], undefined, undefined, "cloth"],
      ...pair((s) => ["box", RIBBON, [0, (rim + high) / 2, s * (d / 2 + 0.003)], [band, rim + high, 0.01], undefined, undefined, "cloth"]), ...pair((s) => ["box", RIBBON, [s * (w / 2 + 0.003), (rim + high) / 2, 0], [0.01, rim + high, band], undefined, undefined, "cloth"]),
    ]);
    lidTop = H + high;
    const size = Math.min(1, small / 0.5), bow = new Container3D({ parent: root });
    bow.position.set(0, lidTop, 0);
    const knot = holder(bow, [
      ...[-1, 1].flatMap((s): Part[] => [
        ["ring", RIBBON, [s * 0.125, 0.075, 0], [0.25, 1.7, 0.15], [Math.PI / 2, 0, s * 0.42], undefined, "cloth"],
        ["box", RIBBON, [s * 0.1, 0.012, 0.1], [0.05, 0.014, 0.24], [0.06, s * 0.75, 0], undefined, "cloth"],
      ]),
      ["ball", 0xffa0c8, [0, 0.055, 0], [0.1, 0.085, 0.1], undefined, undefined, "cloth"],
    ]);
    knot.scale.set(size);
    moves.push((t) => {
      const gone = part([when.tie[0], when.tie[0] + 0.7], t);
      bow.position.set(-gone * W * 0.9, lidTop + gone * 1.7 - gone * gone * 1.6, gone * 0.3);
      bow.rotation.set(0, gone * 3, gone * 4);
      bow.scale.set(1 - smooth((gone - 0.55) / 0.45));
      const way = part(when.lid, t);
      lid.position.set(way * (W * 0.7 + 0.6), H - rim + way * 2.7 - way * way * 2.6, -way * 0.4);
      lid.rotation.set(way * 1.2, 0, -way * 3.4);
      lid.scale.set(1 - smooth((way - 0.66) / 0.34));
    });
  }

  /** Two halves of a lid, each with parts as if it were the right one: x from the middle, on the walls. */
  function halves(parts: (side: number) => Part[]) {
    return ([-1, 1] as const).map((side) => { const node = new Container3D({ parent: root }); node.position.y = H; return { side, node, body: holder(node, parts(side), 0, 0, 0) }; });
  }

  function lacquer() {
    const edge = 0.026, high = 0.045, corner = Math.min(0.17, small * 0.32), metal = (at: [number, number, number], size: [number, number, number]): Part => ["box", BRASS, at, size, undefined, undefined, "metal"];
    for (const wall of walls) {
      const half = wall.wide / 2 - (isSide(wall) ? -thick : 0);
      holder(wall.hinge, [
        metal([0, edge / 2, 0.004], [wall.wide, edge, 0.016]), metal([0, H - edge / 2, 0.004], [wall.wide, edge, 0.016]),
        // brass over the corners, and a fine line inlaid between them
        ...pair((s) => metal([0, H / 2 + s * (H / 2 - corner * 0.62), 0], [half * 2 - corner * 2, 0.009, 0.006])), ...pair((s) => metal([s * (half - corner * 0.62), H / 2, 0], [0.009, H - corner * 2, 0.006])),
        ...pair((s) => metal([s * (half - corner / 2), corner / 2, 0.006], [corner, corner, 0.018])), ...pair((s) => metal([s * (half - corner / 2), H - corner / 2, 0.006], [corner, corner, 0.018])),
        ...pair((s) => metal([s * (half - 0.012), H / 2, 0.004], [0.024, H, 0.016])),
        ...pair((s) => ["ball", 0xffd9a0, [s * (half - corner / 2), corner / 2, 0.017], [0.034, 0.034, 0.016], undefined, undefined, "metal"]), ...pair((s) => ["ball", 0xffd9a0, [s * (half - corner / 2), H - corner / 2, 0.017], [0.034, 0.034, 0.016], undefined, undefined, "metal"]),
      ]);
    }
    lidTop = H + high;
    const lids = halves((s) => [
      ["box", LACQUER, [s * W / 4, high / 2, 0], [W / 2 - 0.004, high, D], undefined, undefined, "ceramic"], ["box", VELVET, [s * W / 4, -0.002, 0], [W / 2 - 0.03, 0.006, D - 0.03], undefined, undefined, "cloth"],
      metal([s * 0.012, high / 2 + 0.003, 0], [0.018, high, D + 0.008]), metal([s * (W / 2 - 0.01), high / 2 + 0.003, 0], [0.026, high, D + 0.008]), ...pair((t) => metal([s * W / 4, high / 2 + 0.003, t * (D / 2 - 0.01)], [W / 2, high, 0.026])),
    ]);
    for (const { side, node, body } of lids) {
      // like two doors, held by the walls beside them
      const wall = side > 0 ? right : left;
      node.position.set(0, H, 0);
      node.rotation.y = -side * (Math.PI / 2);
      wall.hinge.addChild(node);
      body.rotation.y = 0;
      const door = new Container3D({ parent: node });
      door.addChild(body);
      body.position.set(-side * W / 2, 0, 0);
      moves.push((t) => { door.rotation.z = -side * spring(part(when.lid, t)) * 2.9; });
    }
    // the seal over the edge of the lid, broken in two
    const seal = Math.min(0.3, small * 0.56), at = Math.max(seal * 0.45, H - seal * 0.46);
    for (const side of [-1, 1]) {
      const half = holder(root, side < 0 ? [["tube", 0xb82a52, [0, 0, 0], [seal, 0.03, seal], [Math.PI / 2, 0, 0], undefined, "ceramic"], ["ring", 0xd84a70, [0, 0, 0.012], [seal * 0.86, 0.3, seal * 0.86], [Math.PI / 2, 0, 0], undefined, "ceramic"]] : crescent(MOON, 0, 0, 0.022, seal * 0.62, 8, 0.02, 0.5), 0, at, D / 2 + 0.028);
      moves.push((t) => {
        const gone = part(when.tie, t);
        half.position.set(side * gone * 0.8, at + gone * 1.3 - gone * gone * 1.9, D / 2 + 0.028 + gone * 0.6);
        half.rotation.set(gone * 5, side * gone * 3, side * gone * 6);
        half.scale.set(1 - smooth((gone - 0.5) / 0.5));
      });
    }
  }

  function vault() {
    const post = Math.min(0.12, small * 0.2), high = 0.08, line = 0.022, metal = (at: [number, number, number], size: [number, number, number]): Part => ["box", IRON, at, size, undefined, undefined, "metal"];
    const lights: { node: Container3D; at: number }[] = [];
    for (const [n, wall] of walls.entries()) {
      const half = wall.wide / 2 + (isSide(wall) ? thick : 0), glow = n % 2 ? PALETTE.pink : PALETTE.cyan, tubes = Math.max(2, Math.round(half * 2 / 0.55)), step = (half * 2 - post * 2) / tubes;
      holder(wall.hinge, [
        ...pair((s) => metal([s * (half - post / 2), H / 2, 0.012], [post, H, 0.04])), metal([0, post * 0.4, 0.01], [half * 2, post * 0.8, 0.04]), metal([0, H - post * 0.35, 0.01], [half * 2, post * 0.7, 0.04]),
        ...Array.from({ length: tubes - 1 }, (_, i) => metal([-half + post + step * (i + 1), H / 2, 0.006], [post * 0.55, H, 0.03])),
        ...pair((s) => ["box", OFF, [s * (half - post / 2), H / 2, 0.034], [line, H - post * 1.7, 0.008]]),
        // brass caps with a crystal in each
        ...[0, H].flatMap((y) => pair((s) => ["box", BRASS, [s * (half - post * 0.6), y ? H - post * 0.6 : post * 0.6, 0.02], [post * 1.24, post * 1.24, 0.05], undefined, undefined, "metal"])),
        ...[0, H].flatMap((y) => pair((s) => ["gem", glow, [s * (half - post * 0.6), y ? H - post * 0.6 : post * 0.6, 0.045], [post * 0.62, post * 0.62, 0.05], undefined, 1.1])),
      ]);
      // what shines runs up the posts, then along the top
      for (const s of [-1, 1]) {
        const node = holder(wall.hinge, [["box", glow, [0, (H - post * 1.7) / 2, 0], [line, H - post * 1.7, 0.012], undefined, 1.7]], s * (half - post / 2), post * 0.85, 0.035);
        lights.push({ node, at: 0.1 });
      }
      const top = holder(wall.hinge, [["box", glow, [0, 0, 0], [half * 2 - post, line, 0.012], undefined, 1.7]], 0, H - post * 0.35, 0.034);
      moves.push((t) => { const lit = smooth((t - 0.45) / 0.25); top.visible = lit > 0; top.scale.set(Math.max(0.001, lit), 1, 1); });
    }
    moves.push((t) => { for (const { node, at } of lights) { const lit = 0.16 + 0.84 * smooth((t - at) / 0.4); node.scale.set(1, lit, 1); } });
    lidTop = H + high;
    const lids = halves((s) => [
      ["box", STONE, [s * W / 4, high / 2, 0], [W / 2 - 0.006, high, D + 0.05], undefined, undefined, "stone"],
      metal([s * 0.045, high / 2 + 0.008, 0], [0.07, high, D + 0.066]), metal([s * (W / 2 - 0.02), high / 2 + 0.008, 0], [0.09, high, D + 0.066]), ...pair((t) => metal([s * W / 4, high / 2 + 0.008, t * (D / 2 - 0.02)], [W / 2, high, 0.09])),
      ["box", PALETTE.violet, [s * 0.004, high + 0.004, 0], [0.012, 0.018, D], undefined, 1.8],
    ]);
    for (const { side, node } of lids) {
      moves.push((t) => {
        // up on its light, apart, and down behind
        const way = part(when.lid, t), up = smooth(way / 0.35), apart = smooth((way - 0.25) / 0.75);
        node.position.set(side * apart * (W * 0.55 + 0.45), H + up * 0.28 - apart * apart * (H * 0.8), -apart * 0.25);
        node.rotation.z = -side * apart * 1.5;
        node.scale.set(1 - smooth((way - 0.72) / 0.28));
      });
    }
    // the lock turns, and lets go
    const size = Math.min(0.42, small * 0.62), y = H * 0.54, lock = new Container3D({ parent: root }), wheel = holder(lock, [
      ["ring", BRASS, [0, 0, 0.03], [size, 0.9, size], [Math.PI / 2, 0, 0], undefined, "metal"], ...[0, 1, 2, 3, 4, 5].map((i): Part => { const a = (i / 6) * Math.PI * 2; return ["box", BRASS, [Math.sin(a) * size * 0.52, Math.cos(a) * size * 0.52, 0.03], [size * 0.13, size * 0.16, 0.05], [0, 0, -a], undefined, "metal"]; }),
      ...crescent(0xffd9a0, 0, 0, 0.05, size * 0.66, 8, 0.03, 1.5),
    ]);
    lock.position.set(0, y, D / 2 + 0.02);
    // light comes out around it, and brass runs from it to the posts
    holder(front.hinge, [["box", BRASS, [0, y, 0.012], [W - post * 2, size * 0.2, 0.03], undefined, undefined, "metal"]]);
    holder(lock, [["ring", PALETTE.violet, [0, 0, 0.012], [size * 1.32, 0.34, size * 1.32], [Math.PI / 2, 0, 0], 1.6], ["tube", 0x2a1f4d, [0, 0, 0.004], [size * 1.3, 0.036, size * 1.3], [Math.PI / 2, 0, 0], undefined, "ceramic"], ["tube", 0x1d1636, [0, 0, 0.012], [size * 0.98, 0.04, size * 0.98], [Math.PI / 2, 0, 0], undefined, "ceramic"]]);
    moves.push((t) => {
      const way = part(when.tie, t), turned = way < 0.35 ? spring(way / 0.35) * 0.25 : 0.25 + spring((way - 0.4) / 0.45) * 0.75, gone = smooth((t - when.tie[1] + 0.05) / 0.3);
      wheel.rotation.z = -turned * Math.PI * 1.5;
      lock.position.z = D / 2 + 0.02 + gone * 0.5;
      lock.scale.set(Math.max(0, 1 - gone) * (1 + 0.1 * Math.sin(way * Math.PI)));
    });
  }

  return {
    root, schedule: when, lidTop,
    open(t: number) {
      const down = fall(part(when.walls, t)), away = smooth(part(when.away, t));
      for (const { place, hinge, way, from } of walls) {
        hinge.rotation.x = down * (Math.PI / 2);
        place.position.set(from[0] + way[0] * away * 0.5, 0, from[1] + way[1] * away * 0.5);
        place.scale.set(1 - away);
      }
      for (const move of moves) { move(t); }
      root.visible = away < 1;
    },
  };
}
export type Parcel = ReturnType<typeof createParcel>;
