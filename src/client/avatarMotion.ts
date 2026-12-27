/**
 * How guests move: every bone's turn for this moment, from what they're doing. There are no recorded clips, so steps fit how fast somebody
 * walks, and a pose flows into the next one from wherever it is. It's only math on arrays: tests and the review room use it as the game does.
 * Turns are in radians. Around x a leg swings back and a body bows, around z the left arm goes up and the right one down.
 */
import type { Emote } from "../shared/emotes.js";
import { BONES } from "./avatarRig.js";

export interface Moment {
  /** Seconds, and a number of their own so guests don't breathe in step. */
  time: number; seed: number;
  /** 0 to 1, how much they walk, and where in the stride, in radians. */
  gait: number; stride: number;
  /** 0 to 1, how much they sit. */
  sit: number;
  /** Turning on the spot or in a curve, in radians a second. */
  turning?: number;
  /** What they do and since when. */
  emote?: Emote | null; since?: number;
  /** Where the left hand goes, from the guest's feet, and how much of the way. The arm stretches a little to get there. */
  hand?: { x: number; y: number; z: number } | null; reach?: number;
  /** Both hands hold something up in front, 0 to 1. */
  hold?: number;
  /** How far they lean forward, or back below 0, in radians. */
  lean?: number;
  /** How far the head tilts back, for a camera that looks down at them. */
  up?: number;
  /** Less of everything that isn't needed, for who asked for that. */
  calm?: boolean;
}

const at = Object.fromEntries(BONES.map(([name], i) => [name, i])) as Record<string, number>;
const { hips, chest, head, armL, foreL, handL, armR, foreR, handR, thighL, shinL, footL, thighR, shinR, footR, eyeL, eyeR, tail, back, hem } = at;
export const BONE = at;
/** How far arms hang down from where they're modeled. */
const ARMS_DOWN = 0.03;
/** How high the hips are over what someone sits on. */
export const SEATED = 0.082;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
/** Up and down again: 0 at both ends, with soft edges of `edge` seconds. */
const during = (t: number, long: number, edge = 0.25) => ease(t / edge) * ease((long - t) / edge);
const hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

/** Three turns for each bone, and more for a few. */
export interface Pose { turns: Float32Array; /** How far the hips and the whole guest are moved. */ hips: [number, number, number]; /** How open the eyes are. */ eyes: number; breath: number; /** How far a top's hem swings out in front and behind, and lifts. */ hem: [wide: number, up: number]; /** How much longer the arms are, left and right. */ stretch: [number, number]; }
export const createPose = (): Pose => ({ turns: new Float32Array(BONES.length * 3), hips: [0, 0, 0], eyes: 1, breath: 0, hem: [1, 0], stretch: [1, 1] });

/** Whether they blink right now: every few seconds, sometimes twice. */
function eyesAt(time: number, seed: number): number {
  const beat = 3.1 + hash(seed) * 1.6, n = Math.floor(time / beat), into = time - n * beat, start = hash(n + seed) * (beat - 0.6);
  const once = (from: number) => { const t = (into - from) / 0.15; return t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0; };
  return 1 - 0.94 * Math.min(1, 1.6 * Math.max(once(start), hash(n * 3 + seed) > 0.75 ? once(start + 0.24) : 0));
}

const UPPER = Math.hypot(...[0, 1, 2].map((k) => BONES[foreL][2][k] - BONES[armL][2][k])), LOWER = Math.hypot(...[0, 1, 2].map((k) => BONES[handL][2][k] - BONES[foreL][2][k]));

