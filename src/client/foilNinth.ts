/*
 * The worlds of the 9th century's rare cards. What the functions in them are for, and what they can use, is in foil.ts.
 * The foil on them is the pattern of whoever the card belongs to: each of the six civilizations has its own, whatever its color.
 * All super rares of this set share a frame of worlds on a string, with two of them passing in front of each other in the corners.
 */
import { SHINE } from "./foilSeventh.js";

/** The six patterns, each as (how much of a line is here, a number for the piece it's on), and what lights them. */
const HOUSES = `
/** Pieces of broken glass: distance to the edge between two, and a number for this one. */
vec2 shards(vec2 q) {
  vec2 id = floor(q), f = fract(q); float near = 9.0, next = 9.0, h = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), k = hash2(id + o); float d = length(o + k - f); if (d < near) { next = near; near = d; h = k.x; } else if (d < next) { next = d; } }
  return vec2(next - near, h);
}
/** Solaryn Dominion: suns in rows, each with twelve rays. */
vec2 dominion(vec2 p) {
  vec2 q = p * 2.3; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q) - 0.5; float r = length(f), ray = abs(fract(atan(f.y, f.x) / TAU * 12.0) - 0.5) * r * 0.52;
  return vec2(max(max(ramp(0.022, 0.0, abs(r - 0.43)), ramp(0.018, 0.0, abs(r - 0.15))), ramp(0.016, 0.0, ray) * step(0.19, r) * step(r, 0.38)), hash(floor(q)));
}
/** Vaelari Clans: crystal, broken along its faults. */
vec2 clans(vec2 p) { vec2 s = shards(turn(0.4) * p * vec2(2.0, 3.0)); return vec2(ramp(0.09, 0.0, s.x), s.y); }
/** Obsidian Covenant: plates laid like bricks, with a rivet at each end. */
vec2 covenant(vec2 p) {
  vec2 q = p * vec2(1.7, 3.2); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q) - 0.5; float d = box(f, vec2(0.47, 0.43), 0.10), rivet = length(vec2((abs(f.x) - 0.36) * 1.7, f.y)) - 0.06;
  return vec2(max(ramp(0.045, 0.0, abs(d)), ramp(0.05, 0.0, rivet)), hash(floor(q)));
}
/** Aetherion Order: stars, and the lines that make figures of them. */
vec2 order(vec2 p) {
  vec2 q = p * 2.1, id = floor(q), here = id + 0.2 + 0.6 * hash2(id); float lines = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = id + vec2(x, y), s = o + 0.2 + 0.6 * hash2(o); lines = max(lines, ramp(0.024, 0.0, seg(q, here, s)) * step(0.45, hash(o + id)) * 0.8); lines = max(lines, ramp(0.09, 0.03, length(q - s))); lines = max(lines, ramp(0.02, 0.0, abs(length(q - s) - 0.16)) * step(0.7, hash(o + 5.0))); }
  return vec2(lines, hash(id));
}
/** Thalassian Houses: scales, one row over the other. */
vec2 houses(vec2 p) {
  vec2 q = p * vec2(2.8, 4.4); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 f = vec2(fract(q.x) - 0.5, fract(q.y)); float r = length(vec2(f.x, f.y * 0.62));
  return vec2(max(ramp(0.05, 0.0, abs(r - 0.50)), ramp(0.03, 0.0, abs(r - 0.36)) * 0.45), hash(vec2(floor(q.x), row)));
}
/** Silent Architects: a labyrinth with no way in. */
vec2 architects(vec2 p) {
  vec2 q = p * 3.3, id = floor(q), f = fract(q) - 0.5; if (hash(id) > 0.5) { f.x = -f.x; }
  vec2 a = abs(f + 0.5), b = abs(f - 0.5); float d = min(abs(max(a.x, a.y) - 0.5), abs(max(b.x, b.y) - 0.5));
  return vec2(max(ramp(0.075, 0.02, d), ramp(0.03, 0.0, abs(d - 0.17)) * 0.5), hash(id + 3.0));
}
/** What a pattern looks like in the light: a band of it runs over the card as it leans. */
vec3 lit(vec2 pattern, vec2 p, vec3 color, vec2 way) {
  float run = pow(0.5 + 0.5 * sin(dot(p, way) + pattern.y * 1.4 + dot(uTilt, vec2(4.8, 3.6))), 5.0);
  return mix(color, rainbow(pattern.y * 0.35 + dot(p, way) * 0.14 + dot(uTilt, vec2(0.6))), 0.42) * pattern.x * (0.08 + run * 0.8);
}
/** Dust, embers or spray in front of the card, in two layers. */
vec3 drift(vec3 color, vec2 way) { return color * (motes(at(-0.45), 2.9, way, 0.08) + motes(at(-0.85) + 4.0, 1.8, way * 0.7 * vec2(-1.0, 1.0), 0.06)); }
/** A ring seen from the side: q from its middle, how wide, how flat, how thick. The part in front is brighter. */
float hoop(vec2 q, float size, float flat_, float wide) { float r = length(q * vec2(1.0, 1.0 / flat_)); return ramp(wide, 0.0, abs(r - size)) * (0.55 + 0.45 * ramp(-0.1, 0.1, q.y)); }
/** The black of an eclipse with its light around it. */
float corona(vec2 q, float size, float turning) {
  float r = length(q), a = atan(q.y, q.x) + turning, stream = 0.5 + 0.3 * sin(a * 7.0 + uTime * 0.3) + 0.2 * sin(a * 17.0 - uTime * 0.5);
  return exp(-max(r - size, 0.0) * (9.0 - 5.0 * stream)) * step(size, r) + ramp(0.025, 0.0, abs(r - size)) * 0.8;
}
`;

/** The frame of the super rares: two lines, worlds on a string between them, and an eclipse in three corners. */
const WORLDS_ON_A_STRING = `
vec3 goldLines(vec3 c, float edge, float smoothing) {
  vec2 q = abs(vP), corner = vec2(1.0, 1.38667) - 0.135 - q; bool upright = q.x > q.y - 0.38667;
  float along = (upright ? vP.y : vP.x) * 7.0, number = floor(along), size = 0.009 + 0.008 * step(0.6, hash(vec2(number, upright ? 1.0 : 2.0)));
  float bead = length(vec2((fract(along) - 0.5) / 7.0, edge + 0.053)) - size, line = min(min(abs(edge + 0.022) - 0.006, abs(edge + 0.084) - 0.004), min(abs(edge + 0.053) - 0.0015, bead));
  if (vP.x > 0.0 || vP.y > 0.0) {
    float big = length(corner), small = length(corner - vec2(0.034, 0.030));
    c = mix(c, TRIM * 0.10, ramp(0.004, -0.004, big - 0.088)); line = max(line, 0.088 - big);
    line = min(min(line, abs(big - 0.088) - 0.005), max(small - 0.044, big - 0.088));
  }
  float run = atan(vP.y, vP.x) / TAU + dot(uTilt, vec2(0.16, 0.12)), gleam = pow(0.5 + 0.5 * sin(run * TAU * 3.0 - uTime * 0.7), 5.0);
  // each world has its day, one after the other
  float day = pow(0.5 + 0.5 * sin(number * 0.7 - uTime * 0.9 + (upright ? 0.0 : 2.0)), 10.0) * ramp(0.004, -0.004, bead);
  vec3 gold = mix(TRIM * 0.62, vec3(1.0, 0.96, 0.84), gleam) + (rainbow(run * 3.0) - 0.4) * 0.16;
  c *= 1.0 - 0.6 * ramp(-0.1, -0.06, edge);
  c += TRIM * (exp(-max(line, 0.0) * 45.0) * (0.12 + gleam * 0.4));
  return mix(c, gold + day * 0.6, ramp(smoothing, -smoothing * 0.5, line));
}
/** Light on the figure. Faces are painted finely: dark parts get more of it than bright ones. */
vec3 polish(vec2 p, vec3 color) {
  float light = dot(color, vec3(0.35, 0.45, 0.2)), band = pow(0.5 + 0.5 * sin(dot(p, vec2(4.0, 3.4)) + light * 3.0 + dot(uTilt, vec2(5.0, 4.0)) - uTime * 0.5), 5.0);
  return mix(TRIM, rainbow(dot(p, vec2(0.6, 0.8)) + dot(uTilt, vec2(0.7, 0.5))), 0.5) * (0.02 + band * 0.22) * ramp(0.8, 0.25, light);
}
/** The pattern of its people, with everything a super rare has over it. */
vec3 rich(vec2 pattern, vec2 p, vec3 color, vec2 way) {
  vec3 colors = prism(pattern.y * 0.4 + dot(p, vec2(0.35, 0.3)));
  return lit(pattern, p, color, way) * 1.15 + mix(colors, color, 0.45) * sweep(p, normalize(way), 5.4) * 0.36 + glitter(p, 23.0) * 0.8 + sparks(p, 3.3) * mix(vec3(1), colors, 0.3);
}
`;
const RARE = `${SHINE}${HOUSES}`;
/** The frame is in the color of the card, so that comes first. */
const hero = (trim: string) => `
#define SUPER
#define ALIVE 0.64
${SHINE}${HOUSES}
const vec3 TRIM = ${trim};
${WORLDS_ON_A_STRING}`;

