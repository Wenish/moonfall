/*
 * The worlds of the 8th century's rare cards: neon signs, desert suns and gun smoke. What the functions in them are for, and what
 * they can use, is in foil.ts. All super rares of this set share a frame of cartridges with a sheriff star in the corners.
 */
import { SHINE } from "./foilSeventh.js";

/** Shapes the set is full of. */
const WEST = `
/** Distance to a star with five points: r is how far they reach, in (0 to 1) how deep it's cut. */
float star5(vec2 p, float r, float deep) {
  const vec2 k1 = vec2(0.809016994375, -0.587785252292), k2 = vec2(-0.809016994375, -0.587785252292);
  p.y = -p.y; p.x = abs(p.x); p -= 2.0 * max(dot(k1, p), 0.0) * k1; p -= 2.0 * max(dot(k2, p), 0.0) * k2; p.x = abs(p.x); p.y -= r;
  vec2 ba = deep * vec2(-k1.y, k1.x) - vec2(0, 1); float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
/** A neon tube: a white core in a colored glow. d is the distance to its line. */
vec3 tube(float d, vec3 color, float wide) { d = abs(d); return vec3(1.0, 0.97, 0.92) * ramp(wide, wide * 0.3, d) * 0.9 + color * (exp(-d * 9.0 / (wide * 40.0)) * 0.55 + ramp(wide * 2.4, wide, d) * 0.6); }
/** A sun with lines cut out of its lower half. */
vec3 stripedSun(vec2 q, float size, vec3 top, vec3 low) {
  float r = length(q), up = q.y / size, gap = step(0.0, up) * ramp(0.0, 0.012, abs(fract(up * 6.0 - uTime * 0.06) - 0.5) * size / 6.0 - 0.012 - up * 0.022);
  return mix(top, low, up * 0.5 + 0.5) * ramp(size, size - 0.012, r) * (up > 0.0 ? gap : 1.0) + mix(top, low, 0.5) * exp(-max(r - size, 0.0) * 4.0) * 0.45;
}
`;

/** The frame of the super rares: two lines, cartridges between them, stars in three corners. */
const CARTRIDGES = `
vec3 goldLines(vec3 c, float edge, float smoothing) {
  vec2 q = abs(vP), corner = vec2(1.0, 1.38667) - 0.125 - q; bool upright = q.x > q.y - 0.38667;
  float along = upright ? vP.y : vP.x, cell = fract(along * 11.0) - 0.5;
  float shell = max(abs(cell) / 11.0 - 0.026, abs(edge + 0.052) - 0.013), line = min(min(abs(edge + 0.022) - 0.006, abs(edge + 0.084) - 0.004), abs(shell) - 0.002);
  if (vP.x > 0.0 || vP.y > 0.0) { line = min(line, abs(star5(corner, 0.085, 0.45)) - 0.005); }
  float run = atan(vP.y, vP.x) / TAU + dot(uTilt, vec2(0.16, 0.12)), gleam = pow(0.5 + 0.5 * sin(run * TAU * 3.0 - uTime * 0.8), 5.0);
  // the cartridges light up one after the other, as if they were fired
  float shot = pow(fract(floor(along * 11.0) * 0.043 - uTime * 0.16 + (upright ? 0.0 : 0.5)), 14.0) * ramp(0.004, -0.004, shell);
  vec3 gold = mix(TRIM * 0.62, vec3(1.0, 0.95, 0.8), gleam) + (rainbow(run * 3.0) - 0.4) * 0.16;
  c *= 1.0 - 0.6 * ramp(-0.1, -0.06, edge);
  c += TRIM * (exp(-max(line, 0.0) * 45.0) * (0.12 + gleam * 0.4) + shot * 1.2);
  return mix(c, gold, ramp(smoothing, -smoothing * 0.5, line));
}
`;
/** Light on the figure of a super rare. Faces are painted finely: dark parts get more of it than bright ones. */
const SATIN = `
vec3 polish(vec2 p, vec3 color) {
  float light = dot(color, vec3(0.35, 0.45, 0.2)), band = pow(0.5 + 0.5 * sin(dot(p, vec2(4.2, 3.2)) + light * 3.0 + dot(uTilt, vec2(5.0, 4.0)) - uTime * 0.55), 5.0);
  return mix(TRIM, rainbow(dot(p, vec2(0.6, 0.8)) + dot(uTilt, vec2(0.7, 0.5))), 0.5) * (0.02 + band * 0.22) * ramp(0.8, 0.25, light);
}
`;
const HERO = `
#define SUPER
#define ALIVE 0.64
${WEST}${SHINE}`;

