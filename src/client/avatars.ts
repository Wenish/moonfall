/**
 * Puts guests together from what they wear. Each thing is a file that's loaded once somebody has it on. All of a look becomes one
 * mesh, with the look's colors in its points, and a second one for the face, so a guest costs two draws whatever they wear.
 * How the models are made: Documentation/AvatarArt/README.md.
 */
import { Container3D, Geometry3D, Mesh3D, Skeleton } from "@pixi/3d";
import { colorOf, packLook, type Look } from "../shared/look.js";
import { CHANNELS, SLOTS, type Slot } from "../shared/wardrobe.js";
import { vinyl } from "./artDirection.js";
import { createEffect, EFFECTS, EFFECT_SCALE, type AvatarEffect } from "./avatarEffects.js";
import { readAvatar, type AvatarFile, type AvatarMesh } from "./avatarFile.js";
import { ARM, BONES, FINISHES, PAINTS, REGIONS } from "./avatarRig.js";
import { mixColor } from "./style.js";

const files = new Map<string, Promise<AvatarFile | null>>();
/** Loads a model once. One that can't be loaded is left out, and tried again the next time somebody needs it. */
export function loadAvatar(id: string): Promise<AvatarFile | null> {
  if (!files.has(id)) {
    files.set(id, (async (): Promise<AvatarFile> => {
      const answer = await fetch(new URL(`assets/avatars/${id}.bin`, document.baseURI).href);
      if (!answer.ok) { throw new Error(String(answer.status)); }
      const file = await answer.arrayBuffer(), [first, second] = new Uint8Array(file, 0, 2);
      // itch.io already unzips it
      const zipped = first === 0x1f && second === 0x8b;
      return readAvatar(zipped ? await new Response(new Blob([file]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : file);
    })().catch((err): null => { console.warn(`${id}: ${err}`); files.delete(id); return null; }));
  }
  return files.get(id);
}

/** The colors nobody picks. */
const FIXED: Record<string, number> = {
  ink: 0x1c1420, white: 0xfffaf2, mouth: 0x7c2438, tongue: 0xe8707c, gold: 0xf2b544, silver: 0xc6c9d8, glass: 0x2b2a48, cyan: 0x40e5d0, warm: 0xffb45e, brow: 0x3a2a2c, leaf: 0x4e9d5b, wood: 0x6a4433, dark: 0x26222f,
};
/** Glow, roughness, metal and how much of the neon catches its edge, as the shader wants them. */
const SURFACE: Record<typeof FINISHES[number], [glow: number, roughness: number, metal: number, rim: number]> = {
  skin: [0, 0.62, 0, 0.55], hair: [0, 0.5, 0, 0.7], cloth: [0, 0.9, 0, 0.45], rubber: [0, 0.7, 0, 0.4], vinyl: [0, 0.4, 0, 0.6], metal: [0, 0.3, 0.7, 0.6], eye: [0, 0.16, 0, 0.1], glass: [0, 0.1, 0, 0.8], glow: [0.4, 0.5, 0, 0],
};
const SURFACES = FINISHES.map((name) => SURFACE[name].map((x) => Math.round(x * 255)));

/** The feminine body has narrower shoulders and a waist. Everything worn follows, so there's one model of each thing. */
const NARROW = 0.0115, WAIST = 0.013;
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function slimmer(x: number, y: number): number {
  if (y < 0.2 || y > 0.56) { return x; }
  const wide = Math.abs(x), high = smooth(0.2, 0.3, y) * smooth(0.56, 0.52, y), middle = smooth(0.29, 0.37, y) * smooth(0.46, 0.38, y);
  return Math.sign(x) * (wide - high * smooth(0.02, 0.1, wide) * (NARROW + WAIST * middle * smooth(0.135, 0.1, wide)));
}

/** Where each bone is on a body. */
const rigs = (["masculine", "feminine"] as const).map((body) => {
  const at = BONES.map(([, , [x, y, z]]) => [body === "feminine" ? slimmer(x, Math.max(0.33, y)) : x, y, z] as const);
  // legs and eyes are where they are on both
  BONES.forEach(([name], i) => { if (/^(thigh|shin|foot|eye)/.test(name)) { (at as any)[i] = BONES[i][2]; } });
  return at;
});
const parent = Int16Array.from(BONES, ([, p]) => p), joints = Int16Array.from(BONES, (_, i) => i), labels = BONES.map(([name]) => name);
/** Where a bone of a body is by itself, next to its parent. */
export const restOf = (feminine: boolean) => rigs[feminine ? 1 : 0].map(([x, y, z], i, all) => { const [a, b, c] = parent[i] < 0 ? [0, 0, 0] : all[parent[i]]; return [x - a, y - b, z - c] as const; });
function skeletonOf(feminine: boolean): Skeleton {
  const at = rigs[feminine ? 1 : 0], inverseBindMatrices = new Float32Array(BONES.length * 16);
  at.forEach(([x, y, z], i) => { inverseBindMatrices.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1], i * 16); });
  const skeleton = new Skeleton({ parent, joints, inverseBindMatrices, labels });
  restOf(feminine).forEach(([x, y, z], i) => skeleton.setLocalTRS(i, x, y, z, 0, 0, 0, 1));
  return skeleton;
}