/** Fills `pose`. `rest` is where the bones are by themselves, as in `restOf`. */
export function poseAt(m: Moment, pose: Pose): Pose {
  const { turns: r } = pose, { time, seed, gait, stride, sit } = m, quiet = m.calm ? 0.25 : 1;
  r.fill(0);
  pose.hips = [0, 0, 0]; pose.stretch = [1, 1];
  pose.hem = [1 + 0.3 * gait * Math.abs(Math.sin(stride)) + 0.12 * sit, 0.03 * sit];
  const set = (bone: number, x: number, y = 0, z = 0) => { r[bone * 3] += x; r[bone * 3 + 1] += y; r[bone * 3 + 2] += z; };
  const stand = 1 - sit, beat = time * 1.9 + seed * 6.3, breath = Math.sin(beat);
  pose.breath = breath * quiet;

  // --- standing and breathing ---
  const still = 1 - gait;
  set(chest, 0.012 * breath * quiet);
  for (const [arm, side] of [[armL, 1], [armR, -1]] as const) { set(arm, 0, 0, side * (-ARMS_DOWN + 0.025 * breath * quiet * still)); }
  // the weight goes from one foot to the other
  const shift = Math.sin(time * 0.55 + seed * 9) * still * stand * quiet;
  set(hips, 0, 0, shift * 0.018); set(chest, 0, 0, -shift * 0.03); set(head, 0, 0, shift * 0.022);
  // now and then they look around
  const slow = time * 0.23 + seed * 5, n = Math.floor(slow), into = slow - n, glance = (hash(n + seed) - 0.5) * 2, before = (hash(n - 1 + seed) - 0.5) * 2;
  const looking = mix(before, glance, ease(into / 0.14)) * (Math.abs(glance) > 0.3 ? 1 : 0.4);
  set(head, 0.02 * breath * quiet - Math.abs(looking) * 0.03, looking * 0.42 * mix(0.35, 1, still) * quiet, looking * 0.05);

  // --- walking ---
  if (gait > 0.001) {
    const s = Math.sin(stride), c = Math.cos(stride);
    for (const [thigh, shin, foot, side] of [[thighL, shinL, footL, 1], [thighR, shinR, footR, -1]] as const) {
      const swing = s * side, lifting = Math.max(0, c * side);
      set(thigh, (-swing * 0.72 - 0.10 * lifting) * gait);
      set(shin, (0.16 + lifting * 0.95) * gait);
      set(foot, (swing * 0.28 - lifting * 0.2) * gait);
    }
    set(armL, s * 0.62 * gait, 0, -0.04 * gait); set(armR, -s * 0.62 * gait, 0, 0.04 * gait);
    set(foreL, (-0.42 + Math.min(0, s) * 0.3) * gait); set(foreR, (-0.42 - Math.max(0, s) * 0.3) * gait);
    set(hips, 0.05 * gait, s * 0.10 * gait, c * 0.035 * gait); set(chest, 0.05 * gait, -s * 0.18 * gait, -c * 0.05 * gait); set(head, -0.07 * gait, s * 0.07 * gait, c * 0.02 * gait);
    pose.hips[1] += (Math.abs(s) * -0.016 + 0.010) * gait;
    set(tail, (-0.16 - 0.10 * Math.cos(stride * 2)) * gait, 0, -s * 0.06 * gait); set(back, 0.05 * Math.cos(stride * 2) * gait);
  }
  const turning = clamp((m.turning ?? 0) / 9, -1, 1);
  set(head, 0, turning * 0.28); set(tail, 0, 0, turning * 0.22); set(chest, 0, 0, -turning * 0.05);

  // --- sitting ---
  if (sit > 0.001) {
    const swingL = Math.sin(time * 1.3 + seed * 4) * 0.10 * quiet, swingR = Math.sin(time * 1.3 + seed * 4 + 1.4) * 0.10 * quiet;
    set(thighL, -1.46 * sit, 0.10 * sit); set(thighR, -1.46 * sit, -0.10 * sit);
    set(shinL, (1.30 + swingL) * sit); set(shinR, (1.30 + swingR) * sit);
    set(footL, 0.12 * sit); set(footR, 0.12 * sit);
    set(hem, -0.2 * sit);
    set(armL, -0.42 * sit, 0, -0.10 * sit); set(armR, -0.42 * sit, 0, 0.10 * sit);
    set(foreL, -0.65 * sit); set(foreR, -0.65 * sit);
    pose.hips[1] += (SEATED - BONES[hips][2][1]) * sit;
  }

  // --- saying something without words ---
  if (m.emote) {
    const t = m.since ?? 0;
    if (m.emote === "wave") {
      const on = during(t, 2.2, 0.3), w = Math.sin(t * 11);
      pose.stretch[1] = 1 + 0.3 * on;
      set(armR, -0.45 * on, 0, -1.60 * on); set(foreR, 0, 0, (-0.62 + w * 0.36) * on); set(head, 0, -0.06 * on, -0.12 * on); set(chest, 0, 0, 0.05 * on);
    } else if (m.emote === "cheer") {
      const on = during(t, 2, 0.22), hop = Math.abs(Math.sin(t * 7));
      pose.stretch = [1 + 0.32 * on, 1 + 0.32 * on];
      set(armL, -0.35 * on, 0, (1.60 + hop * 0.22) * on); set(armR, -0.35 * on, 0, -(1.60 + hop * 0.22) * on); set(foreL, 0, 0, 0.55 * on); set(foreR, 0, 0, -0.55 * on);
      set(head, -0.16 * on); set(thighL, -0.25 * (1 - hop) * on * stand); set(thighR, -0.25 * (1 - hop) * on * stand); set(shinL, 0.5 * (1 - hop) * on * stand); set(shinR, 0.5 * (1 - hop) * on * stand); set(footL, -0.25 * (1 - hop) * on * stand); set(footR, -0.25 * (1 - hop) * on * stand);
      pose.hips[1] += (hop * 0.13 - 0.018 * (1 - hop)) * on * quiet; set(tail, -0.4 * hop * on);
    } else if (m.emote === "laugh") {
      const on = during(t, 2.4, 0.25), shake = Math.sin(t * 24);
      set(chest, (0.14 + shake * 0.025) * on); set(head, (-0.20 + shake * 0.06) * on); set(armL, -0.75 * on, 0, -0.30 * on); set(armR, -0.75 * on, 0, 0.30 * on); set(foreL, -1.35 * on, 0, -0.45 * on); set(foreR, -1.35 * on, 0, 0.45 * on);
      pose.hips[1] += Math.abs(shake) * 0.006 * on;
    } else if (m.emote === "dance") {
      const on = ease(t / 0.4), b = t * 6.4, s = Math.sin(b), bob = Math.abs(Math.cos(b)), turn = Math.sin(b / 4);
      set(hips, 0, s * 0.22 * on, s * 0.13 * on); set(chest, 0, -s * 0.30 * on, -s * 0.20 * on); set(head, 0.10 * (bob - 0.5) * on, turn * 0.3 * on, s * 0.12 * on);
      set(armL, (-0.7 + s * 0.6) * on, 0, (0.75 + s * 0.55) * on); set(armR, (-0.7 - s * 0.6) * on, 0, (-0.75 + s * 0.55) * on); set(foreL, -1.1 * on); set(foreR, -1.1 * on);
      const bend = (1 - bob) * 0.32 * on * stand;
      set(thighL, -bend - Math.max(0, s) * 0.45 * on * stand, 0, -s * 0.13 * on); set(thighR, -bend - Math.max(0, -s) * 0.45 * on * stand, 0, -s * 0.13 * on);
      set(shinL, bend * 2 + Math.max(0, s) * 0.8 * on * stand); set(shinR, bend * 2 + Math.max(0, -s) * 0.8 * on * stand); set(footL, -bend); set(footR, -bend);
      pose.hips[0] += s * 0.022 * on; pose.hips[1] += (bob * 0.02 - 0.014) * on; set(tail, 0, 0, -s * 0.2 * on);
    } else if (m.emote === "clap") {
      const on = during(t, 2.4, 0.25), open = Math.abs(Math.sin(t * 10.5));
      set(armL, -1.15 * on, 0, (-0.30 + open * 0.30) * on); set(armR, -1.15 * on, 0, (0.30 - open * 0.30) * on); set(foreL, -0.55 * on, 0, -0.62 * on); set(foreR, -0.55 * on, 0, 0.62 * on);
      set(head, -0.05 * on, 0, Math.sin(t * 5.2) * 0.06 * on); pose.hips[1] += open * 0.006 * on;
    } else {
      const on = during(t, 1.6, 0.2), n = Math.sin(t * 9.4 - 0.4);
      set(head, (0.05 + n * 0.14) * on); set(chest, (0.03 + n * 0.03) * on); set(tail, -n * 0.1 * on);
    }
  }

  if (m.up) { set(head, -m.up); }
  const lean = m.lean ?? 0;
  if (lean) { set(chest, lean); set(head, lean < 0 ? lean : -lean * 0.45); }

  // --- things in their hands ---
  const hold = m.hold ?? 0;
  if (hold > 0) {
    for (const [arm, fore, side] of [[armL, foreL, 1], [armR, foreR, -1]] as const) {
      for (const [bone, x, z] of [[arm, -0.95, -0.12 - ARMS_DOWN], [fore, -0.75, -0.42]] as const) { r[bone * 3] = mix(r[bone * 3], x, hold); r[bone * 3 + 1] *= 1 - hold; r[bone * 3 + 2] = mix(r[bone * 3 + 2], side * z, hold); }
    }
  }
  const reach = m.reach ?? 0;
  if (m.hand && reach > 0) { reachFor(m.hand, reach, pose); }

  pose.eyes = m.emote === "laugh" ? 1 : eyesAt(time, seed);
  return pose;
}

