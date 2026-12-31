import type { ShaderBit } from "@pixi/3d";

/**
 * Pictures of light on a flat square, all painted by one shader: `plate.x` says which, `plate.y` how far it's open (0 to 1), `plate.z` the
 * time and `plate.w` its seed or how hot it is. One material for all of them, so a new one costs no new program. Colors are mixed as picked
 * and only then decoded, like in `spellStage.ts`.
 */
export const PLATES = ["sun", "eclipse", "rift", "wheel", "star", "vortex", "shatter", "galaxy", "beam", "sight", "horizon", "world", "tide", "iris"] as const;
export type PlateId = (typeof PLATES)[number];

export const plateBit: ShaderBit = {
  name: "entrancePlate",
  bindings: { material: { plate: "vec4<f32>", tone: "vec4<f32>", deep: "vec4<f32>" } },
  interStage: { vSpot: "vec3<f32>" },
  gl: {
    vertex: { beforeTransform: "vSpot = position.xyz;" },
    header: /* glsl */ `
float eHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float eNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(eHash(i), eHash(i + vec2(1, 0)), f.x), mix(eHash(i + vec2(0, 1)), eHash(i + vec2(1, 1)), f.x), f.y); }
float eCloud(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * eNoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return v; }
vec2 eTurn(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
float eLine(float d, float w) { return exp(-pow(abs(d) / w, 1.6)); }
/** Stars of two sizes. */
float eStars(vec2 p) { float v = 0.0; for (int i = 0; i < 2; i++) { vec2 g = p * (i == 0 ? 9.0 : 17.0), c = floor(g), o = vec2(eHash(c), eHash(c + 7.3)) * 0.7 + 0.15; float h = eHash(c + 3.7); v += step(0.62, h) * smoothstep(0.17 * h, 0.0, length(fract(g) - o)); } return v; }
/** What's behind the world: clouds in two colors, and stars. */
vec3 eSky(vec2 p, vec3 tone, vec3 deep) { float a = eCloud(p * 2.3), b = eCloud(p * 4.1 + a * 2.0); vec3 c = mix(deep * 0.35, deep, smoothstep(0.3, 0.6, a)); c = mix(c, tone, smoothstep(0.48, 0.78, b)); return mix(c, vec3(1.0), clamp(eStars(p), 0.0, 1.0)); }
/** A star with five points: below 0 inside of it. */
float eStar(vec2 p, float r) { float a = atan(p.x, p.y), n = 6.2831853 / 5.0; a = abs(mod(a + n * 0.5, n) - n * 0.5); vec2 q = length(p) * vec2(sin(a), cos(a)), tip = vec2(0.0, r), dent = 0.47 * r * vec2(sin(n * 0.5), cos(n * 0.5)), e = tip - dent; vec2 m = vec2(-e.y, e.x) / length(e); return -dot(q - dent, m); }
`,
    fragment: { material: /* glsl */ `{
      vec2 p = vSpot.xy * 2.0; int kind = int(material.plate.x + 0.5); float o = material.plate.y, t = material.plate.z, hot = material.plate.w, r = length(p), a = atan(p.y, p.x);
      vec3 tone = material.tone.rgb, deep = material.deep.rgb, c = tone; float m = 0.0;
      if (kind == 0) { // a small sun: boiling, white in the middle, with flares at its edge
        float R = 0.5 * o, boil = eCloud(p * 5.0 / max(o, 0.05) + vec2(t * 1.3, -t)), flare = eCloud(vec2(a * 2.2, r * 3.0 - t * 2.2)); float edge = R * (1.0 + 0.10 * (flare - 0.5));
        float body = smoothstep(edge, edge - 0.035, r), heat = clamp(1.25 - r / max(R, 0.01) * 0.85 + (boil - 0.5) * 1.3, 0.0, 1.0);
        c = mix(deep, tone, smoothstep(0.15, 0.55, heat)); c = mix(c, vec3(1.0, 0.96, 0.82), smoothstep(0.55, 0.95, heat));
        float corona = pow(clamp(1.0 - (r - R) / max(0.5 * o, 0.01), 0.0, 1.0), 2.2) * (0.45 + 0.8 * flare); c = mix(mix(deep, tone, corona), c, body); m = max(body, corona * 0.85);
      } else if (kind == 1) { // an eclipse: a black disc, a thin ring with one bead of light, and streamers
        float R = 0.46 * o, d = r - R, stream = eCloud(vec2(a * 3.0, t * 0.25)) * 0.75 + eNoise(vec2(a * 14.0, t * 0.5)) * 0.35;
        float corona = exp(-max(d, 0.0) * (9.0 - 5.0 * stream) / max(o, 0.05)) * (0.35 + 0.75 * stream), ring = eLine(d, 0.014), bead = exp(-length(p - R * vec2(0.64, 0.77)) * (16.0 - 8.0 * hot)) * (0.9 + hot);
        c = mix(deep, tone, clamp(corona * 1.3, 0.0, 1.0)); c = mix(c, vec3(1.0, 0.97, 0.9), clamp(ring + bead, 0.0, 1.0)); float dark = smoothstep(0.006, -0.01, d); c = mix(c, vec3(0.012, 0.006, 0.03), dark * (1.0 - clamp(bead, 0.0, 1.0)));
        m = max(dark, clamp(corona + ring + bead, 0.0, 1.0)) * smoothstep(1.0, 0.8, r);
      } else if (kind == 2) { // a tear in the world, taller than wide, with a sky behind it
        float jag = (eNoise(vec2(p.y * 7.0, hot)) - 0.5) * 0.24 + (eNoise(vec2(p.y * 19.0, hot + 4.0)) - 0.5) * 0.10, wide = 0.44 * o * pow(clamp(1.0 - pow(abs(p.y) / max(0.96 * min(1.0, o * 2.2), 0.01), 1.7), 0.0, 1.0), 0.8), x = p.x - jag * (0.35 + 0.65 * o), d = abs(x) - wide;
        float inside = smoothstep(0.012, -0.012, d) * step(0.004, wide), rim = eLine(d, 0.022) * step(0.004, wide), glow = exp(-max(abs(p.x) - wide, 0.0) * 8.0) * smoothstep(0.0, 0.16, wide) * smoothstep(1.0, 0.7, abs(p.x));
        c = eSky(p * 0.9 + vec2(t * 0.12, 0.0) + hot, tone, deep) * (0.75 + 0.6 * smoothstep(wide, 0.0, abs(x))); c = mix(mix(tone, vec3(1.0), 0.15), c, inside); c = mix(c, vec3(1.0), rim * 0.9); m = max(inside, max(rim, glow * 0.6));
      } else if (kind == 3) { // a roulette wheel of light: 24 fields, two rims, numbers as ticks, and the ball
        float turn = t * 1.4 + hot, w = a + turn, n = 24.0, f = w / 6.2831853 * n, cell = floor(f), edge = abs(fract(f) - 0.5) * 2.0; bool even = mod(cell, 2.0) < 0.5, zero = mod(cell, n) < 0.5;
        float field = smoothstep(0.50, 0.51, r) * smoothstep(0.84, 0.83, r), sweep = smoothstep(0.0, 0.12, o * 1.12 - (mod(a + 3.1415927, 6.2831853) / 6.2831853));
        vec3 one = zero ? vec3(0.25, 0.95, 0.6) : even ? tone : deep * 0.22; c = one * (0.55 + 0.6 * smoothstep(0.5, 0.84, r)); m = field * (even || zero ? 0.72 : 0.62);
        float lines = field * smoothstep(0.90, 0.97, edge) + eLine(r - 0.84, 0.010) + eLine(r - 0.50, 0.008) + eLine(r - 0.93, 0.013) + eLine(r - 0.30, 0.007); float ticks = smoothstep(0.86, 0.87, r) * smoothstep(0.91, 0.90, r) * step(0.55, fract(w / 6.2831853 * 72.0)); float hub = max(smoothstep(0.012, 0.0, abs(eStar(eTurn(p, -turn), 0.27))), 0.0), spokes = smoothstep(0.31, 0.32, r) * smoothstep(0.49, 0.48, r) * smoothstep(0.93, 0.98, abs(cos(w * 4.0)));
        float gold = clamp(lines + ticks + hub + spokes, 0.0, 1.0); c = mix(c, vec3(1.0, 0.82, 0.42), gold); m = max(m, gold * 0.95);
        float ballAt = -t * 3.2 - hot; float ball = smoothstep(0.045, 0.030, length(p - 0.885 * vec2(cos(ballAt), sin(ballAt)))), trail = smoothstep(0.03, 0.0, abs(r - 0.885)) * smoothstep(1.4, 0.0, mod(a - ballAt, 6.2831853)); c = mix(c, vec3(1.0), max(ball, trail * 0.8)); m = max(m, max(ball, trail * 0.7)); m *= sweep * (0.9 + 0.1 * sin(p.y * 90.0));
      } else if (kind == 4) { // a sheriff's star in the sky: outline, veins and a turning ring
        float d = eStar(p, 0.72), draw = smoothstep(0.0, 0.2, o * 1.2 - mod(a + 4.712389, 6.2831853) / 6.2831853); vec2 q = p; float tips = 0.0; for (int i = 0; i < 5; i++) { float b = 1.5707963 + float(i) * 1.2566371; tips += smoothstep(0.075, 0.055, length(q - 0.72 * vec2(cos(b), sin(b)))); }
        float outline = eLine(d, 0.014), inner = eLine(eStar(p, 0.56), 0.007), fill = smoothstep(0.0, -0.02, d), ring = eLine(r - 0.86, 0.008) + eLine(r - 0.93, 0.005) * step(0.5, fract((a + t * 0.5) * 5.0)) + eLine(r - 0.20, 0.010), scan = 0.55 + 0.45 * sin(p.y * 70.0 + t * 9.0);
        c = mix(tone, vec3(1.0), clamp(outline + tips * 0.6, 0.0, 1.0) * 0.65); m = clamp(outline + inner * 0.7 + tips + ring * 0.7 + fill * (0.20 + 0.5 * hot) * scan, 0.0, 1.0) * draw;
      } else if (kind == 5) { // a vortex: arms that wind into a dark middle
        float s = r / max(o, 0.01), arm = sin(a * 3.0 + log(max(s, 0.02)) * 5.5 + t * 6.0), wisps = eCloud(eTurn(p, t * 2.0 + 3.0 / (s + 0.3)) * 5.0), edge = smoothstep(1.0, 0.55, s), hole = smoothstep(0.16, 0.30, s);
        float light = smoothstep(0.1, 0.9, arm * 0.5 + 0.35 + (wisps - 0.5) * 1.1); c = mix(deep, tone, light); c = mix(c, vec3(1.0), smoothstep(0.85, 1.0, light) * 0.6 + eLine(s - 0.24, 0.05) * 0.8); c *= hole; m = edge * max(light * 0.95, 1.0 - hole) + edge * 0.25;
      } else if (kind == 6) { // space cracks: cells between fine lines of light, each with another piece of the sky, that come apart
        vec2 q = p * 3.1; vec2 cell = floor(q); float near1 = 9.0, near2 = 9.0; vec2 id = vec2(0.0); for (int y = -1; y <= 1; y++) { for (int x = -1; x <= 1; x++) { vec2 g = cell + vec2(float(x), float(y)); vec2 at = g + 0.15 + 0.7 * vec2(eHash(g + hot), eHash(g + 5.1 + hot)); float d = length(q - at); if (d < near1) { near2 = near1; near1 = d; id = g; } else if (d < near2) { near2 = d; } } }
        float crack = near2 - near1, h = eHash(id + 1.7), reach = smoothstep(o * 1.15, o * 1.15 - 0.28, r + (h - 0.5) * 0.22), away = smoothstep(0.55, 1.0, o); float gone = step(away * 1.25, h + 0.25 * (1.0 - r)), line = eLine(crack, 0.05 + 0.05 * away);
        vec3 sky = eSky(p * 0.8 + (h - 0.5) * 2.4, tone, deep); c = mix(sky, vec3(1.0), line * 0.95); m = reach * max(gone * 0.80 * (0.6 + 0.4 * h), line * (1.0 - away * 0.7));
      } else if (kind == 7) { // a small galaxy, seen from the side
        vec2 q = eTurn(p, t * 0.9); float s = length(q), b = atan(q.y, q.x), arm = sin(b * 2.0 + log(max(s, 0.03)) * 4.6), dust = eCloud(q * 6.0 + 3.0), body = exp(-s * 3.6 / max(o, 0.05)); float light = clamp((0.5 + 0.5 * arm) * body * 2.6 + (dust - 0.45) * body * 2.0, 0.0, 1.0), core = exp(-s * s * 60.0 / max(o * o, 0.01)), stars = eStars(q * 1.4) * smoothstep(1.0 * o, 0.2, s);
        c = mix(deep, tone, light); c = mix(c, vec3(1.0, 0.95, 0.85), clamp(core + stars, 0.0, 1.0)); m = clamp(light + core + stars, 0.0, 1.0) * smoothstep(1.0, 0.75, r);
      } else if (kind == 8) { // a beam from above, standing: hot in the middle, with rings of light running down
        float x = abs(p.x), core = exp(-pow(x / max(0.16 * o, 0.004), 2.0)), glow = exp(-x / max(0.26 * o, 0.004)), run = 0.75 + 0.25 * sin(p.y * 16.0 + t * 46.0) , grain = 0.8 + 0.4 * eNoise(vec2(p.x * 13.0, p.y * 3.0 + t * 14.0));
        c = mix(tone, vec3(1.0), clamp(core * 1.1, 0.0, 1.0)); m = clamp(core + glow * 0.75 * run * grain, 0.0, 1.0) * smoothstep(1.0, 0.86, p.y) * smoothstep(-1.0, -0.97, p.y);
      } else if (kind == 9) { // a sight: it closes on someone
        float R = 0.55 + 0.4 * (1.0 - o), w = a + t * 1.6, ring = eLine(r - R, 0.02) * step(0.22, abs(fract(w / 1.5707963) - 0.5) + 0.02 + 0.24 * (1.0 - o)), inner = eLine(r - R * 0.55, 0.014), cross = max(eLine(p.x, 0.014) * step(R * 0.75, abs(p.y)) * step(abs(p.y), R * 1.25), eLine(p.y, 0.014) * step(R * 0.75, abs(p.x)) * step(abs(p.x), R * 1.25)), dotted = smoothstep(0.07, 0.05, r);
        c = mix(tone, vec3(1.0), 0.35 + 0.5 * dotted); m = clamp(ring + inner * 0.8 + cross + dotted, 0.0, 1.0) * smoothstep(0.0, 0.3, o);
      } else if (kind == 11) {
        // A far shore arriving from below. Refraction pulls the star field in before the core opens.
        vec2 q = p - vec2(0.0, -1.33 + 1.2 * o);
        float d = length(q), R = mix(0.96, 0.49, hot), h = d - R;
        vec2 sky = p + q * (0.32 * hot / (0.08 + d*d));
        float stars = eStars(sky * 1.9), halo = exp(-abs(h)*18.0);
        vec3 dark = vec3(0.018,0.012,0.07);
        c = dark + deep * eCloud(sky * 3.0 + t * 0.08) * 0.55 + vec3(stars) + tone * halo;
        vec2 globe = q / R;
        float z = sqrt(max(0.0, 1.0-dot(globe,globe)));
        float land = eCloud(globe * 3.3 + vec2(0.15*t,z));
        float night = smoothstep(-0.55,0.94,globe.y - 0.32*globe.x);
        vec3 crust = mix(deep*0.22,tone*0.58,smoothstep(0.41,0.53,land))*night;
        crust += vec3(1.0,0.72,0.23)*eStars(globe*3.0)*step(0.49,land);
        float fault = abs(land-0.48);
        crust += tone * eLine(fault,0.012)*(hot+0.12) + tone*halo;
        c = mix(c, crust, 1.0-smoothstep(-0.005,0.0,h)) + vec3(0.85,0.96,1.0)*eLine(h,0.005);
        m = (1.0-smoothstep(0.68,1.0,r)) * min(1.0,0.72+stars+halo+step(h,0.0));
      } else if (kind == 12) {
        // A ball of seawater. Ripples travel away from the pole, catching light at the rim.
        float d = r / max(0.01, o);
        float z = sqrt(max(0.0,1.0-d*d));
        float v = eCloud(p*4.0 + vec2(z+t*0.4,1.5*z-t));
        float lace = eLine(v-0.5,0.026);
        c = mix(deep,tone,0.25+0.7*v) + vec3(0.45,0.9,1.0) * (0.62*lace+eLine(d-0.94,0.035));
        m = (1.0-smoothstep(0.93,0.99,d))*(0.53+0.35*d+0.15*lace);
      } else if (kind == 13) {
        float d = length(p * vec2(1.0,1.0/max(0.006,o))), pupil = length(p*vec2(4.2,1.6));
        c = mix(deep,tone,0.42+0.28*cos(a*37.0+2.1*r)+0.22*sin(a*21.0-r));
        c = mix(vec3(0.02,0.01,0.08),c,smoothstep(0.45,0.52,pupil));
        c += vec3(0.95,1.0,0.81)*(eLine(d-0.84,0.045)+eLine(pupil-0.51,0.085)+eLine(length(p-vec2(-0.13,0.13)),0.08));
        m = 1.0-smoothstep(0.84,0.97,d);
      } else { // the sun of an old game: stripes cut its lower half
        float R = 0.78 * o, disc = smoothstep(R, R - 0.012, r), low = clamp(-p.y / max(R, 0.01), 0.0, 1.0), bars = step(low * 0.62, fract(p.y * 7.0 / max(o, 0.05) - t * 0.35) + step(0.0, p.y)), rim = exp(-max(r - R, 0.0) * 9.0) * 0.55;
        c = mix(deep, tone, smoothstep(-0.8, 0.7, p.y / max(o, 0.05))); c = mix(c, vec3(1.0, 0.92, 0.7), smoothstep(0.35, 0.8, p.y / max(o, 0.05)) * 0.7); m = max(disc * bars * 0.95, rim * (1.0 - disc)) * smoothstep(1.0, 0.9, r);
      }
      albedo = decodeColor(clamp(c, 0.0, 1.0)) * 1.25; alpha *= clamp(m, 0.0, 1.0);
    }` },
  },
};