/** Which way clips lie on the head, from its middle: `CLIP` in scripts/avatars/kit/fit.py. */
const CLIP = [38, 33].map((degrees) => (degrees * Math.PI) / 180), CLIP_WAY = [Math.sin(CLIP[0]) * Math.cos(CLIP[1]), Math.sin(CLIP[1]), Math.cos(CLIP[0]) * Math.cos(CLIP[1])] as const;
/** How high the middle of the head is: HEAD in rig.py. */
const HEAD_Y = 0.785 * 0.93;
/** Moves a point: it's the first of three numbers in `at`. */
type Move = (at: Float32Array, i: number, normals: Float32Array) => void;
interface Layer { mesh: AvatarMesh; colors: number[]; move?: Move; }

/** Things that go over others are modeled on the bare body. This moves them out by what's below: `measures()` in scripts/avatars/kit/fit.py. */
function fitted(slot: Slot, file: AvatarFile, things: ReadonlyMap<Slot, AvatarFile>, push: number): Move | undefined {
  const hair = things.get("hair"), hat = things.get("headwear"), top = things.get("top"), closed = hat?.fit === "closed";
  if (slot === "hair" && push) { return (at, i) => { at[i + 2] -= push * smooth(0.66, 0.5, at[i + 1]) * smooth(0.02, -0.06, at[i + 2]); }; }
  if (slot === "headwear" && file.fit === "top") { const up = hair?.lift ?? 0; return (at, i) => { at[i + 1] += up; }; }
  if (slot === "clip") {
    // up around the head's middle, away from the face, then out onto the hair
    const { clip = 0, clipUp = 0 } = hair ?? {}, angle = (clipUp * Math.PI) / 180, [wx, wy, wz] = CLIP_WAY, flat = Math.hypot(wx, wz), ax = wx / flat, az = wz / flat;
    const turn = (x: number, y: number, z: number) => { const f = x * ax + z * az, side = x * az - z * ax, g = f * Math.cos(angle) - y * Math.sin(angle); return [g * ax + side * az, f * Math.sin(angle) + y * Math.cos(angle), g * az - side * ax] as const; };
    const [ox, oy, oz] = turn(wx, wy, wz);
    return (at, i, normals) => {
      const [x, y, z] = turn(at[i], at[i + 1] - HEAD_Y, at[i + 2]);
      at[i] = x + ox * clip; at[i + 1] = y + HEAD_Y + oy * clip; at[i + 2] = z + oz * clip;
      normals.set(turn(normals[i], normals[i + 1], normals[i + 2]), i);
    };
  }
  if (slot === "ears") {
    if (!file.band) {
      const out = (closed ? hair?.hatLobe : hair?.lobe) ?? 0;
      return (at, i) => { at[i] += Math.sign(at[i]) * out; };
    }
    // a headband sinks into very thick hair a little
    const out = Math.min(0.075, Math.max((closed ? hair?.hatEar : hair?.ear) ?? 0, closed ? hat.ear ?? 0 : 0)), up = closed ? 0 : Math.min(0.105, hair?.lift ?? 0);
    return (at, i) => { at[i] += Math.sign(at[i]) * out * smooth(0, 0.22, Math.abs(at[i])); at[i + 1] += up * smooth(0.7, 0.92, at[i + 1]); };
  }
  if (slot === "neck" && top) {
    const { collar = 0, front = 0 } = top;
    if (file.flat) { return (at, i) => { at[i + 2] += Math.max(front, collar); }; }
    return (at, i) => { const x = at[i], z = at[i + 2], r = Math.hypot(x, z) || 1, high = smooth(0.46, 0.5, at[i + 1]), out = collar * high; at[i] += (x / r) * out; at[i + 2] += (z / r) * out + (z > 0 ? front * (1 - high) : 0); };
  }
  if (slot === "back" && top) {
    const { front = 0, back = 0, shoulder = 0 } = top;
    return (at, i) => { at[i + 1] += shoulder * smooth(0.42, 0.49, at[i + 1]) * smooth(-0.1, -0.05, at[i + 2]); at[i + 2] += at[i + 2] > 0 ? front * smooth(0, 0.06, at[i + 2]) : -back * smooth(0, -0.06, at[i + 2]); };
  }
  if (slot === "hand" && top?.cuff) {
    const { cuff } = top, [sx, sy, sz] = BONES[ARM_L][2];
    return (at, i) => {
      const side = Math.sign(at[i]) || 1, p = [at[i] * side - sx, at[i + 1] - sy, at[i + 2] - sz], along = p[0] * ARM[0] + p[1] * ARM[1] + p[2] * ARM[2], off = p.map((v, k) => v - along * ARM[k]), r = Math.hypot(...off) || 1;
      at[i] += (off[0] / r) * cuff * side; at[i + 1] += (off[1] / r) * cuff; at[i + 2] += (off[2] / r) * cuff;
    };
  }
  return undefined;
}
/** Melts everything into one geometry. `hidden` are the parts of the body to leave out. */
function merge(layers: Layer[], feminine: boolean, hidden: ReadonlySet<number>): Geometry3D {
  const total = layers.reduce((sum, { mesh }) => sum + mesh.points, 0);
  const positions = new Float32Array(total * 3), normals = new Float32Array(total * 3), bones = new Uint8Array(total * 4), weights = new Uint8Array(total * 4), colors = new Uint8Array(total * 4), finishes = new Uint8Array(total * 4), indices: number[] = [];
  let base = 0;
  for (const { mesh, colors: palette, move } of layers) {
    positions.set(mesh.positions, base * 3);
    normals.set(mesh.normals, base * 3);
    for (let i = 0; i < mesh.points; i++) {
      const at = base + i, x = at * 3;
      move?.(positions, x, normals);
      if (feminine && mesh.joints[i * 2] !== HEAD) { positions[x] = slimmer(positions[x], positions[x + 1]); }
      bones[at * 4] = mesh.joints[i * 2]; bones[at * 4 + 1] = mesh.joints[i * 2 + 1];
      weights[at * 4] = mesh.share[i]; weights[at * 4 + 1] = 255 - mesh.share[i];
      const color = palette[mesh.paint[i]];
      colors[at * 4] = color >> 16; colors[at * 4 + 1] = color >> 8; colors[at * 4 + 2] = color; colors[at * 4 + 3] = mesh.light[i];
      finishes.set(SURFACES[mesh.finish[i]], at * 4);
    }
    const { indices: from, region } = mesh;
    for (let i = 0; i < from.length; i += 3) {
      if (hidden.size && hidden.has(region[from[i]]) && hidden.has(region[from[i + 1]]) && hidden.has(region[from[i + 2]])) { continue; }
      indices.push(base + from[i], base + from[i + 1], base + from[i + 2]);
    }
    base += mesh.points;
  }
  return new Geometry3D({ positions, normals, joints: bones, weights, colors, colors1: finishes, indices: total > 65535 ? Uint32Array.from(indices) : Uint16Array.from(indices) });
}
const HEAD = labels.indexOf("head"), ARM_L = labels.indexOf("armL");