/** Turns the left arm so its hand is at a point: the elbow bends down and out, and what's too far makes the arm longer. */
function reachFor(to: { x: number; y: number; z: number }, amount: number, pose: Pose) {
  const [sx, sy, sz] = BONES[armL][2], v = [to.x - sx, to.y - sy - pose.hips[1], to.z - sz], far = Math.max(0.02, Math.hypot(...v)), long = Math.min(1.7, Math.max(1, far / ((UPPER + LOWER) * 0.985)));
  const a = UPPER * long, b = LOWER * long, d = Math.min(far, (a + b) * 0.999), bend = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), elbow = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  // where the arm hangs by itself, so turns count from there
  const lean = Math.atan2(BONES[handL][2][0] - sx, sy - BONES[handL][2][1]);
  // first forward (x), then out to the side (z), as the turns are put together
  const flat = Math.hypot(v[1], v[2]), x = Math.atan2(-v[2], -v[1]), z = Math.atan2(v[0], flat), { turns: r } = pose;
  const put = (i: number, value: number) => { r[i] = mix(r[i], value, amount); };
  put(armL * 3, x + bend); put(armL * 3 + 1, 0); put(armL * 3 + 2, z - lean);
  put(foreL * 3, -elbow); put(foreL * 3 + 1, 0); put(foreL * 3 + 2, 0);
  pose.stretch[0] = mix(1, long, amount);
}