export const eighthWorlds = (): Record<string, string> => ({
  // Cherry Dynamite: charges go off far behind her, each a flower of sparks
  "cindra-cherry": `
const vec3 TRIM = vec3(1.0, 0.48, 0.70);
${WEST}
vec3 scene() {
  vec3 c = mix(vec3(0.12, 0.02, 0.12), vec3(0.42, 0.05, 0.22), ramp(0.8, -1.0, at(4.6).y + fbm(at(4.6) * 1.5) * 0.5));
  for (int i = 0; i < 6; i++) {
    float n = float(i), t = fract(uTime * 0.22 + n * 0.39), id = floor(uTime * 0.22 + n * 0.39); vec2 h = hash2(vec2(id, n));
    vec2 q = at(4.2 - n * 0.5) - (h * 2.0 - 1.0) * vec2(1.3, 0.9) + vec2(0, 0.4); float r = length(q), a = atan(q.y, q.x), size = 0.95 * (1.0 - pow(1.0 - t, 3.0));
    vec3 tone = mix(vec3(1.0, 0.30, 0.55), vec3(1.0, 0.80, 0.25), h.x);
    c += tone * (ramp(0.05 + t * 0.07, 0.0, abs(r - size)) * pow(0.5 + 0.5 * cos(a * 14.0 + n), 3.0) * 1.3 + exp(-r * 7.0) * exp(-t * 7.0) * 2.0) * ramp(1.0, 0.45, t);
  }
  return c;
}
vec3 foil(vec2 p) {
  // hearts, stars and rounds, like the stickers on her launcher
  vec2 q = turn(0.25) * p * 2.7, cell = floor(q), h = hash2(cell), f = turn(h.x * 2.0 - 1.0) * (fract(q) - 0.5); vec2 e = vec2(abs(f.x), f.y);
  float d = h.y < 0.4 ? star5(f, 0.32, 0.5) : h.y < 0.7 ? length(f) - 0.24 : length(vec2(e.x, -f.y + 0.10 - e.x * 0.75)) - 0.25;
  float lit = pow(0.5 + 0.5 * sin(h.x * 5.0 + dot(p, vec2(1.8, 1.4)) + dot(uTilt, vec2(4.6, 3.6))), 5.0);
  return mix(vec3(1.0, 0.45, 0.70), rainbow(h.x * 0.4 + dot(uTilt, vec2(0.6))), 0.45) * (ramp(0.03, 0.0, abs(d)) + ramp(0.0, -0.2, d) * 0.3) * (0.07 + lit * 0.7);
}
vec3 front() { return vec3(1.0, 0.70, 0.30) * motes(at(-0.45), 3.0, vec2(0.15, -0.4), 0.08) + vec3(1.0, 0.40, 0.65) * motes(at(-0.8) + 4.0, 1.8, vec2(-0.12, -0.35), 0.06); }
`,

  // Dante Wildfire: the road comes at you, and the lights of a city fly past
  "cindra-dante": `
const vec3 TRIM = vec3(1.0, 0.58, 0.26);
${WEST}
vec3 scene() {
  vec2 q = at(4.0) - vec2(0.0, -0.18); vec3 c = mix(vec3(0.10, 0.02, 0.16), vec3(0.62, 0.12, 0.16), ramp(-1.2, 0.0, q.y));
  if (q.y < 0.0) { c += stripedSun(q - vec2(0.0, -0.30), 0.62, vec3(1.0, 0.86, 0.34), vec3(1.0, 0.20, 0.30)); }
  // the ground is a grid that runs under the wheels
  float low = max(q.y, 0.002), z = 0.55 / low; vec2 g = vec2(q.x * z * 1.6, z * 1.2 + uTime * 1.7);
  vec2 l = abs(fract(g) - 0.5); float line = ramp(0.40, 0.5, l.x) + ramp(0.38, 0.5, l.y);
  if (q.y > 0.0) { c = vec3(0.08, 0.01, 0.08) + vec3(1.0, 0.32, 0.12) * line * ramp(0.0, 0.5, q.y) * 1.1 + vec3(1.0, 0.45, 0.20) * exp(-q.y * 7.0) * 0.7; }
  for (int i = 0; i < 10; i++) {
    float n = float(i), side = mod(n, 2.0) * 2.0 - 1.0, t = fract(uTime * (0.34 + 0.08 * hash(vec2(n, 2.0))) + n * 0.137), deep = 1.0 - pow(1.0 - t, 0.5);
    vec2 a = vec2(side * (0.25 + 0.3 * hash(vec2(n, 5.0))), -0.35 * hash(vec2(n, 1.0))) * (0.2 + deep * 6.0), s = q - a; float wide = 0.006 + deep * 0.03;
    c += mix(vec3(1.0, 0.30, 0.16), vec3(0.30, 0.90, 1.0), step(0.6, hash(vec2(n, 9.0)))) * ramp(wide, 0.0, abs(s.y - s.x * a.y / a.x)) * ramp(0.0, 0.1, s.x * side + 0.5 * deep) * ramp(0.02, 0.0, s.x * side) * ramp(0.0, 0.3, t) * 1.3;
  }
  return c;
}
vec3 foil(vec2 p) {
  // flames along a tank
  vec2 q = vec2(p.x + 0.35 * sin(p.y * 3.0), p.y); float row = floor(p.y * 5.0), y = fract(p.y * 5.0) - 0.5, tip = hash(vec2(row, 2.0)) * 0.8, d = abs(y) - 0.34 * ramp(tip + 0.4, -1.2, q.x);
  float lit = pow(0.5 + 0.5 * sin(q.x * 2.4 + row * 0.8 + dot(uTilt, vec2(5.0, 3.6))), 5.0);
  return mix(vec3(1.0, 0.50, 0.18), rainbow(q.x * 0.3 + row * 0.07 + dot(uTilt, vec2(0.6))), 0.4) * (ramp(0.07, 0.0, abs(d)) + ramp(0.0, -0.3, d) * 0.25) * (0.06 + lit * 0.75);
}
vec3 front() { vec2 q = at(-0.6); float row = floor(q.y * 5.0), h = hash(vec2(row, 4.0)), x = fract(q.x * 0.3 + uTime * (0.5 + h * 0.4) + h * 4.0); return vec3(1.0, 0.72, 0.42) * ramp(0.05, 0.0, abs(fract(q.y * 5.0) - 0.5)) * ramp(0.0, 0.03, x) * ramp(0.14, 0.05, x) * step(0.72, h) * 0.8; }
`,

  // The Peacemaker: its own chambers, as large as a town, turning
  "cindra-peacemaker": `
const vec3 TRIM = vec3(1.0, 0.80, 0.42);
${WEST}
vec3 scene() {
  vec3 c = mix(vec3(0.07, 0.02, 0.05), vec3(0.40, 0.12, 0.05), ramp(1.9, 0.0, length(at(4.0) - MID)));
  for (int i = 0; i < 4; i++) {
    float n = float(i), step_ = floor(uTime * 0.35 + n * 0.25), t = fract(uTime * 0.35 + n * 0.25);
    vec2 q = turn((step_ + ramp(0.0, 0.25, t)) * TAU / 6.0 * (mod(n, 2.0) * 2.0 - 1.0) + n) * (at(4.0 - n * 0.75) - MID); float r = length(q), size = 1.45 - n * 0.26;
    float a = (fract(atan(q.y, q.x) / TAU * 6.0) - 0.5) * TAU / 6.0; vec2 hole = vec2(cos(a), sin(a)) * r - vec2(size * 0.66, 0); float d = length(hole) - size * 0.20;
    float body = ramp(0.01, -0.01, r - size); c = mix(c, mix(vec3(0.24, 0.12, 0.12), vec3(0.62, 0.42, 0.26), pow(0.5 + 0.5 * sin(atan(q.y, q.x) * 2.0 + r * 3.0), 3.0)), body * 0.30);
    c += vec3(1.0, 0.78, 0.40) * (ramp(0.018, 0.0, abs(r - size)) + ramp(0.014, 0.0, abs(d)) * body) * 0.8;
    c += mix(vec3(1.0, 0.25, 0.10), vec3(1.0, 0.86, 0.5), ramp(0.0, -size * 0.18, d)) * ramp(0.0, -size * 0.10, d) * (0.45 + 0.35 * sin(uTime * 2.0 + n + floor(atan(q.y, q.x) / TAU * 6.0) * 2.0));
  }
  return c;
}
vec3 foil(vec2 p) {
  // engraving: vines in rows, as on old steel
  vec2 q = p * vec2(2.6, 3.2); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q) - 0.5, id = floor(q); float s = mod(id.x + id.y, 2.0) * 2.0 - 1.0, r = length(f), a = atan(f.y, f.x * s);
  float curl = abs(r - 0.07 - 0.055 * mod(a + TAU, TAU)), leaf = abs(length(f - vec2(0.36 * s, 0.30)) - 0.10), lit = pow(0.5 + 0.5 * sin(dot(p, vec2(2.2, 1.6)) + dot(uTilt, vec2(4.8, 3.6))), 5.0);
  return mix(vec3(1.0, 0.76, 0.36), rainbow(p.y * 0.3 + dot(uTilt, vec2(0.6))), 0.35) * (ramp(0.035, 0.0, curl) * step(r, 0.45) + ramp(0.03, 0.0, leaf) * 0.7) * (0.08 + lit * 0.8);
}
vec3 front() { return vec3(1.0, 0.62, 0.24) * (motes(at(-0.45), 2.8, vec2(0.10, -0.4), 0.08) + motes(at(-0.85) + 4.0, 1.7, vec2(-0.08, -0.3), 0.05)); }
`,

  // Cole Maverick: his lasso swings through a blue canyon
  "vitrix-cole": `
const vec3 TRIM = vec3(0.50, 0.88, 1.0);
${WEST}
vec3 scene() {
  vec2 far = at(4.8); vec3 c = mix(vec3(0.03, 0.04, 0.20), vec3(0.16, 0.36, 0.74), ramp(-1.3, 0.4, far.y)) + vec3(0.9, 0.96, 1.0) * motes(at(5.6), 7.0, vec2(0), 0.10) * ramp(0.2, -0.8, far.y);
  for (int i = 0; i < 4; i++) {
    float n = float(i); vec2 q = at(4.2 - n * 0.7); float x = q.x * (0.9 + n * 0.2) + n * 3.7, id = floor(x), h = hash(vec2(id, n)), f = abs(fract(x) - 0.5);
    float top = 0.35 - n * 0.02 - (0.5 + 0.7 * h) * step(0.45, h) * ramp(0.42, 0.36, f + 0.04 * noise(vec2(q.y * 6.0, id))); float strata = 0.8 + 0.2 * sin(q.y * 38.0 + noise(q * 3.0) * 3.0);
    c = mix(c, mix(vec3(0.20, 0.34, 0.72), vec3(0.05, 0.06, 0.24), n / 3.0) * strata, ramp(0.0, 0.02, q.y - top));
  }
  for (int i = 0; i < 3; i++) {
    float n = float(i); vec2 q = at(2.8 - n * 0.7) - MID - vec2(0.15 * sin(uTime * 0.6 + n), -0.35 + n * 0.32); q.y *= 2.9; float r = length(q), a = atan(q.y, q.x) + uTime * (1.5 + n * 0.3);
    c += vec3(0.30, 0.90, 1.0) * (exp(-abs(r - 0.95 - 0.05 * sin(a * 3.0)) * 20.0) * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(a), 2.0))) * 0.9;
  }
  return c;
}
vec3 foil(vec2 p) {
  // rope, laid in loops
  vec2 q = turn(0.5) * p * 1.7; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q) - 0.5; float r = length(f), d = abs(r - 0.38), twist = 0.5 + 0.5 * sin(atan(f.y, f.x) * 22.0 + (r - 0.38) * 60.0);
  float lit = pow(0.5 + 0.5 * sin(atan(f.y, f.x) + dot(p, vec2(1.6, 1.2)) + dot(uTilt, vec2(4.6, 3.6))), 4.0);
  return mix(vec3(0.35, 0.86, 1.0), rainbow(p.x * 0.3 + dot(uTilt, vec2(0.6))), 0.4) * ramp(0.055, 0.02, d) * (0.4 + twist * 0.6) * (0.08 + lit * 0.7);
}
vec3 front() { return vec3(0.6, 0.92, 1.0) * motes(at(-0.45), 2.6, vec2(0.30, 0.05), 0.07) + vec3(1.0, 0.82, 0.45) * motes(at(-0.8) + 4.0, 1.7, vec2(0.25, -0.05), 0.05); }
`,

  // Victoria Steele: searchlights over the town, and her star in all of them
  "vitrix-victoria": `
const vec3 TRIM = vec3(0.72, 0.88, 1.0);
${WEST}
vec3 scene() {
  vec3 c = mix(vec3(0.02, 0.03, 0.14), vec3(0.10, 0.24, 0.58), ramp(-1.4, 0.6, at(4.8).y)) + vec3(0.9, 0.96, 1.0) * motes(at(5.8), 7.0, vec2(0), 0.09);
  for (int i = 0; i < 5; i++) {
    float n = float(i); vec2 q = at(4.4 - n * 0.4) - vec2(-1.1 + n * 0.55, 0.75); float swing = 0.45 * sin(uTime * (0.25 + n * 0.05) + n * 1.9), a = atan(q.x, -q.y) - swing, l = length(q);
    c += vec3(0.62, 0.86, 1.0) * ramp(0.13, 0.02, abs(a)) * exp(-l * 0.55) * 0.55 * step(q.y, 0.05);
    vec2 s = q + vec2(-sin(swing), cos(swing)) * 1.55; c += vec3(1.0, 0.90, 0.60) * ramp(0.015, -0.01, abs(star5(s, 0.17, 0.45)) - 0.012) * 0.7;
  }
  // roofs of the town
  for (int i = 0; i < 2; i++) { float n = float(i); vec2 q = at(3.0 - n); float x = q.x * (2.2 - n * 0.6) + n * 5.0, h = hash(vec2(floor(x), n)), top = 0.62 + n * 0.12 - h * 0.34 - 0.08 * step(0.5, h) * step(0.25, abs(fract(x) - 0.5)); c = mix(c, vec3(0.03, 0.05, 0.16) * (1.0 + n), ramp(0.0, 0.015, q.y - top)); vec2 w = vec2(fract(x * 4.0), fract(q.y * 9.0)); c += vec3(1.0, 0.80, 0.42) * step(0.03, q.y - top) * step(abs(w.x - 0.5), 0.22) * step(abs(w.y - 0.5), 0.26) * step(0.66, hash(vec2(floor(x * 4.0), floor(q.y * 9.0) + n * 7.0))) * 0.8; }
  return c;
}
vec3 foil(vec2 p) {
  // stars in stars, straight as a uniform
  vec2 q = p * 2.4; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q) - 0.5; float d = star5(f, 0.40, 0.45), lit = pow(0.5 + 0.5 * sin(dot(p, vec2(2.4, 1.5)) + dot(uTilt, vec2(4.8, 3.6))), 5.0);
  return mix(vec3(0.70, 0.90, 1.0), rainbow(p.x * 0.3 + dot(uTilt, vec2(0.6))), 0.4) * (ramp(0.025, 0.0, abs(d)) + ramp(0.02, 0.0, abs(d + 0.09)) * 0.6) * (0.07 + lit * 0.7);
}
vec3 front() { return vec3(0.8, 0.94, 1.0) * (motes(at(-0.45), 2.6, vec2(0.08, 0.16), 0.07) + motes(at(-0.8) + 4.0, 1.7, vec2(-0.10, 0.14), 0.05)); }
`,

  // Phantom Spurs: steps that were never there, each a print of light
  "vitrix-spurs": `
const vec3 TRIM = vec3(0.62, 0.80, 1.0);
${WEST}
vec3 scene() {
  vec3 c = mix(vec3(0.03, 0.02, 0.16), vec3(0.14, 0.30, 0.66), ramp(0.35, 0.8, fbm(at(4.4) * vec2(0.8, 2.4) + vec2(uTime * 0.05, 0))));
  for (int i = 0; i < 6; i++) {
    float n = float(i), z = fract(n / 6.0 + uTime * 0.07), depth = 4.4 - z * 3.6; vec2 q = turn(uTime * 0.25 * (mod(n, 2.0) * 2.0 - 1.0) + n) * (at(depth) - MID); float r = length(q), a = atan(q.y, q.x), wide = 0.35 + z * 0.95;
    float spur = r - wide * (0.86 + 0.20 * pow(abs(fract(a / TAU * 12.0) - 0.5) * 2.0, 1.5)); vec3 tone = mix(vec3(0.45, 0.35, 1.0), vec3(0.35, 0.95, 1.0), z);
    c += tone * (ramp(0.02, 0.0, abs(spur)) * 0.9 + exp(-abs(spur) * 14.0) * 0.25 + ramp(0.014, 0.0, abs(r - wide * 0.30)) * 0.6) * ramp(0.0, 0.2, z) * ramp(1.0, 0.7, z);
  }
  return c;
}
vec3 foil(vec2 p) {
  // the same outline three times, a little further each time
  vec3 c = vec3(0);
  for (int i = 0; i < 3; i++) { float n = float(i); vec2 q = (p + (uTilt * 0.05 + 0.02) * n) * 2.2; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q) - 0.5; float a = atan(f.y, f.x), d = length(f) - 0.32 * (0.82 + 0.22 * pow(abs(fract(a / TAU * 9.0) - 0.5) * 2.0, 1.4)); c += ramp(0.025, 0.0, abs(d)) * (n < 0.5 ? vec3(0.3, 1.0, 1.0) : n < 1.5 ? vec3(0.5, 0.5, 1.0) : vec3(1.0, 0.4, 0.9)); }
  return c * (0.06 + 0.5 * pow(0.5 + 0.5 * sin(dot(p, vec2(2.2, 1.8)) + dot(uTilt, vec2(4.6, 3.8))), 4.0));
}
vec3 front() { return vec3(0.6, 0.85, 1.0) * (motes(at(-0.45), 2.6, vec2(0.35, 0.02), 0.07) + motes(at(-0.8) + 4.0, 1.7, vec2(0.28, 0.04), 0.05)); }
`,

  // Jade Wilder: a jungle with eyes in it
  "mosshara-jade": `
const vec3 TRIM = vec3(0.62, 1.0, 0.50);
vec3 scene() {
  vec3 c = mix(vec3(0.02, 0.09, 0.09), vec3(0.10, 0.44, 0.30), ramp(1.7, 0.0, length(at(4.6) - MID)));
  for (int i = 0; i < 6; i++) {
    float n = float(i); vec2 q = at(4.2 - n * 0.6), k = q; k.x = abs(k.x) - 0.25 - n * 0.10; float leaf = 9.0;
    for (int j = 0; j < 3; j++) { float m = float(j); vec2 b = turn(0.5 + m * 0.75 + 0.05 * sin(uTime * 0.5 + n + m)) * (k - vec2(0.55, -0.9 + m * 0.65 + 0.2 * hash(vec2(n, m)))); leaf = min(leaf, abs(b.y) - 0.15 * ramp(-0.85, -0.2, b.x) * ramp(0.5, -0.2, b.x)); }
    c = mix(c, mix(vec3(0.09, 0.46, 0.30), vec3(0.02, 0.10, 0.09), n / 5.0) * (0.8 + 0.4 * sin(leaf * 90.0)), ramp(0.012, -0.012, leaf));
    // two eyes that open for a while
    vec2 h = hash2(vec2(floor(uTime * 0.16 + n * 0.37), n)), e = q - vec2((h.x < 0.5 ? -1.0 : 1.0) * (0.55 + 0.3 * h.y), -0.9 + h.y * 1.1); float t = fract(uTime * 0.16 + n * 0.37), wide = ramp(0.0, 0.1, t) * ramp(1.0, 0.85, t);
    e.x = abs(e.x) - 0.075; float d = length(vec2(e.x, e.y / max(wide, 0.02) + e.x * 0.5)) - 0.034; c += mix(vec3(1.0, 0.72, 0.2), vec3(0.7, 1.0, 0.3), h.x) * (ramp(0.012, -0.004, d) * step(0.010, abs(e.x)) + exp(-max(d, 0.0) * 30.0) * 0.25) * step(0.05, wide);
  }
  return c;
}
vec3 foil(vec2 p) {
  // claws and scales
  vec2 q = p * vec2(5.0, 4.2); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 f = vec2(fract(q.x) - 0.5, fract(q.y)); float h = hash(vec2(floor(q.x), row)), d = abs(abs(f.x) + f.y * 0.5 - 0.46);
  float lit = pow(0.5 + 0.5 * sin(dot(p, vec2(1.8, 2.4)) + h * 1.6 + dot(uTilt, vec2(4.6, 3.6))), 5.0);
  return mix(vec3(0.55, 1.0, 0.42), rainbow(p.y * 0.3 + h * 0.2 + dot(uTilt, vec2(0.6))), 0.4) * (ramp(0.07, 0.0, d) + 0.18) * (0.05 + lit * 0.6);
}
vec3 front() { return vec3(0.75, 1.0, 0.45) * (motes(at(-0.45), 2.6, vec2(0.08, -0.12), 0.09) + motes(at(-0.8) + 4.0, 1.7, vec2(-0.10, -0.10), 0.06)); }
`,

  // Hunter Knox: tracks and distances, seen through his goggles
  "mosshara-knox": `
const vec3 TRIM = vec3(0.72, 0.96, 0.42);
vec3 scene() {
  vec2 far = at(4.4); vec3 c = mix(vec3(0.04, 0.08, 0.06), vec3(0.22, 0.42, 0.18), ramp(0.3, 0.75, fbm(far * 1.4 + 3.0)));
  // height lines of the land he crosses
  for (int i = 0; i < 3; i++) { float n = float(i), h = fbm(at(4.0 - n * 0.9) * (0.9 + n * 0.2) + vec2(uTime * 0.03, n * 5.0)) * 9.0; c += mix(vec3(0.35, 0.75, 0.25), vec3(0.85, 1.0, 0.40), n / 2.0) * ramp(0.10, 0.0, abs(fract(h) - 0.5)) * (0.25 + n * 0.12); }
  // what he follows: a target that moves on, locks, and moves on again
  for (int i = 0; i < 3; i++) {
    float n = float(i), t = uTime * 0.22 + n * 0.41, id = floor(t); vec2 a = hash2(vec2(id, n)) * 2.0 - 1.0, b = hash2(vec2(id + 1.0, n)) * 2.0 - 1.0, q = at(3.0 - n * 0.7) - mix(a, b, ramp(0.6, 1.0, fract(t))) * vec2(0.85, 0.65) + vec2(0, 0.4);
    float lock = ramp(0.0, 0.25, fract(t)) * ramp(0.62, 0.55, fract(t)), r = length(q), size = 0.30 - 0.10 * lock; vec2 k = abs(q); float cross_ = min(k.x, k.y) + step(r, size * 0.7) + step(size * 1.4, r);
    c += mix(vec3(0.7, 1.0, 0.35), vec3(1.0, 0.45, 0.2), lock) * (ramp(0.014, 0.0, abs(r - size)) * step(0.35, abs(fract(atan(q.y, q.x) / TAU * 4.0 + 0.125) - 0.5) + lock) + ramp(0.012, 0.0, cross_)) * 0.9;
  }
  return c;
}
vec3 foil(vec2 p) {
  // arrows, all one way
  vec2 q = turn(-0.6) * p * vec2(1.7, 4.6); q.x += hash(vec2(floor(q.y), 1.0)); vec2 f = vec2(fract(q.x), fract(q.y) - 0.5); float shaft = ramp(0.05, 0.0, abs(f.y)) * step(0.15, f.x) * step(f.x, 0.85), tip = ramp(0.08, 0.0, abs(abs(f.y) - (0.92 - f.x) * 1.7)) * step(0.72, f.x) * step(f.x, 0.94), tail = ramp(0.08, 0.0, abs(abs(f.y) - (0.24 - f.x) * 1.8)) * step(0.06, f.x) * step(f.x, 0.24);
  float lit = pow(0.5 + 0.5 * sin(q.x * 1.6 + dot(uTilt, vec2(5.0, 3.6))), 5.0);
  return mix(vec3(0.75, 1.0, 0.40), rainbow(q.x * 0.2 + dot(uTilt, vec2(0.6))), 0.4) * (shaft + tip + tail) * (0.07 + lit * 0.75);
}
vec3 front() { return vec3(0.85, 1.0, 0.55) * (motes(at(-0.45), 2.6, vec2(0.18, 0.05), 0.07) + motes(at(-0.8) + 4.0, 1.7, vec2(0.15, 0.08), 0.05)); }
`,

  // High Noon: heat over an empty street
  "mosshara-noon": `
const vec3 TRIM = vec3(0.90, 0.94, 0.46);
${WEST}
vec3 scene() {
  vec2 q = at(4.4); q.x += 0.03 * sin(q.y * 22.0 + uTime * 2.4) * ramp(-0.4, 0.5, q.y); vec2 s = q - MID - vec2(0, -0.12); float r = length(s), a = atan(s.y, s.x);
  vec3 c = mix(vec3(0.10, 0.34, 0.24), vec3(0.92, 0.80, 0.34), ramp(1.7, 0.2, r));
  c += vec3(1.0, 0.95, 0.62) * ramp(0.62, 0.59, r) + vec3(1.0, 0.86, 0.40) * exp(-max(r - 0.6, 0.0) * 2.6) * 0.7;
  // a clock: twelve rays, and a hand that ticks up to the top
  float tick = floor(uTime) + ramp(0.0, 0.12, fract(uTime)), ray = abs(fract(a / TAU * 12.0) - 0.5); c += vec3(1.0, 0.98, 0.72) * ramp(0.42, 0.5, ray) * step(0.72, r) * ramp(1.5, 0.75, r) * 0.7;
  vec2 hand = turn(-tick * TAU / 60.0) * s; c = mix(c, vec3(0.30, 0.26, 0.08), ramp(0.016, 0.006, abs(hand.x)) * step(hand.y, 0.08) * step(-0.52, hand.y) * 0.85);
  for (int i = 0; i < 3; i++) { float n = float(i); vec2 d = at(3.2 - n * 0.8); float dust = fbm(vec2(d.x * 1.4 + uTime * (0.10 + n * 0.05), d.y * 3.0 + n * 4.0)); c = mix(c, vec3(0.95, 0.82, 0.42), ramp(0.5, 0.8, dust) * ramp(-0.2, 0.5, d.y) * 0.45); }
  return c;
}
vec3 foil(vec2 p) {
  vec2 q = p - MID; float r = length(q), a = atan(q.y, q.x) / TAU, lines = ramp(0.10, 0.0, abs(fract(a * 24.0) - 0.5) * r) * step(0.75, r) + ramp(0.05, 0.0, abs(fract(r * 4.0) - 0.5)) * 0.4, lit = pow(0.5 + 0.5 * sin(a * TAU * 2.0 + dot(uTilt, vec2(4.4, 3.6)) + uTime * 0.2), 4.0);
  return mix(vec3(1.0, 0.92, 0.45), rainbow(a * 2.0 + dot(uTilt, vec2(0.6))), 0.4) * lines * (0.07 + lit * 0.6);
}
vec3 front() { vec2 q = at(-0.6) - vec2(fract(uTime * 0.09) * 5.0 - 2.5, 0.42 - 0.10 * abs(sin(uTime * 1.7))); float r = length(q), w = noise(turn(-uTime * 2.0) * q * 26.0); return vec3(1.0, 0.95, 0.6) * motes(at(-0.45), 3.0, vec2(0.5, 0.02), 0.06) + vec3(0.62, 0.50, 0.24) * ramp(0.17, 0.12, r) * ramp(0.45, 0.65, w) * 0.8; }
`,

  // Vincent Noir: an office high above the city, and the rain on its windows
  "nocthra-vincent": `
const vec3 TRIM = vec3(1.0, 0.78, 0.44);
${WEST}
vec3 scene() {
  vec3 c = mix(vec3(0.05, 0.02, 0.12), vec3(0.28, 0.08, 0.40), ramp(-1.2, 0.8, at(4.8).y));
  for (int i = 0; i < 4; i++) {
    float n = float(i); vec2 q = at(4.6 - n * 0.7); float x = q.x * (2.6 - n * 0.4) + n * 7.3, id = floor(x), h = hash(vec2(id, n)), top = 0.35 + n * 0.12 - h * 1.35, inside = step(top, q.y) * step(abs(fract(x) - 0.5), 0.44);
    vec2 w = vec2(fract(x) * 5.0, q.y * 13.0); float on = step(0.52, hash(floor(w) + id * 9.0 + n)); c = mix(c, mix(vec3(0.16, 0.07, 0.30), vec3(0.05, 0.02, 0.11), n / 3.0), inside);
    c += mix(vec3(1.0, 0.76, 0.36), vec3(0.95, 0.35, 0.95), step(0.75, hash(vec2(id, n + 4.0)))) * inside * on * step(abs(fract(w.x) - 0.5), 0.30) * step(abs(fract(w.y) - 0.5), 0.28) * (0.35 + 0.15 * n) + vec3(0.95, 0.30, 0.90) * ramp(0.02, 0.0, abs(q.y - top)) * inside * step(0.7, h);
  }
  vec2 r = at(0.9) * vec2(9.0, 1.1); float lane = floor(r.x), h = hash(vec2(lane, 2.0)), y = fract(r.y - uTime * (0.35 + h * 0.4) + h * 9.0); return c + vec3(0.85, 0.75, 1.0) * ramp(0.10, 0.0, abs(fract(r.x) - 0.5)) * ramp(0.72, 1.0, y) * step(0.5, h) * 0.5;
}
vec3 foil(vec2 p) {
  // gold inlay of the twenties
  vec2 q = p * vec2(2.0, 1.6); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = vec2(fract(q.x) - 0.5, 1.0 - fract(q.y)); float r = length(f * vec2(1.7, 1.0)), a = atan(f.x * 1.7, f.y), fan = ramp(0.05, 0.0, abs(fract(r * 5.0) - 0.5)) * 0.7 + ramp(0.07, 0.0, abs(fract(a * 3.0) - 0.5)) * step(0.3, r) * 0.7;
  float lit = pow(0.5 + 0.5 * sin(dot(p, vec2(2.0, 1.8)) + dot(uTilt, vec2(4.8, 3.6))), 5.0);
  return mix(vec3(1.0, 0.78, 0.38), rainbow(p.y * 0.3 + dot(uTilt, vec2(0.6))), 0.3) * fan * step(r, 0.95) * (0.07 + lit * 0.7);
}
vec3 front() { vec2 q = at(-0.4); float smoke = fbm(vec2(q.x * 2.0 + sin(q.y * 3.0 + uTime * 0.3) * 0.3, q.y * 1.4 + uTime * 0.16)); return vec3(0.70, 0.50, 0.95) * ramp(0.52, 0.85, smoke) * 0.24 + vec3(1.0, 0.82, 0.45) * motes(at(-0.7), 2.2, vec2(0.04, -0.16), 0.05); }
`,

  // Raven Lux: feathers fall, and two red dots look for someone
  "nocthra-raven": `
const vec3 TRIM = vec3(0.86, 0.56, 1.0);
vec3 scene() {
  vec3 c = mix(vec3(0.03, 0.01, 0.09), vec3(0.22, 0.07, 0.44), ramp(0.35, 0.8, fbm(at(4.4) * 1.3 + 6.0)));
  vec2 m = at(4.6) - MID - vec2(0.25, -0.35); c += vec3(0.80, 0.55, 1.0) * (ramp(0.50, 0.48, length(m)) * ramp(0.42, 0.50, length(m - vec2(0.16, -0.08))) * 1.1 + exp(-max(length(m) - 0.5, 0.0) * 4.0) * 0.25);
  for (int i = 0; i < 5; i++) {
    float n = float(i); vec2 p = at(3.8 - n * 0.65) * (1.5 - n * 0.14) - vec2(sin(uTime * 0.4 + n) * 0.12, uTime * (0.10 + n * 0.02)), cell = floor(p + n * 3.1), h = hash2(cell + n * 5.0); vec2 f = turn(h.x * TAU + sin(uTime * 0.7 + h.y * 9.0) * 0.6) * (fract(p + n * 3.1) - 0.5 + (h - 0.5) * 0.35) * 1.6;
    float wide = 0.15 * sqrt(max(0.0, 1.0 - pow(f.y * 2.0, 2.0))), d = abs(f.y) < 0.5 ? abs(f.x + 0.12 * f.y * f.y) - wide : 1.0, some = step(0.42, hash(cell + 1.3)), barb = 0.6 + 0.4 * sin((f.y - abs(f.x) * 1.6) * 60.0);
    c = mix(c, vec3(0.05, 0.02, 0.12) + vec3(0.26, 0.10, 0.48) * barb * n * 0.2, ramp(0.012, -0.012, d) * some * 0.9); c += vec3(0.85, 0.40, 1.0) * ramp(0.02, 0.0, abs(d)) * some * 0.45;
  }
  for (float s = -1.0; s <= 1.0; s += 2.0) { vec2 q = at(1.6) - MID - vec2(0.7 * sin(uTime * 0.5 * (1.0 + 0.2 * s) + s), 0.5 * cos(uTime * 0.37 + s * 2.0)); c += vec3(1.0, 0.16, 0.36) * (ramp(0.024, 0.010, length(q)) * 1.4 + exp(-length(q) * 16.0) * 0.6); }
  return c;
}
vec3 foil(vec2 p) {
  // cuts, close together, that only show when you lean it
  vec2 q = turn(-0.9) * p; float row = floor(q.y * 9.0), h = hash(vec2(row, 3.0)), y = fract(q.y * 9.0) - 0.5, from = -1.4 + h * 2.0, cut_ = ramp(from, from + 0.15, q.x) * ramp(from + 0.95, from + 0.3, q.x), lit = pow(0.5 + 0.5 * sin(q.x * 1.8 + h * 6.0 + dot(uTilt, vec2(5.2, 4.0))), 6.0);
  return mix(vec3(0.85, 0.45, 1.0), rainbow(q.x * 0.3 + h * 0.3 + dot(uTilt, vec2(0.6))), 0.4) * ramp(0.24 * cut_ + 0.001, 0.0, abs(y)) * cut_ * (0.05 + lit * 0.95);
}
vec3 front() { return vec3(0.85, 0.5, 1.0) * (motes(at(-0.45), 2.6, vec2(0.10, 0.18), 0.06) + motes(at(-0.8) + 4.0, 1.7, vec2(-0.12, 0.16), 0.05)); }
`,

  // Dead Man's Hand: the table goes on forever, and every card on it burns
  "nocthra-deadman": `
const vec3 TRIM = vec3(0.78, 0.52, 1.0);
${WEST}
/** The four suits: 0 heart, 1 diamond, 2 club, 3 spade. Below 0 inside. */
float suit(vec2 p, float kind) {
  p.x = abs(p.x); if (kind > 0.5 && kind < 1.5) { return (p.x * 1.35 + abs(p.y)) - 0.30; }
  if (kind > 1.5 && kind < 2.5) { return min(min(length(p - vec2(0.13, 0.06)) - 0.13, length(p + vec2(0.0, 0.13)) - 0.13), max(p.x - 0.03 - max(p.y - 0.1, 0.0) * 0.3, max(-p.y, p.y - 0.30))); }
  vec2 q = kind > 2.5 ? vec2(p.x, -p.y + 0.02) : p; float d = max(length(vec2(q.x - 0.12, q.y + 0.08)) - 0.14, -9.0); d = min(d, max(q.x * 0.75 + q.y * 0.62 - 0.17, -(q.y + 0.07) - q.x * 0.2)); return kind > 2.5 ? min(d, max(p.x - 0.03 - max(p.y - 0.1, 0.0) * 0.3, max(-p.y, p.y - 0.30))) : d;
}
vec3 scene() {
  vec3 c = mix(vec3(0.03, 0.01, 0.10), vec3(0.20, 0.05, 0.40), ramp(1.8, 0.0, length(at(4.0) - MID)));
  for (int i = 0; i < 5; i++) {
    float n = float(i), z = fract(n / 5.0 + uTime * 0.04); vec2 q = turn(n * 1.3 + uTime * 0.07) * (at(4.6 - z * 3.6) - MID); float a = atan(q.y, q.x), sector = floor(a / TAU * 8.0) + 0.5; vec2 f = turn(-sector * TAU / 8.0) * q - vec2(0.45 + z * 0.9, 0.0); float d = box(turn(TAU * 0.25) * f, vec2(0.13, 0.19) * (0.6 + z), 0.03), s = suit(turn(TAU * 0.25) * f / (0.34 * (0.6 + z)), mod(sector - 0.5 + n + 8.0, 4.0));
    vec3 tone = mod(sector - 0.5 + n + 8.0, 4.0) < 1.5 ? vec3(1.0, 0.30, 0.62) : vec3(0.52, 0.50, 1.0); c += tone * (ramp(0.014, 0.0, abs(d)) + ramp(0.03, -0.03, s) * 0.8 + ramp(0.0, -0.1, d) * 0.15) * ramp(0.0, 0.25, z) * ramp(1.0, 0.7, z);
  }
  return c;
}
vec3 foil(vec2 p) {
  vec2 q = turn(0.785) * p * 3.0, cell = floor(q), f = turn(-0.785) * (fract(q) - 0.5); float kind = mod(cell.x + cell.y * 2.0 + 40.0, 4.0), d = suit(f * 1.05, kind), lit = pow(0.5 + 0.5 * sin(hash(cell) * 3.0 + dot(p, vec2(2.0, 1.6)) + dot(uTilt, vec2(4.8, 3.6))), 5.0);
  return mix(kind < 1.5 ? vec3(1.0, 0.38, 0.66) : vec3(0.70, 0.55, 1.0), rainbow(hash(cell) * 0.4 + dot(uTilt, vec2(0.6))), 0.35) * (ramp(0.03, 0.0, abs(d)) + ramp(0.0, -0.1, d) * 0.25) * (0.07 + lit * 0.75);
}
vec3 front() { return vec3(0.80, 0.45, 1.0) * (motes(at(-0.45), 3.0, vec2(0.05, -0.45), 0.08) + motes(at(-0.8) + 4.0, 1.8, vec2(-0.06, -0.35), 0.05)); }
`,

  // Whiskey: bottles on endless shelves, and a sign that hums
  "cafe-whiskey": `
const vec3 TRIM = vec3(1.0, 0.74, 0.42);
${WEST}
vec3 scene() {
  vec3 c = vec3(0.14, 0.06, 0.08);
  for (int i = 0; i < 3; i++) {
    float n = float(i); vec2 q = at(4.4 - n * 1.1) * (1.5 - n * 0.22) + vec2(n * 3.3, n * 0.4); float row = floor(q.y * 1.5), y = fract(q.y * 1.5), x = q.x * 4.2, id = floor(x), h = hash(vec2(id, row + n * 7.0)), f = fract(x) - 0.5, neck = ramp(0.40, 0.52, y), wide = mix(0.12, 0.36, neck), d = abs(f) - wide; float tall = step(0.16 + h * 0.18, y) * step(y, 0.93);
    vec3 drink = h < 0.3 ? vec3(1.0, 0.52, 0.14) : h < 0.55 ? vec3(0.20, 0.90, 0.80) : h < 0.8 ? vec3(1.0, 0.28, 0.52) : vec3(0.60, 0.95, 0.30); float full = ramp(0.02, 0.05, y - 0.52 - 0.2 * h - 0.01 * sin(uTime * 1.5 + id));
    c = mix(c, vec3(0.10, 0.05, 0.09), 0.25); c += (drink * (0.18 + full * 0.75) + vec3(1.0) * ramp(0.05, 0.0, abs(f + wide * 0.55)) * 0.35) * ramp(0.03, -0.03, d) * tall * (0.35 + n * 0.22) * step(0.18, hash(vec2(id, row + 3.0)));
    c = mix(c, vec3(0.46, 0.22, 0.12), step(0.93, y) * 0.8);
  }
  vec2 s = at(2.2) - MID - vec2(0.0, -0.62); float hum = 0.85 + 0.15 * step(0.08, fract(uTime * 0.7)) * sin(uTime * 31.0) * 0.4; return c + (tube(box(s, vec2(0.72, 0.17), 0.10), vec3(1.0, 0.35, 0.25), 0.014) + tube(star5(s, 0.12, 0.45), vec3(0.3, 0.9, 1.0), 0.010)) * hum * 0.9;
}
vec3 foil(vec2 p) {
  // glasses and bubbles
  vec2 q = p * vec2(4.0, 3.4); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q) - 0.5, id = floor(q); float h = hash(id), d = h < 0.5 ? abs(length(f) - 0.16 - h * 0.3) : abs(max(abs(f.x) - 0.26 + f.y * 0.10, abs(f.y) - 0.30)), lit = pow(0.5 + 0.5 * sin(h * 3.0 + dot(p, vec2(1.8, 2.0)) + dot(uTilt, vec2(4.6, 3.6))), 5.0);
  return mix(vec3(1.0, 0.72, 0.36), rainbow(h * 0.3 + dot(uTilt, vec2(0.6))), 0.4) * ramp(0.05, 0.0, d) * (0.07 + lit * 0.7);
}
vec3 front() { vec2 q = at(-0.5) * 2.8 + vec2(0, uTime * 0.45), cell = floor(q), h = hash2(cell); float r = length(fract(q) - 0.25 - 0.5 * h); return vec3(1.0, 0.80, 0.50) * (ramp(0.015, 0.0, abs(r - 0.07 - h.x * 0.05)) + ramp(0.02, 0.0, length(fract(q) - 0.25 - 0.5 * h + 0.03))) * step(0.6, hash(cell + 3.0)) * 0.7; }
`,

  // Black Market Express: the tunnel, with signs flashing by
  "cafe-express": `
const vec3 TRIM = vec3(0.98, 0.62, 0.42);
${WEST}
vec3 scene() {
  vec2 m = at(3.6) - MID; float r = max(length(m), 0.02), a = atan(m.y, m.x), z = 1.0 / r + uTime * 1.3; vec3 c = mix(vec3(0.16, 0.08, 0.14), vec3(0.03, 0.02, 0.06), ramp(0.9, 0.05, r));
  float rib = ramp(0.38, 0.5, abs(fract(z) - 0.5)), id = floor(z), seg_ = floor(a / TAU * 14.0), lit = step(0.62, hash(vec2(id, seg_)));
  c += mix(vec3(0.55, 0.28, 0.22), vec3(0.24, 0.16, 0.36), hash(vec2(seg_, 1.0))) * rib * r * 0.9; c += (hash(vec2(seg_, id)) < 0.5 ? vec3(1.0, 0.42, 0.22) : vec3(0.25, 0.90, 0.95)) * lit * step(abs(fract(a / TAU * 14.0) - 0.5), 0.32) * step(abs(fract(z) - 0.25), 0.10) * ramp(0.1, 0.8, r) * 0.95;
  // the two rails
  for (float s = -1.0; s <= 1.0; s += 2.0) { float rail = abs(m.x - s * 0.62 * m.y) / max(m.y, 0.03); c += vec3(1.0, 0.72, 0.42) * ramp(0.09, 0.0, rail) * step(0.02, m.y) * (0.5 + 0.5 * pow(fract(z * 0.5), 4.0)); }
  return c + vec3(1.0, 0.80, 0.55) * exp(-r * 6.0) * (0.9 + 0.2 * sin(uTime * 13.0));
}
vec3 foil(vec2 p) {
  // plates and rivets, sprayed over
  vec2 q = p * vec2(2.2, 2.8); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q) - 0.5, k = abs(f); float seam = ramp(0.03, 0.0, 0.48 - max(k.x, k.y)), rivet = ramp(0.05, 0.02, length(k - 0.38)), h = hash(floor(q)), lit = pow(0.5 + 0.5 * sin(h * 4.0 + dot(p, vec2(2.0, 1.4)) + dot(uTilt, vec2(4.8, 3.6))), 5.0), paint = ramp(0.05, 0.0, abs(fbm(p * 2.0 + 4.0) - 0.5)); 
  return mix(vec3(1.0, 0.62, 0.36), rainbow(h * 0.4 + dot(uTilt, vec2(0.6))), 0.4) * (seam * 0.7 + rivet) * (0.07 + lit * 0.7) + rainbow(p.x * 0.5 + p.y * 0.3 + dot(uTilt, vec2(0.5))) * paint * (0.05 + lit * 0.35);
}
vec3 front() { vec2 q = at(-0.6) - MID; float a = atan(q.y, q.x), n = floor(a * 7.0), h = hash(vec2(n, 3.0)), l = fract(length(q) * 0.4 - uTime * (0.7 + h * 0.5) + h * 5.0); return vec3(1.0, 0.70, 0.40) * ramp(0.10, 0.0, abs(fract(a * 7.0) - 0.5)) * ramp(0.0, 0.05, l) * ramp(0.20, 0.08, l) * step(0.6, h) * ramp(0.3, 0.8, length(q)) * 0.7; }
`,

  // ---------------------------------------------------------------- super rares
  // Scarlett Vayne: a duel of tracers. Every shot leaves its line in the sky, and where two cross there's a star
  "cindra-scarlett": `${HERO}
const vec3 TRIM = vec3(1.0, 0.52, 0.42);
vec3 scene() {
  vec2 far = at(5.0); vec3 c = mix(vec3(0.07, 0.01, 0.08), vec3(0.50, 0.05, 0.16), ramp(0.35, 0.8, fbm(far * 1.3 + 4.0))) + vec3(1.0, 0.45, 0.20) * ramp(0.5, 0.9, fbm(far * 2.4 + uTime * 0.02)) * 0.4;
  c += stripedSun(at(4.6) - MID - vec2(0.0, 0.10), 0.86, vec3(1.0, 0.72, 0.32), vec3(1.0, 0.10, 0.34)) * 0.85;
  for (int i = 0; i < 9; i++) {
    float n = float(i), when = uTime * 0.24 + n * 0.111, id = floor(when), t = fract(when); vec2 h = hash2(vec2(id, n)) * 2.0 - 1.0, q = at(3.8 - n * 0.32) - MID; vec2 a = vec2(-1.9, h.x * 1.3), b = vec2(1.9, h.y * 1.3); if (mod(n, 2.0) > 0.5) { a.x = -a.x; b.x = -b.x; }
    float head = min(t * 7.0, 1.0); vec2 tip = mix(a, b, head); float d = seg(q, a, tip), glow = ramp(1.0, 0.25, t);
    c += (vec3(1.0, 0.92, 0.80) * ramp(0.010, 0.002, d) * 1.2 + mix(vec3(1.0, 0.16, 0.34), vec3(1.0, 0.62, 0.22), hash(vec2(n, id))) * exp(-d * 30.0) * 0.55) * glow; vec2 k = abs(q - mix(a, b, 0.5)); c += vec3(1.0, 0.85, 0.6) * min(0.0016 / (k.x * k.y + 0.0012), 1.2) * ramp(0.22, 0.0, k.x + k.y) * ramp(0.12, 0.3, t) * ramp(1.0, 0.5, t);
  }
  return c;
}
vec3 foil(vec2 p) {
  // a web of straight lines between stars, as her bullets drew it
  vec2 q = p * 2.0, id = floor(q); float lines = 0.0, dots_ = 0.0; vec2 here = id + 0.2 + 0.6 * hash2(id);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = id + vec2(x, y), s = o + 0.2 + 0.6 * hash2(o); lines += ramp(0.022, 0.0, seg(q, here, s)) * step(0.35, hash(o + id)); vec2 k = abs(q - s); dots_ += min(0.004 / (k.x * k.y + 0.002), 1.0) * ramp(0.26, 0.0, k.x + k.y); }
  float run = pow(0.5 + 0.5 * sin(dot(p, vec2(3.0, 2.2)) + dot(uTilt, vec2(5.0, 4.0)) - uTime * 0.6), 5.0); vec3 colors = prism(p.x * 0.4 + p.y * 0.3);
  return mix(vec3(1.0, 0.42, 0.36), colors, 0.55) * (min(lines, 1.0) * (0.10 + run * 0.6) + dots_ * (0.3 + run * 0.5)) + mix(colors, vec3(1.0, 0.75, 0.6), 0.4) * sweep(p, vec2(0.8, 0.5), 5.5) * 0.36 + glitter(p, 23.0) * 0.8 + sparks(p, 3.4) * mix(vec3(1), colors, 0.3);
}
${CARTRIDGES}${SATIN}vec3 front() {
  // spent shells tumble past, still glowing
  vec2 q = at(-0.6) * 1.7 - vec2(uTime * 0.10, uTime * 0.5), cell = floor(q), h = hash2(cell); vec2 f = turn(h.x * TAU + uTime * (2.0 + h.y * 3.0)) * (fract(q) - 0.3 - 0.4 * h); float d = box(f, vec2(0.022, 0.060), 0.008);
  return (mix(vec3(1.0, 0.72, 0.34), vec3(1.0, 0.95, 0.8), ramp(0.0, -0.012, d)) * ramp(0.006, -0.006, d) + vec3(1.0, 0.3, 0.2) * exp(-max(d, 0.0) * 40.0) * 0.25) * step(0.62, hash(cell + 4.0)) + vec3(1.0, 0.55, 0.30) * motes(at(-0.4), 3.0, vec2(0.08, -0.4), 0.07);
}
`,

  // Jax Hellborn: he carries a sun, and it's awake
  "cindra-jax": `${HERO}
const vec3 TRIM = vec3(1.0, 0.72, 0.30);
vec3 scene() {
  vec3 c = vec3(0.10, 0.02, 0.04) + vec3(1.0, 0.8, 0.6) * motes(at(6.0), 7.0, vec2(0), 0.10) * 0.8; vec2 q = at(4.4) - MID; float r = length(q), a = atan(q.y, q.x);
  // its surface boils, and arcs of fire stand on its rim
  float boil = fbm(q * 3.0 + vec2(uTime * 0.12, -uTime * 0.08)), cells = fbm(q * 7.0 + boil * 3.0 - uTime * 0.10), disk = ramp(1.02, 0.98, r); c = mix(c, mix(vec3(0.86, 0.14, 0.03), vec3(1.0, 0.86, 0.42), ramp(0.32, 0.68, cells * 0.6 + boil * 0.5)) * (0.7 + 0.4 * ramp(1.0, 0.0, r)), disk);
  for (int i = 0; i < 6; i++) { float n = float(i), w = a - n * 1.047 - 0.15 * sin(uTime * 0.2 + n); w = abs(mod(w + 3.1416, TAU) - 3.1416); float high = (0.22 + 0.16 * hash(vec2(n, 2.0))) * (0.8 + 0.2 * sin(uTime * 0.7 + n * 2.0)), arc = abs(length(vec2(w * 1.35, max(r - 0.98, 0.0) * 1.1)) - high); c += vec3(1.0, 0.45, 0.12) * (ramp(0.05, 0.0, arc) * 0.8 + exp(-arc * 16.0) * 0.4) * step(0.97, r); }
  c += vec3(1.0, 0.42, 0.10) * exp(-max(r - 1.0, 0.0) * 3.0) * (1.0 - disk) * 0.8;
  // rings of pressure run out from it
  for (int i = 0; i < 3; i++) { float t = fract(uTime * 0.18 + float(i) / 3.0); vec2 k = at(3.0 - float(i) * 0.7) - MID; c += vec3(1.0, 0.80, 0.46) * ramp(0.05, 0.0, abs(length(k * vec2(1.0, 1.0)) - 0.4 - t * 1.7)) * ramp(1.0, 0.2, t) * ramp(0.0, 0.1, t) * 0.6; }
  return c;
}
vec3 foil(vec2 p) {
  // plates of cooling metal, white hot between them
  vec2 q = p * 3.0, id = floor(q), f = fract(q); float near = 9.0, next = 9.0, h = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), k = hash2(id + o); float d = length(o + k - f); if (d < near) { next = near; near = d; h = k.x; } else if (d < next) { next = d; } }
  float gap = ramp(0.10, 0.0, next - near), run = pow(0.5 + 0.5 * sin(length(p - MID) * 5.0 - uTime * 1.1 + dot(uTilt, vec2(4.6, 3.6)) + h), 5.0); vec3 colors = prism(h * 0.4 + length(p - MID) * 0.5);
  return mix(vec3(1.0, 0.62, 0.24), colors, 0.45) * (gap * (0.12 + run * 0.95) + run * 0.10) + mix(colors, vec3(1.0, 0.85, 0.5), 0.45) * sweep(p, vec2(0.7, 0.6), 5.0) * 0.38 + (glitter(p, 22.0) + sparks(p, 3.2)) * vec3(1.0, 0.92, 0.8);
}
${CARTRIDGES}${SATIN}vec3 front() { return vec3(1.0, 0.60, 0.22) * (motes(at(-0.35), 3.4, vec2(0.10, -0.75), 0.08) + motes(at(-0.75) + 4.0, 2.0, vec2(-0.12, -0.65), 0.07) + motes(at(-1.1) + 9.0, 1.3, vec2(0.10, -0.55), 0.05)); }
`,

  // Nyxara: where her mount runs, space tears
  "vitrix-nyxara": `${HERO}
const vec3 TRIM = vec3(0.66, 0.74, 1.0);
vec3 scene() {
  vec2 far = at(5.4); float gas = fbm(far * 1.2 + 2.0); vec3 c = mix(vec3(0.02, 0.02, 0.10), vec3(0.16, 0.16, 0.56), ramp(0.35, 0.75, gas)); c += vec3(0.9, 0.94, 1.0) * (motes(at(6.4), 7.0, vec2(0), 0.11) + motes(at(5.6) + 5.0, 12.0, vec2(0), 0.11) * 0.7);
  // the rift: its edges are splinters, and behind it lies another sky
  vec2 q = turn(0.35) * (at(3.4) - MID); float jag = (noise(vec2(q.y * 5.0, 1.0)) - 0.5) * 0.28 + (noise(vec2(q.y * 14.0, 4.0)) - 0.5) * 0.10, open = (0.46 + 0.05 * sin(uTime * 0.6)) * sqrt(max(0.0, 1.0 - pow(q.y / 1.75, 2.0))), d = abs(q.x + jag) - open, inside = ramp(0.0, -0.02, d);
  vec2 s = at(7.5); float swirl = fbm(turn(length(s - MID) * 1.4 - uTime * 0.12) * (s - MID) * 1.5 + 7.0); vec3 other = mix(vec3(0.20, 0.04, 0.40), vec3(0.30, 0.92, 1.0), ramp(0.35, 0.75, swirl)) + vec3(1.0, 0.45, 0.85) * ramp(0.55, 0.85, fbm(s * 2.6 - uTime * 0.05)) * 0.7 + motes(s, 5.0, vec2(0.1, 0.0), 0.12);
  c = mix(c, other, inside); c += vec3(0.70, 0.85, 1.0) * (ramp(0.025, 0.0, abs(d)) * 1.2 + exp(-abs(d) * 9.0) * 0.45);
  // dust of stars streams out of it
  for (int i = 0; i < 4; i++) { float n = float(i); vec2 k = turn(0.35) * (at(2.6 - n * 0.6) - MID); float lane = floor(k.y * (3.0 + n)), h = hash(vec2(lane, n)), x = fract(abs(k.x) * 0.45 - uTime * (0.10 + 0.12 * h) + h * 6.0); c += mix(vec3(0.5, 0.8, 1.0), vec3(1.0, 0.6, 0.95), h) * ramp(0.10, 0.0, abs(fract(k.y * (3.0 + n)) - 0.5)) * ramp(0.0, 0.03, x) * ramp(0.28, 0.02, x) * step(0.55, h) * ramp(0.2, 0.6, abs(k.x)) * 0.8; }
  return c;
}
vec3 foil(vec2 p) {
  // broken glass, each splinter with a sky of its own
  vec2 q = turn(0.4) * p * vec2(2.2, 1.7), id = floor(q), f = fract(q); float side = step(f.x + f.y * (hash(id) * 0.8 + 0.6), 0.5 + hash(id + 2.0) * 0.6), h = hash(id * 2.0 + side), edge_ = ramp(0.05, 0.0, abs(f.x + f.y * (hash(id) * 0.8 + 0.6) - 0.5 - hash(id + 2.0) * 0.6)) + ramp(0.03, 0.0, min(f.x, f.y));
  float run = pow(0.5 + 0.5 * sin(h * TAU + dot(uTilt, vec2(6.0, 5.0)) + dot(p, vec2(1.0, 0.8)) + uTime * 0.35), 7.0); vec3 colors = prism(h * 0.8 + p.y * 0.3);
  return mix(vec3(0.55, 0.80, 1.0), colors, 0.6) * (run * 0.42 + min(edge_, 1.0) * (0.08 + run * 0.7)) + mix(colors, vec3(0.85, 0.9, 1.0), 0.4) * sweep(p, vec2(0.55, -0.8), 5.5) * 0.36 + (glitter(p, 24.0) + sparks(p, 3.8) * 1.1) * mix(vec3(1), colors, 0.3);
}
${CARTRIDGES}${SATIN}vec3 front() { return vec3(0.66, 0.86, 1.0) * motes(at(-0.4), 3.2, vec2(0.45, 0.05), 0.08) + vec3(1.0, 0.62, 0.95) * motes(at(-0.8) + 4.0, 2.0, vec2(0.38, -0.04), 0.06); }
`,

  // Seraphine Six: six beams, and the hall of an angel made of them
  "vitrix-seraphine": `${HERO}
const vec3 TRIM = vec3(0.70, 0.95, 1.0);
vec3 scene() {
  vec3 c = mix(vec3(0.02, 0.04, 0.14), vec3(0.10, 0.34, 0.66), ramp(1.9, 0.1, length(at(4.8) - MID))) + vec3(0.9, 0.97, 1.0) * motes(at(6.0), 7.0, vec2(0), 0.10);
  // halo behind halo
  for (int i = 0; i < 6; i++) { float n = float(i); vec2 q = turn(uTime * 0.05 * (mod(n, 2.0) * 2.0 - 1.0) + n * 0.4) * (at(4.6 - n * 0.5) - MID - vec2(0, -0.12)); float r = length(q), size = 1.55 - n * 0.22, a = atan(q.y, q.x) / TAU, marks = step(abs(fract(a * (36.0 - n * 4.0)) - 0.5), 0.12) * step(abs(r - size + 0.05), 0.03); c += mix(vec3(0.22, 0.72, 1.0), vec3(0.94, 1.0, 1.0), n / 5.0) * (ramp(0.012, 0.0, abs(r - size)) * 0.9 + marks * 0.7 + exp(-abs(r - size) * 16.0) * 0.14); }
  // six shafts of light open like wings
  vec2 w = at(3.0) - MID - vec2(0, 0.10); float a = atan(abs(w.x), -w.y), r = length(w); for (int i = 0; i < 3; i++) { float n = float(i), aim = 0.42 + n * 0.55 + 0.05 * sin(uTime * 0.5 + n), beat = pow(0.5 + 0.5 * sin(uTime * 1.2 - n * 0.9 - r * 3.0), 4.0), d = abs(a - aim) * r; c += vec3(0.62, 0.95, 1.0) * (ramp(0.05, 0.0, d) * (0.45 + beat * 0.7) + exp(-d * 9.0) * 0.25) * ramp(0.25, 0.6, r) * ramp(2.1, 0.9, r); }
  return c;
}
vec3 foil(vec2 p) {
  // feathers cut like blades, in tiers
  vec2 q = p - MID - vec2(0, 0.45); q.x = abs(q.x); float a = atan(q.x, -q.y), r = length(q), row = floor(r * 3.2), l = fract(r * 3.2), f = fract(a * (3.0 + row * 1.6) + 0.5 * mod(row, 2.0)) - 0.5, d = abs(abs(f) - 0.42 * (1.0 - pow(l, 3.0))), run = pow(0.5 + 0.5 * sin(r * 4.0 - uTime * 0.8 - dot(uTilt, vec2(5.0, 4.0)) + a), 5.0); vec3 colors = prism(r * 0.6 + a * 0.2);
  return mix(vec3(0.6, 0.95, 1.0), colors, 0.55) * (ramp(0.05, 0.0, d) * (0.07 + run * 0.65) + ramp(0.02, 0.0, abs(f)) * run * 0.6) + mix(colors, vec3(0.9, 1.0, 1.0), 0.45) * sweep(p, vec2(0.7, 0.6), 6.0) * 0.38 + (glitter(p, 24.0) + sparks(p, 3.6) * 1.1) * mix(vec3(1), colors, 0.3);
}
${CARTRIDGES}${SATIN}vec3 front() {
  vec3 c = vec3(0.8, 0.98, 1.0) * (motes(at(-0.45), 3.0, vec2(0.05, 0.22), 0.07) + motes(at(-0.9) + 4.0, 1.8, vec2(-0.08, 0.18), 0.05)); vec2 q = at(-0.35) - MID; float t = fract(uTime * 0.3); vec2 aim = (hash2(vec2(floor(uTime * 0.3), 2.0)) * 2.0 - 1.0) * vec2(0.7, 0.55), k = q - aim; float r = length(k), size = 0.22 - 0.10 * ramp(0.0, 0.3, t);
  return c + vec3(0.4, 1.0, 1.0) * ramp(0.010, 0.0, abs(r - size)) * step(0.3, abs(fract(atan(k.y, k.x) / TAU * 4.0) - 0.5) * 2.0) * ramp(0.0, 0.1, t) * ramp(0.7, 0.5, t) * 0.5;
}
`,

  // Alexander Cross: the star of his office, seen from orbit
  "mosshara-cross": `${HERO}
const vec3 TRIM = vec3(0.86, 0.96, 0.56);
vec3 scene() {
  vec2 far = at(5.2); vec3 c = mix(vec3(0.02, 0.07, 0.09), vec3(0.08, 0.36, 0.28), ramp(0.35, 0.8, fbm(far * 1.3 + 9.0))) + vec3(0.92, 1.0, 0.92) * (motes(at(6.2), 7.0, vec2(0), 0.10) + motes(at(5.5) + 5.0, 12.0, vec2(0), 0.10) * 0.7);
  for (int i = 0; i < 5; i++) {
    float n = float(i); vec2 q = turn(0.10 * sin(uTime * 0.25 + n * 0.5)) * (at(4.5 - n * 0.55) - MID - vec2(0, -0.10)); float d = star5(q, 1.35 - n * 0.25, 0.45), r = length(q); vec3 tone = mix(vec3(0.20, 0.86, 0.46), vec3(1.0, 0.96, 0.62), n / 4.0);
    c += tone * (ramp(0.018, 0.0, abs(d)) * 0.9 + exp(-abs(d) * 13.0) * 0.20 + ramp(0.0, -0.4, d) * 0.06); if (i == 0) { float a = atan(q.y, q.x) / TAU; c += tone * (ramp(0.014, 0.0, abs(r - 1.52)) + step(abs(fract(a * 48.0) - 0.5), 0.08) * step(abs(r - 1.44), 0.045)) * 0.7; }
  }
  // beams come down and meet
  for (int i = 0; i < 5; i++) { float n = float(i), t = fract(uTime * 0.14 + n * 0.2); vec2 q = at(3.0 - n * 0.4) - MID; vec2 from = vec2((n - 2.0) * 0.62 + 0.2 * sin(uTime * 0.3 + n), -1.6), to = vec2((1.0 - ramp(0.0, 0.7, t)) * (n - 2.0) * 0.5, 0.55); float d = seg(q, from, to); c += mix(vec3(0.4, 1.0, 0.6), vec3(1.0, 1.0, 0.8), ramp(0.6, 0.8, t)) * (ramp(0.012, 0.0, d) + exp(-d * 22.0) * 0.3) * ramp(0.0, 0.2, t) * ramp(1.0, 0.85, t) * 0.8; }
  return c;
}
vec3 foil(vec2 p) {
  // banknote lines: waves so fine that they shimmer
  vec2 q = p - MID; float r = length(q), a = atan(q.y, q.x), w1 = sin(r * 60.0 + sin(a * 10.0) * 3.0), w2 = sin(r * 60.0 - sin(a * 10.0) * 3.0), lines = ramp(0.55, 1.0, w1) * 0.5 + ramp(0.55, 1.0, w2) * 0.5, medal = ramp(0.02, 0.0, abs(star5(q, 0.98, 0.45))), run = pow(0.5 + 0.5 * sin(a * 3.0 + r * 2.0 + dot(uTilt, vec2(5.0, 4.0)) - uTime * 0.5), 5.0); vec3 colors = prism(a * 0.3 + r * 0.4);
  return mix(vec3(0.70, 1.0, 0.55), colors, 0.55) * (lines * (0.04 + run * 0.50) + medal * (0.25 + run)) + mix(colors, vec3(1.0, 1.0, 0.8), 0.4) * sweep(p, vec2(0.75, 0.5), 5.5) * 0.36 + (glitter(p, 23.0) + sparks(p, 3.4)) * vec3(1.0, 1.0, 0.9);
}
${CARTRIDGES}${SATIN}vec3 front() { return vec3(0.75, 1.0, 0.62) * motes(at(-0.45), 2.9, vec2(0.05, -0.16), 0.07) + vec3(1.0, 0.92, 0.55) * motes(at(-0.85) + 4.0, 1.8, vec2(-0.06, -0.14), 0.06); }
`,

  // Atlas Kane: the ground after his hammer came down
  "mosshara-atlas": `${HERO}
const vec3 TRIM = vec3(1.0, 0.86, 0.42);
vec3 scene() {
  vec3 c = mix(vec3(0.05, 0.08, 0.07), vec3(0.34, 0.44, 0.16), ramp(1.0, -1.3, at(5.0).y + fbm(at(5.0) * 1.5) * 0.6)); vec2 m = at(4.6) - MID; c += stripedSun(m - vec2(0.0, -0.2), 0.75, vec3(0.95, 1.0, 0.55), vec3(0.30, 0.80, 0.36)) * 0.6;
  // rocks that don't fall
  for (int i = 0; i < 5; i++) { float n = float(i); vec2 q = at(4.0 - n * 0.55) * (1.3 - n * 0.10) + vec2(n * 1.7, uTime * 0.035 * (1.0 + n * 0.3)), id = floor(q), h = hash2(id + n * 3.0), f = turn(h.x * TAU + uTime * 0.12 * (h.y - 0.5)) * (fract(q) - 0.5 + (h - 0.5) * 0.3); float a = atan(f.y, f.x), size = 0.16 + 0.10 * h.y, facet = floor(a / TAU * 7.0), w = (fract(a / TAU * 7.0) - 0.5) * TAU / 7.0, d = length(f) * cos(w) - size * (0.85 + 0.3 * hash(vec2(facet, h.x))); c = mix(c, mix(vec3(0.16, 0.24, 0.18), vec3(0.46, 0.50, 0.34), hash(vec2(facet, h.y))) * (0.6 + n * 0.08), ramp(0.01, -0.01, d) * step(0.45, h.x)); c += vec3(0.75, 1.0, 0.35) * ramp(0.02, 0.0, abs(d + 0.03)) * step(0.45, h.x) * 0.5; }
  // cracks full of light run out from where it struck
  vec2 k = at(1.6) - vec2(0.0, 0.55); k.y *= 2.6; float r = length(k), a = atan(k.y, k.x) + 0.5 * (noise(vec2(r * 4.0, 2.0)) - 0.5), beat = 0.7 + 0.3 * sin(uTime * 2.0 - r * 5.0), crack = ramp(0.14, 0.0, abs(fract(a / TAU * 9.0) - 0.5) * r * 2.2) * ramp(2.6, 0.2, r); c += mix(vec3(0.45, 1.0, 0.35), vec3(1.0, 0.92, 0.55), crack) * crack * beat * ramp(-0.5, 0.2, k.y);
  float wave = fract(uTime * 0.25); return c + vec3(0.8, 1.0, 0.5) * ramp(0.12, 0.0, abs(r - wave * 3.2)) * ramp(1.0, 0.2, wave) * 0.5;
}
vec3 foil(vec2 p) {
  // the patterns on his arms: steps, triangles and lines
  vec2 q = turn(0.785) * p * 2.1, id = floor(q), f = fract(q) - 0.5, k = abs(f); float h = hash(id), d = h < 0.34 ? abs(max(k.x, k.y) - 0.34) : h < 0.67 ? abs(k.x + k.y - 0.42) : min(abs(f.x + f.y), abs(f.x - f.y)) + step(0.42, max(k.x, k.y)); d = min(d, abs(max(k.x, k.y) - 0.19) + step(0.5, h));
  float run = pow(0.5 + 0.5 * sin(dot(p, vec2(2.4, 2.8)) + h * 1.5 + dot(uTilt, vec2(5.0, 4.0)) - uTime * 0.6), 5.0); vec3 colors = prism(h * 0.4 + p.y * 0.3);
  return mix(vec3(0.85, 1.0, 0.42), colors, 0.5) * ramp(0.05, 0.0, d) * (0.10 + run * 0.8) + mix(colors, vec3(1.0, 0.95, 0.6), 0.45) * sweep(p, vec2(0.7, 0.6), 5.0) * 0.38 + (glitter(p, 22.0) + sparks(p, 3.2)) * vec3(1.0, 0.98, 0.85);
}
${CARTRIDGES}${SATIN}vec3 front() { return vec3(0.80, 1.0, 0.45) * (motes(at(-0.4), 3.0, vec2(0.04, -0.5), 0.08) + motes(at(-0.8) + 4.0, 1.9, vec2(-0.05, -0.4), 0.06)) + vec3(1.0, 0.85, 0.5) * motes(at(-1.1) + 8.0, 1.3, vec2(0.05, -0.35), 0.05); }
`,

  // Lady Velvet: her wheel turns, and the ball never stops where you want
  "nocthra-velvet": `${HERO}
const vec3 TRIM = vec3(1.0, 0.80, 0.52);
vec3 scene() {
  vec3 c = mix(vec3(0.05, 0.01, 0.12), vec3(0.34, 0.05, 0.42), ramp(0.35, 0.8, fbm(at(5.0) * 1.2 + 5.0))) + vec3(1.0, 0.85, 0.95) * motes(at(6.0), 7.0, vec2(0), 0.10);
  // curtains at both sides
  vec2 v_ = at(4.6); float fold = 0.5 + 0.5 * sin(v_.x * 24.0 + sin(v_.y * 2.0) * 1.2), side = ramp(0.55, 0.85, abs(v_.x) + 0.10 * sin(v_.y * 2.2)); c = mix(c, mix(vec3(0.16, 0.02, 0.22), vec3(0.72, 0.10, 0.62), pow(fold, 2.0)), side * 0.85);
  vec2 q = at(3.6) - MID; float r = length(q), a = atan(q.y, q.x) / TAU + uTime * 0.02, slot = floor(a * 24.0), f = fract(a * 24.0) - 0.5; bool red = mod(slot, 2.0) > 0.5; float band_ = step(0.88, r) * step(r, 1.22);
  c = mix(c, (red ? vec3(0.78, 0.08, 0.42) : vec3(0.10, 0.03, 0.22)) * (0.8 + 0.2 * cos(f * 3.0)), band_ * 0.85); c += vec3(1.0, 0.78, 0.42) * (ramp(0.014, 0.0, abs(r - 0.88)) + ramp(0.018, 0.0, abs(r - 1.22)) + ramp(0.010, 0.0, abs(r - 1.40)) + ramp(0.03, 0.0, abs(abs(f) - 0.5) * r) * band_ * 0.8 + ramp(0.030, 0.018, abs(r - 1.31) + abs(f) * 0.06) * step(abs(f), 0.35)) * 0.9;
  float w = -uTime * 0.7 + sin(uTime * 0.5); vec2 ball_ = q - vec2(cos(w), sin(w)) * 1.05; c += vec3(1.0) * ramp(0.055, 0.035, length(ball_)) + vec3(1.0, 0.75, 1.0) * exp(-length(ball_) * 9.0) * 0.6;
  for (int i = 0; i < 3; i++) { float n = float(i); vec2 k = at(2.8 - n * 0.6) - MID; float t = atan(k.y, k.x) - uTime * 0.25 - n * 2.1, near = abs(length(k) - 0.62 - n * 0.06); c += vec3(0.95, 0.45, 1.0) * exp(-near * 24.0) * pow(0.5 + 0.5 * cos(t), 8.0) * 0.8; }
  return c;
}
vec3 foil(vec2 p) {
  // the back of an expensive card: diamonds with a flower of lines in each
  vec2 q = turn(0.785) * p * 2.3, id = floor(q), f = fract(q) - 0.5; float r = length(f), a = atan(f.y, f.x), rose = abs(r - 0.30 * abs(cos(a * 4.0))), grid = 0.5 - max(abs(f.x), abs(f.y)), run = pow(0.5 + 0.5 * sin(dot(p, vec2(2.4, 2.4)) + hash(id) + dot(uTilt, vec2(5.0, 4.0)) - uTime * 0.55), 5.0); vec3 colors = prism(p.x * 0.35 + p.y * 0.25);
  return mix(vec3(1.0, 0.66, 0.80), colors, 0.5) * (ramp(0.03, 0.0, rose) + ramp(0.03, 0.0, grid) + ramp(0.02, 0.0, abs(grid - 0.06)) * 0.6) * (0.08 + run * 0.7) + mix(colors, vec3(1.0, 0.85, 0.75), 0.4) * sweep(p, vec2(0.8, 0.5), 5.0) * 0.38 + (glitter(p, 24.0) + sparks(p, 3.6) * 1.1) * vec3(1.0, 0.92, 0.95);
}
${CARTRIDGES}${SATIN}vec3 front() {
  // chips tumble past you
  vec2 q = at(-0.6) * 1.35 - vec2(uTime * 0.05, uTime * 0.22), id = floor(q), h = hash2(id), f = turn(h.x * TAU) * (fract(q) - 0.35 - 0.3 * h); f.y /= 0.25 + 0.75 * abs(sin(uTime * (0.6 + h.y) + h.x * 6.0)); float r = length(f), rim = step(0.5, fract(atan(f.y, f.x) / TAU * 8.0)); vec3 chip = mix(vec3(0.85, 0.20, 0.75), vec3(1.0, 0.92, 0.85), rim * step(0.075, r)) * ramp(0.105, 0.098, r);
  return chip * step(0.68, hash(id + 5.0)) * 0.8 + vec3(1.0, 0.72, 0.92) * motes(at(-0.4), 3.0, vec2(0.05, -0.15), 0.06);
}
`,

  // Lucian Graves: the graveyard he keeps leaving
  "nocthra-lucian": `${HERO}
const vec3 TRIM = vec3(0.76, 0.66, 1.0);
vec3 scene() {
  vec2 far = at(5.2); vec3 c = mix(vec3(0.03, 0.02, 0.10), vec3(0.16, 0.10, 0.40), ramp(0.8, -1.2, far.y)); vec2 m = at(5.0) - MID - vec2(-0.30, -0.38); float r = length(m); c += vec3(0.86, 0.84, 1.0) * ramp(0.52, 0.50, r) * (0.72 + 0.28 * fbm(m * 4.0)) + vec3(0.50, 0.42, 1.0) * exp(-max(r - 0.5, 0.0) * 2.8) * 0.5;
  // stones and crosses on hills, mist between them, and those who lie there stand up
  for (int i = 0; i < 5; i++) {
    float n = float(i); vec2 q = at(4.4 - n * 0.62); float ground = 0.05 + n * 0.12 + 0.10 * sin(q.x * 1.6 + n * 2.0), x = q.x * (1.9 - n * 0.16) + n * 4.4, id = floor(x), h = hash(vec2(id, n)); vec2 f = vec2((fract(x) - 0.5) / (1.9 - n * 0.16), q.y - ground); float grave = h < 0.45 ? max(length(vec2(f.x, max(-f.y - 0.17, 0.0))) - 0.085, abs(f.x) - 0.085) : min(box(f + vec2(0, 0.14), vec2(0.022, 0.17), 0.004), box(f + vec2(0, 0.21), vec2(0.085, 0.022), 0.004));
    grave = max(grave, -f.y - 0.31); vec3 dark = mix(vec3(0.13, 0.09, 0.30), vec3(0.03, 0.02, 0.09), n / 4.0); float t = fract(uTime * 0.10 + h * 3.0), up = ramp(0.0, 0.5, t) * ramp(1.0, 0.7, t); vec2 g = f + vec2(0.0, 0.30 * up); float ghost = min(length(g + vec2(0, 0.16)) - 0.045, max(abs(g.x) - 0.075 - 0.02 * sin(g.y * 40.0 + uTime * 3.0) * ramp(-0.05, 0.1, g.y), abs(g.y) - 0.11)); ghost = min(ghost, max(abs(g.x) - 0.085, abs(g.y + 0.19) - 0.008));
    c += vec3(0.55, 0.70, 1.0) * (ramp(0.012, -0.012, ghost) * 0.45 + exp(-max(ghost, 0.0) * 26.0) * 0.22) * up * step(0.5, h); c = mix(c, dark, max(ramp(0.0, 0.015, q.y - ground), ramp(0.006, -0.006, grave) * step(0.12, h))); float mist = fbm(vec2(q.x * 1.4 + uTime * 0.05 * (1.0 + n * 0.3), q.y * 4.0 + n * 3.0)); c += vec3(0.46, 0.40, 0.95) * ramp(0.42, 0.85, mist) * ramp(-0.12, 0.08, q.y - ground) * ramp(0.7, 0.1, q.y - ground) * 0.34;
  }
  return c;
}
vec3 foil(vec2 p) {
  // tracery of a church window
  vec2 q = p * vec2(2.2, 1.35); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = vec2(abs(fract(q.x) - 0.5), fract(q.y)); float arch = abs(length(vec2(f.x + 0.35, min(f.y - 0.55, 0.0) * 0.8)) - 0.82), inner = abs(length(vec2(f.x + 0.35, min(f.y - 0.60, 0.0) * 0.8)) - 0.70), ring_ = abs(length(vec2(f.x, (f.y - 0.42) * 0.7)) - 0.11), run = pow(0.5 + 0.5 * sin(p.y * 2.6 + p.x * 1.4 + dot(uTilt, vec2(5.0, 4.0)) - uTime * 0.5), 5.0); vec3 colors = prism(p.y * 0.4 + p.x * 0.2);
  return mix(vec3(0.75, 0.66, 1.0), colors, 0.5) * (ramp(0.03, 0.0, arch) + ramp(0.022, 0.0, inner) * 0.7 + ramp(0.022, 0.0, ring_) + ramp(0.012, 0.0, f.x) * step(0.55, f.y) * 0.7) * (0.08 + run * 0.7) + mix(colors, vec3(0.9, 0.88, 1.0), 0.45) * sweep(p, vec2(0.6, -0.75), 5.5) * 0.36 + (glitter(p, 23.0) + sparks(p, 3.5)) * mix(vec3(1), colors, 0.3);
}
${CARTRIDGES}${SATIN}vec3 front() { vec2 q = at(-0.5); float mist = fbm(vec2(q.x * 1.6 - uTime * 0.09, q.y * 3.0)); return vec3(0.50, 0.46, 1.0) * ramp(0.5, 0.85, mist) * ramp(-0.5, 0.4, q.y) * 0.32 + vec3(0.72, 0.80, 1.0) * (motes(at(-0.4), 2.8, vec2(0.05, -0.28), 0.08) + motes(at(-0.85) + 4.0, 1.7, vec2(-0.05, -0.22), 0.06)); }
`,

  // The Stranger: an eclipse, and beyond it the horizon nobody comes back from
  "cafe-stranger": `${HERO}
const vec3 TRIM = vec3(0.98, 0.84, 0.66);
vec3 scene() {
  // galaxies bend around it: places close to the ring show what's behind it
  vec2 q = at(5.0) - MID - vec2(0, -0.08); float r = length(q), bend = 0.34 / max(r - 0.30, 0.12); vec2 s = turn(bend * 0.9) * q * (1.0 - 0.30 * bend); float a = atan(s.y, s.x), l = length(s), arm = pow(0.5 + 0.5 * sin(a * 2.0 + log(l + 0.05) * 5.0 - uTime * 0.12), 2.0), dust = fbm(s * 3.0 + 4.0);
  vec3 c = vec3(0.015, 0.012, 0.05) + mix(vec3(0.16, 0.12, 0.52), vec3(0.95, 0.52, 0.42), ramp(1.6, 0.4, l)) * arm * ramp(0.30, 0.75, dust) * 1.1 + vec3(0.30, 0.70, 0.95) * ramp(0.5, 0.85, fbm(s * 1.8 + 9.0)) * 0.35; c += vec3(1.0, 0.96, 0.9) * (motes(s * 1.2 + 3.0, 7.0, vec2(0), 0.11) + motes(s * 1.1 + 8.0, 13.0, vec2(0), 0.12) * 0.8);
  // the ring, thin and white, wider where it turns towards you
  float ring_ = abs(r - 0.80), flare = 0.6 + 0.4 * sin(atan(q.y, q.x) + uTime * 0.25); c += vec3(1.0, 0.86, 0.66) * (ramp(0.05, 0.0, ring_) * flare * 1.3 + exp(-ring_ * 7.0) * 0.55 * flare); vec2 k = q * vec2(1.0, 6.5) - vec2(0, 0.35); float disk = abs(length(k) - 1.25); c += mix(vec3(1.0, 0.55, 0.30), vec3(1.0, 0.95, 0.85), ramp(0.35, 0.0, disk)) * ramp(0.45, 0.0, disk) * (0.55 + 0.45 * noise(vec2(atan(k.y, k.x) * 5.0 + uTime * 1.2, length(k) * 9.0))) * 0.9; c *= ramp(0.735, 0.775, r + step(0.0, q.y) * step(abs(q.y - 0.05), 0.10) * 0.9);
  // space has cracks in it, flat pieces that slide against each other
  for (int i = 0; i < 4; i++) { float n = float(i); vec2 p = at(3.4 - n * 0.65) * 1.25 + n * 2.7, id = floor(p), h = hash2(id + n), f = turn(h.x * TAU + uTime * 0.08 * (h.y - 0.5)) * (fract(p) - 0.5); float d = max(abs(f.x) * 0.9 + f.y * 0.5, -f.y) - 0.13 - 0.10 * h.y, some = step(0.60, hash(id + 6.0 + n)); c += (mix(vec3(0.45, 0.60, 1.0), vec3(1.0, 0.75, 0.5), h.x) * ramp(0.012, 0.0, abs(d)) * 0.8 + motes(p * 3.0 + h * 9.0, 4.0, vec2(0), 0.16) * ramp(0.0, -0.02, d) * vec3(0.9, 0.9, 1.0)) * some; }
  return c;
}
vec3 foil(vec2 p) {
  // constellations that nobody has named: they turn slowly, and join up as the light passes
  vec2 q = turn(uTime * 0.015) * (p - MID) * 2.1, id = floor(q); float lines = 0.0, stars = 0.0; vec2 last = id + 0.2 + 0.6 * hash2(id); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = id + vec2(x, y), s = o + 0.2 + 0.6 * hash2(o); if (abs(x) + abs(y) == 1) { lines += ramp(0.014, 0.0, seg(q, last, s)) * step(0.4, hash(o * 2.0 + id * 2.0)); } vec2 k = abs(q - s); stars += min(0.003 / (k.x * k.y + 0.0015), 1.0) * ramp(0.24, 0.0, k.x + k.y); }
  float r = length(p - MID), run = pow(0.5 + 0.5 * sin(r * 4.0 - uTime * 0.7 + dot(uTilt, vec2(5.0, 4.0))), 5.0); vec3 colors = prism(r * 0.6 + atan(p.y - MID.y, p.x) * 0.16);
  return mix(vec3(1.0, 0.88, 0.72), colors, 0.55) * (min(lines, 1.0) * (0.08 + run * 0.8) + stars * (0.35 + run * 0.6)) + colors * ramp(0.03, 0.0, abs(r - 0.93)) * (0.12 + run) + mix(colors, vec3(1.0, 0.95, 0.85), 0.35) * sweep(p, vec2(0.7, 0.65), 5.0) * 0.42 + (glitter(p, 25.0) * 1.1 + sparks(p, 3.8) * 1.3) * mix(vec3(1), colors, 0.4);
}
${CARTRIDGES}vec3 polish(vec2 p, vec3 color) {
  // the dark of his coat is a sky: stars show in it, never on what's bright
  float light = dot(color, vec3(0.35, 0.45, 0.2)), band = pow(0.5 + 0.5 * sin(dot(p, vec2(4.0, 3.0)) + dot(uTilt, vec2(5.0, 4.0)) - uTime * 0.5), 5.0), dark = ramp(0.22, 0.06, light);
  return (motes(p * 1.4 + uTilt * 0.12, 14.0, vec2(0), 0.16) * vec3(0.95, 0.92, 1.0) * 0.9 + mix(vec3(0.30, 0.18, 0.62), vec3(0.90, 0.46, 0.40), fbm(p * 2.6 + uTilt * 0.2)) * ramp(0.42, 0.72, fbm(p * 3.4 + uTilt * 0.25 + uTime * 0.02)) * 0.45) * dark + mix(TRIM, rainbow(dot(p, vec2(0.6, 0.8)) + dot(uTilt, vec2(0.7, 0.5))), 0.5) * band * 0.14 * ramp(0.8, 0.2, light);
}
vec3 front() { vec2 q = turn(uTime * 0.05) * (at(-0.6) - MID); return vec3(1.0, 0.90, 0.76) * (motes(q, 3.2, vec2(0), 0.08) + motes(at(-0.95) + 4.0, 1.9, vec2(0.05, -0.08), 0.06)) + vec3(0.60, 0.75, 1.0) * motes(q * 1.3 + 7.0, 2.4, vec2(0.03, 0.02), 0.07); }
`,
});