/** What each paint is on someone: the skin and a thing's own colors, then the fixed ones. */
const paletteOf = (skin: number, own: (number | undefined)[], brow = FIXED.brow) => PAINTS.map((name, i) => (i === 0 ? skin : i <= CHANNELS.length ? own[i - 1] ?? 0xffffff : name === "brow" ? brow : FIXED[name] ?? 0xff00ff));

interface Shape { geometry: Geometry3D; tall: number; users: number; }
/** The effects a look's geometry has, and where they start on it. */
interface Anchor { id: string; color: number; other: number; at: [number, number, number][]; }
const anchors = new WeakMap<Geometry3D, Anchor[]>();
const heightOf = ({ positions }: Geometry3D) => { let top = 0; for (let i = 1; i < positions.length; i += 3) { top = Math.max(top, positions[i]); } return top; };
const shapes = new Map<string, Promise<Shape>>();
/** Keeps a shape as long as someone has it. */
function borrow(key: string, make: () => Promise<Geometry3D>): Promise<Shape> {
  if (!shapes.has(key)) { shapes.set(key, make().then((geometry) => ({ geometry, tall: heightOf(geometry), users: 0 }))); }
  return shapes.get(key).then((shape) => { shape.users++; return shape; });
}
function giveBack(key: string, shape: Shape) {
  if (--shape.users > 0) { return; }
  // somebody can come back with the same look soon, like after a match
  setTimeout(() => { if (shape.users === 0 && shapes.has(key)) { shapes.delete(key); shape.geometry.destroy(); } }, 20_000);
}