/** Anything a skeleton's arrays can take. */
export interface Bones { localPosition: Float32Array; localRotation: Float32Array; localScale: Float32Array; dirty: boolean; }
/** Gives the bones their turns. `rest` is `restOf()` of the body. */
export function applyPose({ turns, hips: moved, eyes, breath, hem: [wide, up], stretch }: Pose, bones: Bones, rest: readonly (readonly [number, number, number])[]) {
  const { localPosition: p, localRotation: q, localScale: s } = bones;
  for (let i = 0; i < rest.length; i++) {
    const longer = i === foreL || i === handL ? stretch[0] : i === foreR || i === handR ? stretch[1] : 1;
    for (let k = 0; k < 3; k++) { p[i * 3 + k] = rest[i][k] * longer + (i === hips ? moved[k] : 0); }
    // x, then z, then y last: R = Ry * Rx * Rz
    const x = turns[i * 3] / 2, y = turns[i * 3 + 1] / 2, z = turns[i * 3 + 2] / 2, cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
    q[i * 4] = cy * sx * cz + sy * cx * sz; q[i * 4 + 1] = sy * cx * cz - cy * sx * sz; q[i * 4 + 2] = cy * cx * sz - sy * sx * cz; q[i * 4 + 3] = cy * cx * cz + sy * sx * sz;
  }
  for (const eye of [eyeL, eyeR]) { s[eye * 3 + 1] = eyes; }
  s[hem * 3] = 1 + (wide - 1) * 0.3; s[hem * 3 + 2] = wide; p[hem * 3 + 1] += up;
  s[chest * 3] = 1 + breath * 0.006; s[chest * 3 + 2] = 1 + breath * 0.014;
  // the head and arms don't breathe along
  for (const bone of [head, armL, armR]) { s[bone * 3] = 1 / s[chest * 3]; s[bone * 3 + 2] = 1 / s[chest * 3 + 2]; }
  bones.dirty = true;
}