export const ninthWorlds = (): Record<string, string> => ({
  // Seraphon: strokes of his blade hang in the air, always two at once, under two suns
  "cindra-seraphon": `${RARE}
const vec3 TRIM = vec3(1.0, 0.74, 0.34);
vec3 scene() {
  vec3 c = vec3(1.0, 0.72, 0.32) * (corona(at(4.8) - MID - vec2(-0.62, -0.55), 0.26, 0.0) + corona(at(5.0) - MID - vec2(0.66, -0.40), 0.18, 2.0)) * 0.8;
  for (int i = 0; i < 6; i++) {
    float n = float(i), when = uTime * 0.30 + floor(n / 2.0) * 0.333, id = floor(when), t = fract(when), side = mod(n, 2.0) * 2.0 - 1.0, h = hash(vec2(id, floor(n / 2.0)));
    vec2 q = turn(h * TAU + side * 1.2) * (at(3.4 - n * 0.35) - MID - vec2(side * 0.15, 0.0)); float a = atan(q.y, q.x), drawn = ramp(0.0, 0.12, t) * 3.0 - 1.5, thin = ramp(1.5, 0.3, abs(a)) * 0.055;
    c += mix(vec3(1.0, 0.62, 0.22), vec3(1.0, 0.96, 0.8), ramp(0.06, 0.0, abs(length(q) - 0.95))) * ramp(thin + 0.01, 0.0, abs(length(q) - 0.95)) * step(a, drawn) * ramp(0.75, 0.15, t) * 1.5;
  }
  return c;
}
vec3 foil(vec2 p) { return lit(dominion(p), p, vec3(1.0, 0.74, 0.32), vec2(2.0, 1.5)); }
vec3 front() { return drift(vec3(1.0, 0.70, 0.32), vec2(0.12, -0.35)); }
`,

  // Maeryn: the storm she was born in. Splinters of glass fly by, and lightning looks for the largest
  "mosshara-maeryn": `${RARE}
const vec3 TRIM = vec3(0.40, 1.0, 0.82);
vec3 scene() {
  vec3 c = vec3(0);
  for (int i = 0; i < 4; i++) {
    float n = float(i); vec2 q = turn(-0.5) * at(4.6 - n * 0.9) * (1.5 + n * 0.2) + vec2(uTime * (0.34 + n * 0.14), n * 3.1), id = floor(q), h = hash2(id + n * 7.0); vec2 f = turn(h.x * 1.2 - 0.6) * (fract(q) - 0.3 - 0.4 * h);
    float d = abs(f.x) * 0.55 + abs(f.y) * 2.4 - 0.10 - 0.07 * h.y, face = step(0.0, f.y) * 0.5 + 0.5; c += mix(vec3(0.20, 0.95, 0.78), vec3(0.95, 1.0, 0.85), face * h.x) * (ramp(0.012, -0.012, d) * (0.3 + 0.7 * face) + exp(-max(d, 0.0) * 14.0) * 0.18) * step(0.42, hash(id + 2.0));
  }
  float when = uTime * 0.45, flash = exp(-fract(when) * 6.0); vec2 b = at(4.0) - vec2(hash(vec2(floor(when), 1.0)) * 1.6 - 0.8, 0.0); b.x += (noise(vec2(b.y * 4.0, floor(when) * 9.0)) - 0.5) * 0.7 + (noise(vec2(b.y * 15.0, floor(when))) - 0.5) * 0.16;
  return c + vec3(0.75, 1.0, 0.92) * (ramp(0.02, 0.0, abs(b.x)) * 1.4 + exp(-abs(b.x) * 9.0) * 0.5) * flash;
}
vec3 foil(vec2 p) { return lit(clans(p), p, vec3(0.35, 1.0, 0.80), vec2(2.4, 1.2)); }
vec3 front() { return drift(vec3(0.60, 1.0, 0.85), vec2(-0.8, 0.18)); }
`,

  // General Mordek: the hammers of the forge behind him, in step
  "cindra-mordek": `${RARE}
const vec3 TRIM = vec3(1.0, 0.46, 0.24);
vec3 scene() {
  vec3 c = vec3(1.0, 0.30, 0.10) * ramp(0.4, 1.3, at(4.4).y) * 0.9;
  for (int i = 0; i < 3; i++) {
    float n = float(i); vec2 q = at(4.6 - n * 0.9); float x = q.x * (1.5 + n * 0.2) + n * 0.5, id = floor(x), beat = fract(uTime * 0.42 + mod(id, 2.0) * 0.5 + n * 0.17), fall = beat < 0.16 ? beat / 0.16 : 1.0 - ramp(0.35, 1.0, beat), low = -0.75 + fall * 0.85 - n * 0.06;
    float f = abs(fract(x) - 0.5), rod_ = ramp(0.09, 0.07, f) * step(q.y, low), head = ramp(0.01, -0.01, box(vec2((fract(x) - 0.5), q.y - low), vec2(0.30, 0.11), 0.03));
    c += vec3(1.0, 0.36, 0.12) * (ramp(0.02, 0.0, abs(f - 0.085)) * step(q.y, low) * 0.5 + ramp(0.03, 0.0, abs(q.y - low - 0.10)) * step(f, 0.30) * 1.4) + vec3(0.5, 0.16, 0.10) * (rod_ + head) * 0.35;
    float hit = beat > 0.16 ? exp(-(beat - 0.16) * 9.0) : 0.0; vec2 s = vec2(fract(x) - 0.5, q.y - 0.22 + n * 0.06); c += vec3(1.0, 0.72, 0.30) * hit * (exp(-length(s) * 5.0) + pow(max(0.0, cos(atan(s.y, s.x) * 9.0 + id)), 12.0) * exp(-length(s) * 3.0) * step(s.y, 0.0));
  }
  return c;
}
vec3 foil(vec2 p) { return lit(covenant(p), p, vec3(1.0, 0.45, 0.22), vec2(1.2, 2.6)); }
vec3 front() { return drift(vec3(1.0, 0.50, 0.20), vec2(0.15, -0.8)); }
`,

  // Elyssara: hours other people have lost float by, each with the sky it had
  "nocthra-elyssara": `${RARE}
const vec3 TRIM = vec3(0.78, 0.60, 1.0);
vec3 scene() {
  vec3 c = vec3(0.8, 0.7, 1.0) * motes(at(5.4), 6.0, vec2(0), 0.10);
  for (int i = 0; i < 4; i++) {
    float n = float(i); vec2 q = at(4.4 - n * 0.8) * (1.0 + n * 0.12) + vec2(n * 2.3, uTime * (0.05 + n * 0.02) + n), id = floor(q), h = hash2(id + n * 5.0), f = turn((h.x - 0.5) * 0.7 + sin(uTime * 0.4 + h.y * TAU) * 0.12) * (fract(q) - 0.35 - 0.3 * h);
    float d = max(abs(f.x) * 1.5 + abs(f.y) * 0.75, abs(f.x) * 1.9) - 0.21, hill = 0.03 + 0.05 * sin(f.x * 26.0 + h.x * 9.0) + 0.02 * sin(f.x * 61.0); if (hash(id + 8.0 + n) < 0.40) { continue; }
    vec3 sky = mix(vec3(0.46, 0.24, 1.0), mix(vec3(1.0, 0.55, 0.72), vec3(0.35, 0.95, 0.95), h.y), ramp(-0.22, 0.10, f.y)); sky += vec3(1.0, 0.9, 0.6) * ramp(0.045, 0.035, length(f - vec2(0.03, -0.06)));
    c += (mix(sky, vec3(0.05, 0.02, 0.12), step(hill, f.y)) * ramp(0.0, -0.02, d) + vec3(0.86, 0.74, 1.0) * (ramp(0.018, 0.0, abs(d)) + exp(-max(d, 0.0) * 16.0) * 0.25)) * (0.95 - n * 0.1);
  }
  return c;
}
vec3 foil(vec2 p) { return lit(order(p), p, vec3(0.76, 0.56, 1.0), vec2(1.8, 1.8)); }
vec3 front() { return drift(vec3(0.82, 0.66, 1.0), vec2(0.06, -0.20)); }
`,

  // Prince Vaelor: the tide stands up behind him, wave behind wave
  "vitrix-vaelor": `${RARE}
const vec3 TRIM = vec3(0.36, 0.92, 1.0);
vec3 scene() {
  vec3 c = vec3(0);
  for (int i = 0; i < 6; i++) {
    float n = float(i); vec2 q = at(4.8 - n * 0.6); float x = q.x * (1.3 + n * 0.12) + uTime * (0.22 + n * 0.05) * (mod(n, 2.0) * 2.0 - 1.0) + n * 2.0;
    float crest = -0.95 + n * 0.30 + 0.14 * sin(x * 2.2) + 0.05 * sin(x * 5.3 + uTime * 0.6), d = q.y - crest, foam = fbm(vec2(x * 4.0, d * 7.0));
    c = mix(c, c * 0.55, ramp(0.0, 0.10, d)); c += mix(vec3(0.10, 0.62, 0.95), vec3(0.85, 1.0, 1.0), ramp(0.07, 0.0, d)) * ramp(-0.012, 0.004, d) * ramp(0.32, 0.0, d) * (0.45 + 0.75 * foam);
  }
  return c;
}
vec3 foil(vec2 p) { return lit(houses(p), p, vec3(0.28, 0.86, 1.0), vec2(1.4, 2.4)); }
vec3 front() { return drift(vec3(0.62, 0.95, 1.0), vec2(0.20, -0.30)); }
`,

  // The Hollow Pilgrim: one door behind the other, and in the last one there's light
  "nocthra-pilgrim": `${RARE}
const vec3 TRIM = vec3(0.90, 0.72, 0.46);
vec3 scene() {
  vec3 c = vec3(1.0, 0.86, 0.60) * exp(-length((at(6.0) - MID) * vec2(1.6, 1.0)) * 3.6) * 1.3;
  for (int i = 0; i < 7; i++) {
    float n = float(i), t = fract(n / 7.0 + uTime * 0.035), size = 0.12 + t * t * 1.7; vec2 q = turn((hash(vec2(n, 3.0)) - 0.5) * 0.16) * (at(6.0 - t * 4.6) - MID) / size; q.x = abs(q.x);
    float arch = q.y < -0.35 ? length(q - vec2(0.0, -0.35)) - 0.62 : q.x - 0.62, d = abs(arch) - 0.055, joint = step(0.10, abs(fract((q.y < -0.35 ? atan(q.x, -0.35 - q.y) * 1.6 : q.y * 1.7)) - 0.5) * 2.0);
    c += mix(vec3(0.62, 0.42, 1.0), vec3(1.0, 0.80, 0.50), 1.0 - t) * (ramp(0.04, 0.0, abs(d)) + ramp(0.02, -0.02, d) * 0.34 * joint) * ramp(0.0, 0.2, t) * ramp(1.0, 0.7, t) * step(q.y, 1.1);
  }
  return c;
}
vec3 foil(vec2 p) { return lit(architects(p), p, vec3(0.88, 0.70, 0.48), vec2(1.6, 2.0)); }
vec3 front() { return drift(vec3(0.95, 0.80, 0.58), vec2(-0.10, -0.12)); }
`,

  // Leviathan-Class Worldship: light from far above, and its own kind passing below
  "vitrix-leviathan": `${RARE}
const vec3 TRIM = vec3(0.50, 0.96, 0.94);
vec3 scene() {
  vec2 far = at(4.8); vec3 c = vec3(0);
  float beam = 0.0; for (int i = 0; i < 4; i++) { float n = float(i), a = far.x + far.y * (0.32 + n * 0.10) + n * 0.7 + sin(uTime * 0.13 + n) * 0.3; beam += ramp(0.16, 0.0, abs(fract(a * 0.5) - 0.5)) * (0.5 + 0.5 * noise(vec2(a * 9.0, uTime * 0.2))); }
  c += vec3(0.30, 0.80, 1.0) * beam * ramp(1.2, -1.2, far.y) * 0.62;
  for (int i = 0; i < 5; i++) {
    float n = float(i), t = fract(uTime * (0.030 + n * 0.006) + n * 0.23), s = mod(n, 2.0) * 2.0 - 1.0; vec2 q = at(4.2 - n * 0.5) - vec2(s * (t * 3.6 - 1.8), -0.9 + n * 0.32 + 0.10 * sin(t * 9.0 + n)); q.x *= s; q /= 0.32 + n * 0.05;
    float flap = 0.22 * sin(uTime * 1.3 + n * 2.0), wing = abs(q.y - abs(q.x) * flap) * (1.4 + abs(q.x)) + abs(q.x) * 0.42 - 0.20; c += mix(vec3(0.25, 0.75, 1.0), vec3(0.80, 1.0, 0.96), 0.4) * (ramp(0.03, 0.0, abs(wing)) + ramp(0.0, -0.10, wing) * 0.35 + exp(-max(wing, 0.0) * 9.0) * 0.16);
  }
  return c;
}
vec3 foil(vec2 p) { return lit(houses(turn(0.3) * p * 0.8), p, vec3(0.40, 0.95, 0.95), vec2(2.4, 1.0)); }
vec3 front() { vec2 q = at(-0.5) * 2.2 + vec2(0.06 * sin(at(-0.5).y * 7.0 + uTime), uTime * 0.35), cell = floor(q), h = hash2(cell); float r = length(fract(q) - 0.3 - 0.4 * h) - 0.03 - 0.06 * h.x; return vec3(0.70, 0.98, 1.0) * (ramp(0.014, 0.0, abs(r)) * 0.8 + ramp(0.02, 0.0, length(fract(q) - 0.28 - 0.4 * h)) * 0.5) * step(0.62, hash(cell + 6.0)); }
`,

  // Vorkath Siege Monastery: its order walks behind it, candle after candle, and it drips fire
  "mosshara-monastery": `${RARE}
const vec3 TRIM = vec3(1.0, 0.62, 0.30);
vec3 scene() {
  vec3 c = vec3(0);
  for (int i = 0; i < 4; i++) {
    float n = float(i); vec2 q = at(4.8 - n * 0.8); float x = q.x * (3.6 - n * 0.4) + uTime * 0.16 * (mod(n, 2.0) * 2.0 - 1.0) + n * 0.37, id = floor(x), h = hash(vec2(id, n)), step_ = abs(sin(uTime * 1.1 + id * 2.2)) * 0.02;
    vec2 f = vec2((fract(x) - 0.5) / (3.6 - n * 0.4), q.y - (-0.62 + n * 0.32) + step_ + 0.03 * h); float flame = length(f * vec2(2.2, 1.0) - vec2(0.006 * sin(uTime * 7.0 + h * 9.0), 0.0));
    c += (vec3(1.0, 0.92, 0.70) * ramp(0.035, 0.012, flame) + vec3(1.0, 0.45, 0.14) * exp(-flame * 13.0) * 0.8) * (0.8 + 0.2 * sin(uTime * 5.0 + h * 40.0));
  }
  vec2 d = at(3.0); float col = floor(d.x * 5.0), g = hash(vec2(col, 4.0)), y = fract(d.y * 0.35 - uTime * (0.10 + 0.12 * g) + g * 5.0); c += vec3(1.0, 0.40, 0.12) * ramp(0.16, 0.0, abs(fract(d.x * 5.0) - 0.5)) * ramp(0.60, 1.0, y) * step(0.62, g) * 1.2;
  return c;
}
vec3 foil(vec2 p) { return lit(covenant(p * 1.15), p, vec3(1.0, 0.62, 0.30), vec2(-1.4, 2.2)); }
vec3 front() { return drift(vec3(1.0, 0.62, 0.28), vec2(0.05, -0.55)); }
`,

  // The Interstellar Caravan: the road it knows, with the lanterns of those before it and those behind
  "cafe-caravan": `${RARE}
const vec3 TRIM = vec3(1.0, 0.78, 0.50);
vec3 scene() {
  vec3 c = vec3(1.0, 0.9, 0.8) * motes(at(5.6), 6.5, vec2(0), 0.10) * 0.8;
  for (int i = 0; i < 3; i++) {
    float n = float(i); vec2 q = at(4.8 - n * 0.9); float road = -0.85 + n * 0.42 + 0.26 * sin(q.x * 1.7 + n * 2.1), d = q.y - road, way = mod(n, 2.0) * 2.0 - 1.0, x = q.x * (4.2 - n * 0.7) + uTime * 0.38 * way, id = floor(x), h = hash(vec2(id, n + 3.0));
    c += vec3(1.0, 0.55, 0.28) * (ramp(0.012, 0.0, abs(d)) * 0.5 + exp(-abs(d) * 16.0) * 0.18); vec2 f = vec2((fract(x) - 0.5) / (4.2 - n * 0.7), d + 0.05); vec3 lamp = mix(vec3(1.0, 0.80, 0.40), mix(vec3(0.40, 0.95, 1.0), vec3(1.0, 0.45, 0.40), step(0.5, fract(h * 7.0))), step(0.6, h));
    c += lamp * (ramp(0.006, -0.004, box(f, vec2(0.030, 0.026), 0.008)) * 1.2 + exp(-length(f) * 16.0) * 0.55) * step(0.18, h);
  }
  return c;
}
vec3 foil(vec2 p) {
  // tracks, crossing
  vec2 q = turn(0.6) * p * 1.5; float a = abs(abs(fract(q.x) - 0.5) - 0.16), b = abs(abs(fract(q.y * 0.8 + 0.3) - 0.5) - 0.12), ties = ramp(0.20, 0.10, abs(fract(q.y * 7.0) - 0.5)) * step(abs(fract(q.x) - 0.5), 0.21) * 0.5;
  return lit(vec2(max(max(ramp(0.022, 0.0, a), ramp(0.022, 0.0, b)), ties), hash(floor(q))), p, vec3(1.0, 0.74, 0.42), vec2(1.8, 1.8));
}
vec3 front() { return drift(vec3(1.0, 0.82, 0.55), vec2(0.42, -0.06)); }
`,

  // The Last Cartographer: the map draws itself, and wipes out what isn't there anymore
  "cafe-cartographer": `${RARE}
const vec3 TRIM = vec3(0.98, 0.82, 0.44);
vec3 scene() {
  vec2 q = turn(0.25 + 0.04 * sin(uTime * 0.2)) * (at(4.4) - MID); float r = length(q), a = atan(q.y, q.x) / TAU + 0.5; vec3 c = vec3(0);
  float grid = ramp(0.012, 0.0, abs(fract(r * 3.2 + 0.5) - 0.5) / 3.2) + ramp(0.010, 0.0, abs(fract(a * 24.0) - 0.5) * r * TAU / 24.0) * step(0.32, r) * 0.7, hand = fract(a - uTime * 0.05); c += vec3(1.0, 0.74, 0.34) * grid * (0.35 + 0.9 * pow(hand, 5.0)) * step(r, 1.72); c += vec3(1.0, 0.92, 0.66) * ramp(0.012, 0.0, (1.0 - hand) * r * TAU) * step(r, 1.72) * 0.9;
  vec2 k = turn(-0.2) * (at(3.4) - MID) * 1.7, id = floor(k), here = id + 0.2 + 0.6 * hash2(id);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = id + vec2(x, y), s = o + 0.2 + 0.6 * hash2(o); float seen = ramp(0.3, 0.6, 0.5 + 0.5 * sin(uTime * 0.35 + hash(o) * TAU)); c += vec3(0.45, 0.95, 1.0) * ramp(0.022, 0.0, seg(k, here, s)) * step(0.5, hash(o + id)) * seen * 0.7 + vec3(1.0, 0.96, 0.8) * (ramp(0.05, 0.02, length(k - s)) + exp(-length(k - s) * 12.0) * 0.5) * seen; }
  return c;
}
vec3 foil(vec2 p) { vec2 m = order(p * 0.9); return lit(vec2(max(m.x, ramp(0.02, 0.0, abs(fract(length(p - vec2(0.9, 0.9)) * 2.6) - 0.5) / 2.6) * 0.6), m.y), p, vec3(1.0, 0.80, 0.42), vec2(2.2, 1.4)); }
vec3 front() { return drift(vec3(1.0, 0.88, 0.58), vec2(0.08, -0.14)); }
`,

  // The Sunless Coronation: both suns go black at once, and what's left of their light is a crown
  "cindra-coronation": `${RARE}
#define ALIVE 0.55
const vec3 TRIM = vec3(1.0, 0.72, 0.36);
vec3 scene() {
  float apart = 0.44 + 0.10 * sin(uTime * 0.25); vec2 q = at(4.6) - MID - vec2(0.0, -0.35); vec3 c = mix(vec3(1.0, 0.36, 0.16), vec3(1.0, 0.86, 0.52), 0.6) * (corona(q - vec2(apart, 0.0), 0.34, 0.0) + corona(q + vec2(apart, 0.0), 0.34, 2.5)) * 1.15; c *= step(0.33, length(q - vec2(apart, 0.0))) * step(0.33, length(q + vec2(apart, 0.0)));
  for (int i = 0; i < 9; i++) { float n = float(i) - 4.0; vec2 b = at(3.4 - abs(n) * 0.12) - vec2(n * 0.34, -0.15 + abs(n) * 0.05), f = b; f.x += 0.03 * sin(b.y * 5.0 - uTime * 1.6 + n) * ramp(-0.4, 0.5, b.y); float d = max(abs(f.x) - 0.075, abs(f.y) - 0.45 + abs(f.x) * 0.9 * step(0.0, f.y)); c += vec3(1.0, 0.24, 0.24) * ramp(0.01, -0.01, d) * 0.5 + vec3(1.0, 0.76, 0.36) * ramp(0.014, 0.0, abs(d)) * 0.9 + vec3(1.0, 0.86, 0.5) * ramp(0.035, 0.028, length(f - vec2(0.0, -0.22))); }
  return c;
}
vec3 foil(vec2 p) { return lit(dominion(p * 0.85), p, vec3(1.0, 0.60, 0.28), vec2(1.0, 2.4)); }
vec3 front() { vec2 q = at(-0.55) * 1.8 - vec2(sin(uTime * 0.5 + at(-0.55).y) * 0.2, uTime * 0.30), cell = floor(q), h = hash2(cell); vec2 f = turn(h.x * TAU + uTime * (0.6 + h.y)) * (fract(q) - 0.3 - 0.4 * h); return vec3(1.0, 0.34, 0.32) * ramp(0.05, 0.03, length(f * vec2(1.0, 2.2))) * step(0.60, hash(cell + 4.0)) * 0.9 + vec3(1.0, 0.8, 0.45) * motes(at(-0.8), 2.2, vec2(0.05, -0.2), 0.06); }
`,

  // Awakening of the Vault: rings of stone turn, a step at a time, and light comes up through the middle
  "nocthra-awakening": `${RARE}
const vec3 TRIM = vec3(1.0, 0.84, 0.50);
vec3 scene() {
  vec3 c = vec3(1.0, 0.84, 0.48) * (exp(-abs(at(3.6).x) * 9.0) * 0.8 + ramp(0.05, 0.0, abs(at(3.6).x)) * 0.7) * ramp(0.5, -0.4, at(3.6).y);
  for (int i = 0; i < 5; i++) {
    float n = float(i), r0 = 0.42 + n * 0.30, k = uTime * 0.22 + n * 0.4, go = (floor(k) + ramp(0.0, 0.3, fract(k))) * 0.5236 * (mod(n, 2.0) * 2.0 - 1.0); vec2 q = at(4.8 - n * 0.35) - MID; q.y *= 1.25; float r = length(q), a = fract(atan(q.y, q.x) / TAU + 0.5 + go / TAU) * 12.0, id = floor(a), h = hash(vec2(id, n));
    float d = max(abs(r - r0) - 0.10, (0.06 - min(fract(a), 1.0 - fract(a)) * r * 0.52)); c += vec3(0.66, 0.50, 1.0) * ramp(0.018, 0.0, abs(d)) * 0.75; float sign_ = max(abs(abs(r - r0) - 0.045), 0.0) + step(0.32, abs(fract(a) - 0.5)); c += vec3(1.0, 0.84, 0.46) * ramp(0.014, 0.0, sign_) * step(0.45, h) * (0.5 + 0.5 * sin(uTime * 1.2 + id * 1.7 + n));
  }
  return c;
}
vec3 foil(vec2 p) { return lit(architects(p * 0.9), p, vec3(1.0, 0.80, 0.44), vec2(2.2, 1.2)); }
vec3 front() { vec2 q = at(-0.5) * 2.4 + vec2(0.0, uTime * 0.26), cell = floor(q), h = hash2(cell); vec2 f = turn(h.x * 3.0 + uTime * 0.2) * (fract(q) - 0.3 - 0.4 * h); return vec3(0.86, 0.72, 1.0) * ramp(0.008, -0.004, box(f, vec2(0.03, 0.045) * (0.5 + h.y), 0.004)) * step(0.66, hash(cell + 2.0)) * 0.8; }
`,

  // Crown of Ancestral Echoes: rings that never touch, and all who wore them rise as light
  "vitrix-ancestral": `${RARE}
const vec3 TRIM = vec3(0.72, 0.86, 1.0);
vec3 scene() {
  vec3 c = vec3(0);
  for (int i = 0; i < 5; i++) { float n = float(i); vec2 q = turn(0.35 * sin(uTime * 0.22 + n * 1.3)) * (at(4.8 - n * 0.5) - MID - vec2(0.0, 0.45 - n * 0.24)); float s = hoop(q, 0.95 + 0.12 * n, 0.30, 0.03), a = atan(q.y / 0.30, q.x); c += mix(vec3(0.35, 0.95, 1.0), vec3(0.80, 0.62, 1.0), n / 4.0) * s * (0.6 + 0.6 * pow(0.5 + 0.5 * sin(a * 2.0 - uTime * 0.8 + n), 3.0)); }
  for (int i = 0; i < 8; i++) { float n = float(i), t = fract(uTime * 0.07 + n * 0.125); vec2 q = at(3.8 - mod(n, 3.0) * 0.6) - vec2(sin(n * 2.4) * 0.95, 0.9 - t * 2.4); q.x += 0.05 * sin(uTime * 0.9 + n); float body = length(q * vec2(1.0, 0.42) - vec2(0.0, 0.05)) - 0.055, head = length(q + vec2(0.0, 0.055)) - 0.035; c += mix(vec3(0.62, 0.86, 1.0), vec3(0.88, 0.74, 1.0), mod(n, 2.0)) * (ramp(0.03, -0.02, min(body, head)) * 0.8 + exp(-max(min(body, head), 0.0) * 14.0) * 0.25) * ramp(0.0, 0.2, t) * ramp(1.0, 0.6, t); }
  return c;
}
vec3 foil(vec2 p) { return lit(order(p * 1.1), p, vec3(0.62, 0.86, 1.0), vec2(1.2, 2.2)); }
vec3 front() { return drift(vec3(0.76, 0.84, 1.0), vec2(0.04, -0.26)); }
`,

  // Heart of the First Mountain: it beats, and the crystal around it lights up from the inside out
  "mosshara-mountain": `${RARE}
const vec3 TRIM = vec3(0.48, 1.0, 0.72);
vec3 scene() {
  vec2 q = at(4.2) - MID; float r = length(q), beat = fract(uTime * 0.5), wave = beat * 2.6; vec2 s = shards(turn(0.5) * at(4.4) * 2.6), t = shards(at(3.4) * 1.9 + 7.0);
  float near = exp(-abs(r - wave) * 5.0) * ramp(1.0, 0.3, beat) + exp(-abs(r - wave + 0.35) * 7.0) * ramp(0.9, 0.3, beat) * 0.6;
  vec3 c = mix(vec3(0.16, 0.88, 0.58), vec3(0.95, 1.0, 0.72), s.y) * (ramp(0.05, 0.0, s.x) * 0.9 + 0.35 * s.y) * near * 1.6; c += vec3(0.30, 1.0, 0.72) * ramp(0.035, 0.0, t.x) * (0.18 + near * 0.8);
  // veins of gold in the rock
  float vein = abs(fbm(at(4.0) * 1.8 + 3.0) - 0.5); return c + vec3(1.0, 0.74, 0.30) * ramp(0.018, 0.0, vein) * (0.45 + near) + vec3(1.0, 0.82, 0.44) * exp(-r * 3.4) * (0.4 + exp(-beat * 5.0));
}
vec3 foil(vec2 p) { return lit(clans(p * 0.85), p, vec3(0.42, 1.0, 0.66), vec2(1.4, 2.0)); }
vec3 front() { return drift(vec3(0.62, 1.0, 0.72), vec2(0.05, -0.18)); }
`,

  // ---------------------------------------------------------------- super rares
  // Aurelia: her two suns go around each other, and every ray of one meets one of the other
  "cindra-aurelia": `${hero("vec3(1.0, 0.80, 0.42)")}
vec3 scene() {
  vec3 c = vec3(0); float turning = uTime * 0.16;
  for (int i = 0; i < 2; i++) {
    float n = float(i), a0 = turning + n * 3.1416; vec2 q = at(4.7 - 0.4 * sin(a0)) - MID - vec2(cos(a0) * 0.72, sin(a0) * 0.22 - 0.36); float size = 0.24 + 0.04 * sin(a0), r = length(q), a = atan(q.y, q.x), boil = fbm(q * 7.0 + uTime * 0.12);
    vec3 tone = n < 0.5 ? vec3(1.0, 0.78, 0.30) : vec3(1.0, 0.40, 0.20); c = mix(c, mix(tone, vec3(1.0, 0.97, 0.84), ramp(0.3, 0.7, boil)), ramp(size, size - 0.02, r));
    float ray = pow(0.5 + 0.5 * cos(a * 24.0 + (n * 2.0 - 1.0) * uTime * 0.25), 10.0) * step(size, r); c += tone * (ray * exp(-(r - size) * 1.1) * 0.85 + exp(-max(r - size, 0.0) * 5.0) * 0.7 + ramp(0.012, 0.0, abs(r - size - 0.10)) + ramp(0.008, 0.0, abs(r - size - 0.16)) * step(0.4, fract(a / TAU * 48.0)));
  }
  return c;
}
vec3 foil(vec2 p) { return rich(dominion(p), p, vec3(1.0, 0.78, 0.36), vec2(2.0, 1.6)); }
vec3 front() {
  // petals and gold leaf, thrown from the balconies
  vec2 q = at(-0.6) * 1.9 - vec2(0.2 * sin(uTime * 0.6 + at(-0.6).y * 2.0), uTime * 0.28), cell = floor(q), h = hash2(cell); vec2 f = turn(h.x * TAU + uTime * (0.5 + h.y)) * (fract(q) - 0.3 - 0.4 * h); f.y *= 1.6 + 1.2 * sin(uTime * 1.4 + h.x * 9.0);
  return mix(vec3(1.0, 0.30, 0.34), vec3(1.0, 0.86, 0.46), step(0.5, h.y)) * ramp(0.055, 0.035, length(f)) * step(0.58, hash(cell + 4.0)) + vec3(1.0, 0.84, 0.5) * motes(at(-0.4), 3.0, vec2(0.05, -0.2), 0.07);
}
`,

  // Rhakar: dunes behind dunes, and on the last of them cities walk with all their lights on
  "mosshara-rhakar": `${hero("vec3(0.50, 1.0, 0.80)")}
vec3 scene() {
  vec3 c = vec3(1.0, 0.72, 0.36) * exp(-length(at(5.6) - MID - vec2(0.45, -0.5)) * 3.2) * 0.9;
  for (int i = 0; i < 3; i++) {
    float n = float(i), t = fract(uTime * 0.012 + n * 0.36); vec2 q = at(5.2 - n * 0.5) - vec2(1.9 - t * 3.8, -0.55 + n * 0.16 + 0.012 * sin(uTime * 1.6 + n)); q /= 0.42 + n * 0.10; float x = q.x * 7.0, id = floor(x), tall = 0.16 + 0.34 * hash(vec2(id, n)) * ramp(4.2, 1.0, abs(x));
    float tower = step(abs(x), 4.0) * step(q.y, 0.0) * step(-tall, q.y), window_ = step(0.24, fract(x)) * step(fract(x), 0.76) * step(0.45, fract(q.y * 15.0)) * step(0.35, hash(vec2(id, floor(q.y * 15.0) + n * 9.0))); float leg = step(abs(x), 3.6) * step(0.0, q.y) * step(q.y, 0.34) * ramp(0.10, 0.06, abs(fract(q.x * 2.2 + 0.06 * sin(uTime * 1.6 + floor(q.x * 2.2) * 2.0) * q.y * 6.0) - 0.5));
    c = mix(c, vec3(0.02, 0.10, 0.10), max(tower, leg) * 0.8); c += mix(vec3(1.0, 0.82, 0.40), vec3(0.40, 1.0, 0.86), hash(vec2(id, 5.0))) * tower * window_ * 1.1 + vec3(0.35, 1.0, 0.80) * ramp(0.03, 0.0, abs(q.y)) * step(abs(x), 4.0) * 0.8;
  }
  for (int i = 0; i < 4; i++) { float n = float(i); vec2 q = at(4.2 - n * 0.7); float ridge = -0.18 + n * 0.30 + 0.16 * sin(q.x * (1.6 - n * 0.2) + n * 1.9), d = q.y - ridge; c *= 1.0 - 0.75 * ramp(0.0, 0.03, d); c += mix(vec3(1.0, 0.66, 0.30), vec3(0.35, 0.95, 0.70), n / 3.0) * (ramp(0.02, 0.0, abs(d)) * 0.8 + ramp(0.0, 0.02, d) * exp(-d * 5.0) * (0.2 + 0.6 * pow(noise(vec2(q.x * 3.0 - uTime * (0.6 + n * 0.2), d * 26.0)), 3.0))); }
  return c;
}
vec3 foil(vec2 p) { return rich(clans(p), p, vec3(0.42, 1.0, 0.76), vec2(2.2, 1.2)); }
vec3 front() { vec2 q = at(-0.5); float row = floor(q.y * 9.0), h = hash(vec2(row, 2.0)), x = fract(q.x * 0.4 - uTime * (0.35 + h * 0.4) + h * 5.0); return vec3(1.0, 0.80, 0.50) * (ramp(0.10, 0.0, abs(fract(q.y * 9.0) - 0.5)) * ramp(0.0, 0.05, x) * ramp(0.20, 0.05, x) * step(0.55, h) * 0.6 + motes(at(-0.9), 2.6, vec2(-0.9, 0.05), 0.07)); }
`,

  // Veyra: the reactor behind her, six arms and as many wheels, and none of them ever stopped
  "nocthra-veyra": `${hero("vec3(1.0, 0.56, 0.32)")}
float gear(vec2 q, float size, float teeth, float a) { float r = length(q), k = atan(q.y, q.x) + a; return r - size - 0.055 * size * 4.0 * (ramp(-0.25, 0.25, cos(k * teeth)) - 0.5) * 0.6; }
vec3 scene() {
  vec2 m = at(4.6) - MID; float r = length(m); vec3 c = mix(vec3(1.0, 0.36, 0.10), vec3(1.0, 0.94, 0.74), ramp(0.5, 0.0, r)) * exp(-r * 2.6) * (1.0 + 0.2 * sin(uTime * 3.0));
  float spin = uTime * 0.18, main_ = gear(m, 0.62, 18.0, spin), inner = abs(length(m) - 0.40); c += vec3(1.0, 0.50, 0.18) * (ramp(0.016, 0.0, abs(main_)) + ramp(0.012, 0.0, inner));
  for (int i = 0; i < 6; i++) {
    float n = float(i), a = n * 1.0472 + 0.5236; vec2 way = vec2(cos(a), sin(a)), q = at(4.1) - MID - way * 0.98; float wheel = gear(q, 0.28, 8.0, -spin * 2.25 + n), spoke = min(abs((turn(-spin * 2.25 + n) * q).x), abs((turn(-spin * 2.25 + n) * q).y)); c += mix(vec3(1.0, 0.42, 0.16), vec3(0.80, 0.42, 1.0), mod(n, 2.0)) * (ramp(0.014, 0.0, abs(wheel)) + ramp(0.010, 0.0, spoke) * step(length(q), 0.24) * 0.6 + ramp(0.05, 0.03, length(q)));
    float t = fract(uTime * 0.5 + n / 6.0), along = dot(m, way), off = abs(dot(m, vec2(-way.y, way.x))); c += vec3(1.0, 0.80, 0.46) * ramp(0.05, 0.0, off) * ramp(0.10, 0.0, abs(along - 0.3 - t * 1.5)) * ramp(1.0, 0.4, t) * 1.2;
  }
  return c;
}
vec3 foil(vec2 p) { return rich(covenant(p), p, vec3(1.0, 0.52, 0.28), vec2(1.2, 2.4)); }
vec3 front() { return vec3(1.0, 0.56, 0.22) * (motes(at(-0.35), 3.4, vec2(0.14, -0.9), 0.08) + motes(at(-0.8) + 4.0, 2.0, vec2(-0.14, -0.7), 0.07)) + vec3(0.8, 0.5, 1.0) * motes(at(-1.1) + 9.0, 1.4, vec2(0.05, -0.4), 0.05); }
`,

  // Caelion: a thousand voices, each a ring in the dark, and where they meet they say the same
  "vitrix-caelion": `${hero("vec3(0.60, 0.88, 1.0)")}
vec3 scene() {
  vec3 c = vec3(0.85, 0.92, 1.0) * motes(at(5.8), 7.0, vec2(0), 0.10); vec2 q = at(4.5); float sum = 0.0;
  for (int i = 0; i < 8; i++) { float n = float(i); vec2 s = vec2(sin(n * 2.4 + uTime * 0.05), cos(n * 3.7 - uTime * 0.04)) * vec2(1.05, 1.0) + MID; float r = length(q - s), ring_ = sin(r * 22.0 - uTime * 1.6 + n * 1.3); sum += ring_ * exp(-r * 1.7); c += mix(vec3(0.55, 0.42, 1.0), vec3(0.45, 0.95, 1.0), mod(n, 2.0)) * (pow(max(ring_, 0.0), 8.0) * exp(-r * 2.3) * 0.75 + ramp(0.035, 0.015, r) + exp(-r * 16.0) * 0.6); }
  c += vec3(0.90, 0.97, 1.0) * ramp(1.15, 1.9, sum) * 1.1;
  // those who speak stand further back, and are hardly there
  for (int i = 0; i < 6; i++) { float n = float(i) - 2.5; vec2 k = at(3.5 - mod(float(i), 2.0) * 0.6) - vec2(n * 0.40, -0.34 + 0.10 * abs(n) + 0.02 * sin(uTime * 0.7 + n)); float robe = max(abs(k.x) - 0.06 - max(k.y, 0.0) * 0.16, -k.y), head = length(k + vec2(0.0, 0.07)) - 0.055, d = min(robe, head); c += vec3(0.62, 0.56, 1.0) * (ramp(0.016, 0.0, abs(d)) * 0.7 + ramp(0.0, -0.05, d) * 0.16) * ramp(0.75, 0.1, k.y) * (0.6 + 0.4 * sin(k.y * 40.0 - uTime * 2.0)); }
  return c;
}
vec3 foil(vec2 p) { return rich(order(p), p, vec3(0.62, 0.84, 1.0), vec2(1.8, 1.8)); }
vec3 front() { return drift(vec3(0.78, 0.86, 1.0), vec2(0.05, -0.18)) + vec3(0.8, 0.7, 1.0) * sparks(at(-0.6), 1.8) * 0.7; }
`,

  // Nymara: the abyss moves. Lights on long threads, and bells that open and close
  "vitrix-nymara": `${hero("vec3(0.34, 1.0, 0.88)")}
vec3 scene() {
  vec3 c = vec3(0);
  for (int i = 0; i < 9; i++) { float n = float(i) - 4.0; vec2 q = at(4.8 - mod(float(i), 3.0) * 0.5); float sway = n * 0.30 + (0.10 + 0.10 * (q.y + 1.4)) * sin(q.y * 2.6 + uTime * 0.55 + n * 1.7), d = abs(q.x - sway), y = q.y * 3.0 + uTime * 0.35 + n; vec2 bead = vec2(d, (fract(y) - 0.5) / 3.0); c += mix(vec3(0.10, 0.72, 0.90), vec3(0.45, 0.32, 1.0), mod(float(i), 2.0)) * (ramp(0.012, 0.0, d) * 0.6 + exp(-d * 22.0) * 0.22) + vec3(0.60, 1.0, 0.90) * (ramp(0.026, 0.010, length(bead)) + exp(-length(bead) * 20.0) * 0.5); }
  for (int i = 0; i < 5; i++) {
    float n = float(i), t = fract(uTime * 0.035 + n * 0.2), pump = 0.5 + 0.5 * sin(uTime * 1.5 + n * 2.0), size = 0.17 + 0.05 * hash(vec2(n, 1.0)); vec2 q = at(3.8 - n * 0.35) - vec2(sin(n * 2.9) * 0.85 + 0.06 * sin(uTime * 0.4 + n), 1.2 - t * 2.7 - pump * 0.03); vec2 b = q / vec2(size * (1.0 + 0.18 * pump), size * (0.95 - 0.18 * pump));
    float bell = length(b) - 1.0, half_ = step(b.y, 0.15); c += mix(vec3(0.28, 1.0, 0.86), vec3(0.72, 0.50, 1.0), mod(n, 2.0)) * (ramp(0.10, 0.0, abs(bell)) * half_ + ramp(0.0, -0.7, bell) * half_ * 0.4 + ramp(0.06, 0.0, abs(fract(b.x * 2.5 + 0.18 * sin(b.y * 3.0 - uTime * 2.4)) - 0.5)) * step(0.15, b.y) * ramp(2.6, 0.2, b.y) * step(abs(b.x), 0.85) * 0.55) * ramp(0.0, 0.1, t) * ramp(1.0, 0.85, t);
  }
  return c;
}
vec3 foil(vec2 p) { return rich(houses(p), p, vec3(0.30, 0.96, 0.88), vec2(1.4, 2.4)); }
vec3 front() { vec2 q = at(-0.55) * 2.1 + vec2(0.07 * sin(at(-0.55).y * 6.0 + uTime), uTime * 0.30), cell = floor(q), h = hash2(cell); float r = length(fract(q) - 0.3 - 0.4 * h) - 0.03 - 0.05 * h.x; return vec3(0.60, 1.0, 0.94) * ramp(0.014, 0.0, abs(r)) * step(0.62, hash(cell + 6.0)) * 0.8 + vec3(0.5, 0.95, 1.0) * motes(at(-0.9), 2.4, vec2(0.04, -0.2), 0.06); }
`,

  // Moon-Worm: the way it ate through a moon, with the sky and the other moon at its end. It belongs to no people, so its surface is bites
  "vitrix-moonworm": `${hero("vec3(0.56, 0.90, 1.0)")}
/** The way it has eaten through a moon wanders a little. */
vec2 way(float depth) { return vec2(0.0, -0.42) + vec2(0.34 * sin(depth * 0.55 + 0.6), 0.22 * sin(depth * 0.42)) * ramp(0.4, 4.0, depth); }
vec3 scene() {
  // at its end: the sky, and the other moon as a crescent
  vec2 far = at(9.0) - way(9.0);
  vec3 c = mix(vec3(0.03, 0.05, 0.20), vec3(0.10, 0.34, 0.66), exp(-dot(far, far) * 0.55));
  c += vec3(0.9, 0.97, 1.0) * (motes(far + 3.0, 4.5, vec2(0), 0.10) + motes(far * 1.3 + 8.0, 8.0, vec2(0), 0.10) * 0.7);
  float disc = length(far - vec2(0.42, -0.62)), bite = length(far - vec2(0.66, -0.76));
  c += vec3(0.55, 0.85, 1.0) * exp(-max(disc - 0.42, 0.0) * 4.0) * 0.45;
  c = mix(c, vec3(1.0, 0.96, 0.82), ramp(0.43, 0.40, disc) * ramp(0.38, 0.42, bite));
  // rings of rock, from far to near. Ice glows where one ends and the next begins
  for (int i = 0; i < 9; i++) {
    float n = float(i), depth = 7.4 - n * 0.86; vec2 q = at(depth) - way(depth);
    float a = atan(q.y, q.x), r = length(q), jag = 0.10 * noise(vec2(a * 4.0 + n * 5.0, n)) + 0.05 * abs(fract(a / TAU * 13.0 + n * 0.37) - 0.5);
    float wall = r - 1.16 - jag, near = n / 8.0;
    float grain = noise(q * 5.0 + n * 7.0) * 0.6 + noise(q * 13.0 + n) * 0.4;
    vec3 rock = mix(vec3(0.10, 0.20, 0.44), vec3(0.30, 0.32, 0.54), near) * (0.45 + 0.75 * grain) * (1.0 - 0.45 * near);
    // small craters
    vec2 cell = floor(q * 2.1 + n * 3.3), spot = fract(q * 2.1 + n * 3.3) - 0.3 - 0.4 * hash2(cell); float hole = length(spot), wide = 0.10 + 0.13 * hash(cell + 4.0);
    rock *= 1.0 - 0.45 * ramp(wide, wide * 0.6, hole); rock += vec3(0.30, 0.44, 0.66) * ramp(0.035, 0.0, abs(hole - wide)) * 0.45;
    float pulse = 0.6 + 0.4 * sin(uTime * 0.9 - n * 0.8);
    c *= 1.0 - 0.35 * ramp(-0.30, 0.0, wall);
    c = mix(c, rock, ramp(-0.006, 0.012, wall));
    c += mix(vec3(0.20, 0.62, 1.0), vec3(0.62, 0.98, 1.0), 1.0 - near) * exp(-abs(wall) * 22.0) * pulse * (0.75 - 0.35 * near);
    c += vec3(0.75, 0.92, 1.0) * motes(q + n * 3.1, 3.6, vec2(0.05 * sin(n), -0.12), 0.08) * 0.45;
  }
  return c;
}
vec3 foil(vec2 p) {
  // what it left on the way: bites, one row of scales over the other, each row lit at its own angle
  vec2 q = p * vec2(4.4, 5.6); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0);
  vec2 cell = vec2(floor(q.x), row), g = vec2(fract(q.x) - 0.5, fract(q.y)); float bite = abs(length(g * vec2(1.0, 0.9)) - 0.52);
  return rich(vec2(max(ramp(0.07, 0.0, bite), exp(-bite * 13.0) * 0.25), hash(cell)), p, vec3(0.56, 0.90, 1.0), vec2(1.2, -2.0));
}
vec3 front() {
  // dust from the ceiling, close to your eyes
  vec3 c = vec3(0.80, 0.90, 1.0) * (motes(at(-0.40), 3.8, vec2(0.05, 0.26), 0.06) + motes(at(-0.75) + 6.0, 2.4, vec2(-0.06, 0.34), 0.07));
  return c + vec3(0.40, 0.76, 1.0) * motes(at(-1.05) + 3.0, 1.2, vec2(0.04, 0.22), 0.11) * 0.35;
}
`,

  // The Cathedral of Falling Stars: a window as wide as the sky, and stars falling through it
  "cindra-cathedral": `${hero("vec3(1.0, 0.70, 0.36)")}
vec3 scene() {
  vec2 q = turn(uTime * 0.02) * (at(4.9) - MID); float r = length(q), a = atan(q.y, q.x); vec3 c = vec3(0);
  for (int i = 0; i < 3; i++) { float n = float(i), count = 8.0 + n * 8.0, r0 = 0.42 + n * 0.42, k = (fract(a / TAU * count + 0.5 * mod(n, 2.0)) - 0.5) * TAU / count; vec2 f = vec2(sin(k), cos(k)) * r - vec2(0.0, r0); float leaf = max(length(f * vec2(1.0, 0.62) - vec2(0.0, 0.0)) - 0.10 - n * 0.008, 0.0), rim = abs(length(f * vec2(1.0, 0.62)) - 0.115 - n * 0.008); float id = floor(a / TAU * count + 0.5 * mod(n, 2.0));
    vec3 glass = mix(vec3(1.0, 0.34, 0.16), mix(vec3(1.0, 0.80, 0.34), vec3(0.75, 0.24, 0.60), hash(vec2(id, n))), hash(vec2(id, n + 4.0))); c += glass * ramp(0.01, 0.0, leaf) * (0.45 + 0.4 * sin(uTime * 0.6 + id * 1.9 + n)) + vec3(1.0, 0.76, 0.40) * ramp(0.014, 0.0, rim) * 0.7; c += vec3(1.0, 0.70, 0.34) * ramp(0.012, 0.0, abs(r - r0 - 0.21)) * 0.6; }
  for (int i = 0; i < 10; i++) { float n = float(i), when = uTime * (0.22 + 0.10 * hash(vec2(n, 1.0))) + n * 0.317, t = fract(when); vec2 h = hash2(vec2(n, floor(when))), s = turn(-0.42) * (at(3.9 - n * 0.22) - vec2(h.x * 2.8 - 1.2, -1.9 + t * 3.8)); float tail = ramp(-0.75, 0.0, s.y) * step(s.y, 0.0), k = abs(s.x); c += mix(vec3(1.0, 0.50, 0.18), vec3(1.0, 0.96, 0.82), tail) * (ramp(0.022 * tail + 0.002, 0.0, k) * tail * 1.3 + exp(-length(s) * 22.0) * 1.3); }
  return c;
}
vec3 foil(vec2 p) { return rich(dominion(p * 1.15), p, vec3(1.0, 0.66, 0.32), vec2(1.0, 2.6)); }
vec3 front() { return vec3(1.0, 0.72, 0.36) * (motes(at(-0.4), 3.1, vec2(-0.35, 0.85), 0.08) + motes(at(-0.85) + 4.0, 1.9, vec2(-0.25, 0.6), 0.06)); }
`,

  // Kharuun's Living Horizon: what you took for the land has layers that move, and it's looking for you
  "mosshara-horizon": `${hero("vec3(0.56, 1.0, 0.72)")}
vec3 scene() {
  vec3 c = vec3(0); vec2 sky = at(5.4); for (int i = 0; i < 3; i++) { float n = float(i), y = sky.y + 1.0 - n * 0.16 + 0.16 * sin(sky.x * (1.8 + n * 0.5) + uTime * 0.25 + n * 2.0); c += mix(vec3(0.20, 1.0, 0.66), vec3(0.42, 0.72, 1.0), n / 2.0) * exp(-abs(y) * 7.0) * (0.5 + 0.5 * noise(vec2(sky.x * 9.0 + n * 5.0, uTime * 0.4))) * 0.75; }
  for (int i = 0; i < 5; i++) {
    float n = float(i); vec2 q = at(4.7 - n * 0.65); float breath = 0.03 * sin(uTime * 0.7 + n * 0.8), x = q.x * (2.6 - n * 0.22) + n * 1.7, id = floor(x), tall = 0.10 + 0.32 * hash(vec2(id, n)), f = abs(fract(x) - 0.5), top = -0.52 + n * 0.30 + breath - tall * (1.0 - f * 2.0), d = q.y - top, side = step(0.5, fract(x));
    c *= 1.0 - 0.7 * ramp(0.0, 0.02, d); c += mix(vec3(0.16, 0.80, 0.60), vec3(0.80, 1.0, 0.70), side * 0.6) * (ramp(0.018, 0.0, abs(d)) + ramp(0.0, 0.01, d) * exp(-d * 4.0) * (0.14 + 0.24 * side));
    // eyes open between the crystals, look around and close again
    float when = uTime * 0.13 + n * 0.37, open = ramp(0.1, 0.25, fract(when)) * ramp(0.9, 0.7, fract(when)); vec2 e = q - vec2(hash(vec2(floor(when), n)) * 1.7 - 0.85, -0.30 + n * 0.30); float lid = length(vec2(e.x, e.y / max(open, 0.02) * 1.5)) - 0.13, look_ = length(e * vec2(3.2, 1.0) - vec2(0.12 * sin(uTime * 0.8 + n), 0.0)); c = mix(c, mix(vec3(1.0, 0.72, 0.24), vec3(0.05, 0.03, 0.02), ramp(0.075, 0.055, look_)), ramp(0.01, -0.01, lid)); c += vec3(1.0, 0.76, 0.30) * exp(-max(lid, 0.0) * 14.0) * open * 0.4;
  }
  return c;
}
vec3 foil(vec2 p) { return rich(clans(p * 0.8), p, vec3(0.50, 1.0, 0.68), vec2(1.2, 2.2)); }
vec3 front() { return drift(vec3(0.66, 1.0, 0.76), vec2(0.06, -0.24)); }
`,

  // The Eighth Architect: seven stand around a hole in the sky. The place of the eighth is empty
  "nocthra-architect": `${hero("vec3(0.86, 0.72, 1.0)")}
vec3 scene() {
  vec2 q = at(5.2) - MID; float r = length(q), a = atan(q.y, q.x), swirl = fbm(vec2(a * 1.6 + 2.2 * log(r + 0.12) - uTime * 0.10, r * 2.4)); vec3 c = mix(vec3(0.42, 0.16, 1.0), vec3(1.0, 0.70, 0.96), swirl) * ramp(0.42, 0.75, swirl) * ramp(1.9, 0.5, r) * ramp(0.32, 0.55, r) * 1.2; c += vec3(1.0, 0.84, 0.50) * (ramp(0.02, 0.0, abs(r - 0.40)) + exp(-abs(r - 0.40) * 12.0) * 0.4); c *= ramp(0.33, 0.40, r); c += vec3(0.9, 0.8, 1.0) * motes(at(7.0), 9.0, vec2(0), 0.12) * step(r, 0.36);
  for (int i = 0; i < 8; i++) {
    float n = float(i), k = uTime * 0.10, go = (floor(k) + ramp(0.0, 0.25, fract(k))) * 0.7854, b = n * 0.7854 + go; vec2 way = vec2(cos(b), sin(b)), s = at(4.0 - 0.15 * mod(n, 3.0)) - MID - way * 1.02, f = vec2(dot(s, vec2(-way.y, way.x)), dot(s, way)); float d = box(f, vec2(0.15, 0.27), 0.02); vec3 gold = vec3(1.0, 0.82, 0.46);
    if (n > 6.5) { c += gold * ramp(0.012, 0.0, abs(d)) * step(0.5, fract((f.x + f.y) * 9.0 - uTime * 0.6)) * 1.1; continue; }
    float sign_ = min(abs(max(abs(f.x), abs(f.y + 0.06)) - 0.07), min(abs(f.x) + step(0.0, f.y) * 9.0, 9.0)); c = mix(c, vec3(0.30, 0.22, 0.52), ramp(0.008, -0.008, d) * 0.7); c += vec3(0.76, 0.62, 1.0) * ramp(0.016, 0.0, abs(d)) * 0.8 + gold * ramp(0.012, 0.0, sign_) * ramp(0.0, -0.02, d) * (0.5 + 0.7 * pow(0.5 + 0.5 * sin(uTime * 0.9 - n * 0.9), 3.0));
  }
  return c;
}
vec3 foil(vec2 p) { return rich(architects(p), p, vec3(0.86, 0.70, 1.0), vec2(2.0, 1.6)); }
vec3 front() { vec2 q = at(-0.55) * 2.0 + vec2(uTime * 0.05, uTime * 0.16), cell = floor(q), h = hash2(cell); vec2 f = turn(h.x * 3.0 + uTime * 0.15) * (fract(q) - 0.3 - 0.4 * h); float d = box(f, vec2(0.035, 0.055) * (0.5 + 0.7 * h.y), 0.004); return (vec3(0.62, 0.50, 0.90) * ramp(0.006, -0.006, d) * 0.6 + vec3(1.0, 0.86, 0.56) * ramp(0.008, 0.0, abs(d))) * step(0.64, hash(cell + 2.0)); }
`,

  // Aeternum: it has been everywhere. All worlds it ever passed go by behind it, smaller and smaller
  "cafe-aeternum": `${hero("vec3(1.0, 0.84, 0.56)")}
vec3 scene() {
  vec3 c = vec3(1.0, 0.94, 0.86) * motes(at(6.0), 7.0, vec2(0.02, 0), 0.10) * 0.9;
  for (int i = 0; i < 6; i++) {
    float n = float(i), t = fract(uTime * 0.022 + n / 6.0), way = t * TAU, deep = 4.6 + 1.0 * sin(way); vec2 q = at(deep) - MID - vec2(cos(way) * 1.15, sin(way) * 0.42 - 0.10); float size = 0.20 - 0.02 * n + 0.05 * sin(way) * -1.0, r = length(q), h = hash(vec2(n, 4.0));
    vec3 tone = n < 1.0 ? vec3(1.0, 0.46, 0.28) : n < 2.0 ? vec3(0.36, 0.72, 1.0) : n < 3.0 ? vec3(0.42, 0.95, 0.52) : n < 4.0 ? vec3(0.70, 0.46, 1.0) : n < 5.0 ? vec3(1.0, 0.82, 0.44) : vec3(0.86, 0.84, 1.0);
    float bands = 0.6 + 0.4 * sin(q.y * 46.0 + 5.0 * noise(q * 9.0 + n * 7.0 + uTime * 0.05)), day = ramp(-0.8, 0.7, dot(q, vec2(-0.6, -0.8)) / size); c = mix(c, tone * bands * (0.12 + day * 1.1), ramp(size, size - 0.012, r)); c += tone * (exp(-max(r - size, 0.0) * 14.0) * step(size, r) * 0.45);
    if (h > 0.45) { vec2 k = turn(0.4 + n) * q; float ring_ = length(k * vec2(1.0, 3.4)); c += tone * ramp(0.05, 0.0, abs(ring_ - size * 1.7)) * max(step(size, r), step(0.0, k.y)) * 0.8; }
  }
  // the way it took: orbits it has left
  for (int i = 0; i < 3; i++) { float n = float(i); vec2 q = turn(0.18 * (n - 1.0)) * (at(4.6) - MID + vec2(0.0, 0.10)); c += vec3(1.0, 0.78, 0.44) * hoop(q, 1.15 + 0.24 * n, 0.365, 0.012) * step(0.35, fract(atan(q.y * 2.7, q.x) * 5.0 + uTime * 0.12 * (n + 1.0))) * 0.7; }
  return c;
}
vec3 foil(vec2 p) {
  // all six patterns, a piece of each
  vec2 s = shards(p * 0.9 + 2.0); float k = floor(s.y * 5.99); vec2 m = k < 1.0 ? dominion(p) : k < 2.0 ? clans(p) : k < 3.0 ? covenant(p) : k < 4.0 ? order(p) : k < 5.0 ? houses(p) : architects(p);
  return rich(vec2(max(m.x * ramp(0.02, 0.07, s.x), ramp(0.03, 0.0, s.x)), s.y), p, vec3(1.0, 0.82, 0.52), vec2(1.8, 1.8));
}
vec3 front() { vec2 q = at(-0.6) * 1.6 + vec2(uTime * 0.14, 0.06 * uTime), cell = floor(q), h = hash2(cell); vec2 f = turn(uTime * (h.x - 0.5) + h.y * TAU) * (fract(q) - 0.3 - 0.4 * h); float d = max(max(abs(f.x) * 0.9 + abs(f.y) * 0.5, abs(f.y)) - 0.035 - 0.03 * h.y, -9.0); return mix(vec3(0.60, 0.52, 0.72), vec3(1.0, 0.86, 0.6), step(f.x, 0.0)) * ramp(0.008, -0.008, d) * step(0.62, hash(cell + 3.0)) * 0.8 + vec3(1.0, 0.84, 0.56) * motes(at(-0.4), 2.8, vec2(0.12, -0.10), 0.07); }
`,
});