/** All of a look but its face. */
async function dress(look: Look): Promise<Geometry3D> {
  const slots = SLOTS.filter((slot) => slot !== "face" && look.wear[slot]);
  const [body, ...worn] = await Promise.all([loadAvatar("body"), ...slots.map((slot) => loadAvatar(look.wear[slot].id))]);
  const things = new Map<Slot, AvatarFile>();
  slots.forEach((slot, i) => { if (worn[i]) { things.set(slot, worn[i]); } });
  if (!body) { throw new Error("no body"); }
  const hat = things.get("headwear"), hair = things.get("hair"), closed = hat?.fit === "closed", hidden = new Set([...things.values()].flatMap(({ hides }) => hides));
  const pack = things.get("back"), top = things.get("top");
  // long hair goes behind a hood, or behind what's on their back
  const push = Math.max(top?.push ?? 0, pack?.push ? pack.push + (top?.back ?? 0) : 0);
  const layers: Layer[] = [{ mesh: body.meshes.full, colors: paletteOf(look.skin, []) }], effects: Anchor[] = [];
  for (const [slot, file] of things) {
    // hair can't stay in a helmet, and clips have nothing to hold on to
    if (hat?.fit === "all" && (slot === "hair" || slot === "clip" || slot === "ears")) { continue; }
    if (slot === "clip" && (!hair || closed)) { continue; }
    const mesh = slot === "hair" && closed ? file.meshes.hat ?? file.meshes.full : slot === "ears" && closed ? file.meshes.hat ?? file.meshes.full : file.meshes.full;
    const worn = look.wear[slot], move = fitted(slot, file, things, push), effect = EFFECTS[worn.id];
    layers.push({ mesh, colors: paletteOf(look.skin, CHANNELS.map((channel) => colorOf(worn, channel))), move });
    if (effect) {
      const at = effect.at.map((point): [number, number, number] => {
        const p = Float32Array.from(point, (x) => x * EFFECT_SCALE);
        move?.(p, 0, new Float32Array([0, 0, 1]));
        if (look.body === "feminine" && effect.bone !== "head") { p[0] = slimmer(p[0], p[1]); }
        return [p[0], p[1], p[2]];
      });
      const color = colorOf(worn, "primary") ?? 0xffffff;
      effects.push({ id: worn.id, color, other: colorOf(worn, "secondary") ?? color, at });
    }
  }
  const geometry = merge(layers, look.body === "feminine", hidden);
  if (effects.length) { anchors.set(geometry, effects); }
  return geometry;
}
/** A face, whose brows have the hair's color. */
async function faceOf(look: Look, id: string): Promise<Geometry3D> {
  const file = await loadAvatar(id) ?? await loadAvatar("face-friendly"), hair = look.wear.hair;
  if (!file) { throw new Error("no face"); }
  return merge([{ mesh: file.meshes.full, colors: paletteOf(look.skin, [], hair ? mixColor(colorOf(hair, "primary"), 0x26161c, 0.45) : undefined) }], false, new Set());
}

/** Loads everything a look needs, for what has to be there at once. */
export const preloadLook = (look: Look) => Promise.all(["body", ...Object.values(look.wear).map(({ id }) => id)].map(loadAvatar));

export type Avatar = ReturnType<typeof createAvatar>;
/** One character. It's empty until its models are here, then stays as it was until the next look is ready. */
export function createAvatar(first: Look) {
  const node = new Container3D();
  let look = first, shown: { key: string; shape: Shape; mesh: Mesh3D } | null = null, face: typeof shown = null, wantedFace = look.wear.face.id, skeleton = skeletonOf(look.body === "feminine"), dead = false;
  let ready: Promise<void> = Promise.resolve(), settled = false, effects: AvatarEffect[] = [], bones = rigs[look.body === "feminine" ? 1 : 0], last = [0.8, 0];
  const animate = (time: number, moving = 0) => {
    last = [time, moving];
    for (const effect of effects) { effect.animate(skeleton, bones[effect.bone], time, moving); }
  };
  const dropEffects = () => { for (const effect of effects) { effect.destroy(); } effects = []; };

  async function put(kind: "body" | "face", key: string, make: () => Promise<Geometry3D>, skeleton: Skeleton) {
    const shape = await borrow(key, make), old = kind === "body" ? shown : face, late = dead || (kind === "body" ? wanted !== key : wantedKey !== key);
    if (late) { giveBack(key, shape); return; }
    const next = { key, shape, mesh: new Mesh3D({ geometry: shape.geometry, material: vinyl(), skeleton, castShadow: kind === "body" }) };
    node.addChild(next.mesh);
    if (kind === "body") {
      shown = next;
      dropEffects();
      bones = rigs[look.body === "feminine" ? 1 : 0];
      effects = (anchors.get(shape.geometry) ?? []).map(({ id, color, other, at }) => createEffect(id, color, other, at));
      for (const effect of effects) { node.addChild(effect.node); }
      animate(last[0], last[1]);
    } else { face = next; }
    if (old) { old.mesh.destroy(); giveBack(old.key, old.shape); }
  }
  let wanted = "", wantedKey = "";
  function showFace(id: string) {
    const key = `face/${id}/${look.skin}/${look.wear.hair ? colorOf(look.wear.hair, "primary") : ""}/${look.body}`;
    if (key === wantedKey) { return Promise.resolve(); }
    wantedKey = key; wantedFace = id;
    return put("face", key, () => faceOf(look, id), skeleton);
  }
  function wear(next: Look) {
    const { face: _, ...rest } = next.wear, key = packLook({ ...next, wear: rest });
    if (next.body !== look.body) {
      // the bones are elsewhere, so both meshes are made again
      skeleton = skeletonOf(next.body === "feminine");
      wantedKey = "";
      dropEffects();
    }
    look = next;
    const jobs: Promise<void>[] = [];
    if (key !== wanted) { wanted = key; jobs.push(put("body", key, () => dress(next), skeleton)); }
    jobs.push(showFace(next.wear.face.id));
    ready = Promise.all(jobs).then(() => {}).catch((err) => { console.warn(`guest: ${err}`); wanted = wantedKey = ""; }).then(() => { settled = true; });
  }
  wear(first);
  return {
    node,
    /** Whether the first look is on, or can't be loaded. */
    get settled() { return settled; },
    /** How high they are with what's on their head. */
    get tall() { return shown?.shape.tall ?? 1; },
    /** Once everything it was asked to wear is on. */
    get ready() { return ready; },
    get look() { return look; },
    get skeleton() { return skeleton; },
    get feminine() { return look.body === "feminine"; },
    wear,
    /** Moves the lights of accessories along with the pose. `moving` is 0 standing and 1 walking. */
    animate,
    /** Shows another face for a while, or their own again with null. */
    express(id: string | null) { const next = id ?? look.wear.face.id; if (next !== wantedFace) { showFace(next).catch(() => {}); } },
    destroy() {
      dead = true;
      dropEffects();
      for (const each of [shown, face]) { if (each) { giveBack(each.key, each.shape); } }
      node.destroy({ children: true });
    },
  };
}
export { REGIONS };
