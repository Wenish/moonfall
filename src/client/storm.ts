/**
 * What Dr. Mofu does to the table: his moon between the other two, the light that goes, and a storm of clouds that turns around the arena with
 * lightning in it. The table lies in its eye, so nothing of it is ever covered. All of it follows one number from 0 to 1.
 */
import { Container3D, FlatMaterial, type BaseMaterial3D, type Geometry3D, type Material3D, Mesh3D, PlaneGeometry, PointLight, type DirectionalLight, type ShaderBit, type SpotLight, type View3D, Vector3 } from "@pixi/3d";
import { Color } from "pixi.js";
import { HEADER, darkStone, paint } from "./artDirection.js";
import { buildModel } from "./models.js";

/** Seconds until the storm is there, and until it's gone. */
const COMES = 1.7, GOES = 2.4;
/** Seconds the moon takes to rise out of the table, and to sink back. Dr. Mofu's entrance waits for the first. */
const RISES = 1.35, SINKS = 1.05;
/** Seconds between two flashes, at least and at most. One flickers twice at most, far below what could harm anyone. */
const QUIET = [3.2, 8.5];
/** How far the clouds reach, and how large the eye is. */
const WIDE = 26;

/**
 * Clouds on one square that's bent into a bowl: low around the table, high far away. Everything is drawn around its middle in turning bands.
 * `storm` is how much of it is there, the time, the height of its rim, and 1 for full motion; `bolt` is where a flash is (an angle), how far out, how bright, and its seed.
 */
const cloudBit: ShaderBit = {
  name: "doctorStorm",
  bindings: { material: { storm: "vec4<f32>", bolt: "vec4<f32>" } },
  interStage: { vPlace: "vec3<f32>" },
  gl: {
    header: `${HEADER}
/** Heaps of cloud: round tops with dark creases between them, large ones carrying small ones. */
float stormClouds(vec3 p) {
  float a = abs(brushNoise(p) * 2.0 - 1.0), b = abs(brushNoise(p * 2.07 + 7.0) * 2.0 - 1.0), c = abs(brushNoise(p * 4.3 + 19.0) * 2.0 - 1.0);
  return a * 0.52 + b * 0.34 * (0.35 + a) + c * 0.24 * (0.25 + b);
}
/** How far outside the eye a place on the floor is: an oval around the table. */
float stormOut(vec2 p) { return length(p / vec2(1.34, 1.0)); }
`,
    vertex: { beforeTransform: `{
      vec2 flat_ = position.xy * ${WIDE.toFixed(1)}; float out_ = stormOut(flat_);
      vPlace = vec3(flat_, out_);
      position.z += material.storm.z * smoothstep(2.3, 8.0, out_) - 0.5 * (1.0 - smoothstep(1.9, 2.9, out_));
    }` },
    fragment: { material: `{
      vec2 p = vPlace.xy; float r = stormOut(p), a = atan(p.y, p.x / 1.34), t = material.storm.y;
      // it winds into the eye in long arms and turns as a whole, so the heaps keep their shape
      float turn = t * 0.085 + 0.75 * log(r + 0.35); mat2 wind = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)); vec2 q = wind * (p / vec2(1.34, 1.0));
      vec3 at = vec3(q * 1.7 + (vec2(brushNoise(vec3(q * 1.1, 3.0)), brushNoise(vec3(q * 1.1, 47.0))) - 0.5) * 0.9, t * 0.05 + material.storm.z * 3.0);
      vec2 in_ = -wind * normalize(p / vec2(1.34, 1.0) + 1e-4);
      float arms = 0.5 + 0.5 * sin(atan(q.y, q.x) * 3.0), body = stormClouds(at) + 0.20 * arms, toward = stormClouds(at + vec3(in_ * 0.2, 0.05)) + 0.20 * arms;
      // it's thick away from the table, and frays toward the eye
      float eye = 1.98 - 0.62 * (body - 0.4), wall = smoothstep(eye, eye + 0.55, r), thick = wall * smoothstep(0.02, 0.22, body + 0.25 * smoothstep(2.0, 3.6, r));
      // nearly black, with the sides that look to the moon in the middle painted in a few cold tones
      float shade = clamp((body - toward) * 1.9 + pow(clamp(body * 1.25, 0.0, 1.0), 1.6) * 0.55 - 0.05, 0.0, 1.0); shade = mix(shade, floor(shade * 5.0 + 0.5) / 5.0, 0.45);
      vec3 color = mix(vec3(0.006, 0.004, 0.022), vec3(0.060, 0.040, 0.140), smoothstep(0.06, 0.5, shade)); color = mix(color, vec3(0.190, 0.120, 0.360), smoothstep(0.45, 1.0, shade));
      color += vec3(0.42, 0.12, 0.95) * exp(-max(r - eye, 0.0) * 1.9) * (0.06 + 0.75 * shade) * 0.75;
      color *= mix(1.0, 0.38, smoothstep(2.8, 7.0, r));
      // lightning: a cloud lights up from inside, and sometimes the bolt itself is seen in it
      float flash = material.bolt.z;
      if (flash > 0.003) {
        float away = abs(mod(a - material.bolt.x + 3.14159, 6.28318) - 3.14159) * r; float off = length(vec2(away, (r - material.bolt.y) * 0.85));
        color += vec3(0.60, 0.50, 1.0) * exp(-off * 0.95) * flash * (0.15 + 1.5 * shade) * 1.25;
        float seed = material.bolt.w, along = r * 2.3, bend = (brushNoise(vec3(along, seed, 1.0)) - 0.5) * 1.15 + (brushNoise(vec3(along * 3.1, seed, 5.0)) - 0.5) * 0.42;
        float side = (mod(a - material.bolt.x + 3.14159, 6.28318) - 3.14159) * r, line = abs(side - bend), fork = abs(side - bend * 0.3 - (r - material.bolt.y) * 0.62), long_ = smoothstep(1.7, 2.2, r) * (1.0 - smoothstep(material.bolt.y + 0.9, material.bolt.y + 2.0, r));
        float thin = exp(-line * 46.0) + 0.55 * exp(-line * 9.0) + step(material.bolt.y, r) * (0.7 * exp(-fork * 60.0) + 0.2 * exp(-fork * 12.0));
        color += vec3(0.86, 0.80, 1.0) * thin * long_ * flash * 1.1; thick = max(thick, thin * long_ * min(1.0, flash) * 0.9 * smoothstep(1.9, 2.3, r));
      }
      albedo = color; alpha *= clamp(thick * material.storm.x, 0.0, 1.0) * 0.97;
    }` },
  },
};

/** How wide the square is that the hole is drawn on. The hole itself is 0.62 of it. */
const HOLE = 1.72;
/**
 * A hole in the table, into which one looks from the camera's side: arms of violet light wind down into it, stars lie far below, and its edge burns.
 * `hole` is how far it's open, and the time, `burns` the color of its edge.
 */
const voidBit: ShaderBit = {
  name: "doctorVoid",
  bindings: { material: { hole: "vec4<f32>", burns: "vec4<f32>" } },
  interStage: { vPlace: "vec3<f32>" },
  gl: {
    header: HEADER,
    vertex: { beforeTransform: "vPlace = position.xyz;" },
    fragment: { material: `{
      vec2 p = vPlace.xy * ${(2 / HOLE).toFixed(4)}; float t = material.hole.y, wide = 0.62 * material.hole.x, a = atan(p.y, p.x);
      // its edge is torn, and licks outward
      float torn = brushNoise(vec3(cos(a) * 2.6, sin(a) * 2.6, t * 0.7)) - 0.5, edge = wide + torn * 0.075 * material.hole.x, r = length(p);
      vec3 color = vec3(0.004, 0.002, 0.014);
      // three depths: the deeper, the further it has moved toward whoever looks in, and the slower it turns
      for (int i = 0; i < 3; i++) {
        float deep = float(i), k = 1.0 - deep * 0.2; vec2 q = (p + vec2(0.0, 0.07 + deep * 0.10) * material.hole.x) / max(wide * k, 0.001); float d = length(q), b = atan(q.y, q.x);
        float wind = b * 2.0 + log(d + 0.06) * 3.4 + t * (1.5 - deep * 0.35) + deep * 1.7, streak = brushNoise(vec3(cos(wind * 0.5) * 2.2, sin(wind * 0.5) * 2.2, d * 3.5 - t * 0.5 + deep * 5.0));
        float arm = pow(0.5 + 0.5 * sin(wind), 2.2) * smoothstep(0.24, 0.62, streak) * smoothstep(0.10, 0.55, d) * (1.0 - smoothstep(0.92, 1.12, d));
        color += mix(vec3(0.62, 0.16, 1.0), vec3(0.14, 0.05, 0.62), deep * 0.5) * arm * (0.85 - deep * 0.22);
      }
      vec2 cell = floor((p + vec2(0.0, 0.3)) * 26.0), at = fract((p + vec2(0.0, 0.3)) * 26.0) - 0.5; float star = brushHash(vec3(cell, 7.0));
      color += vec3(0.80, 0.74, 1.0) * step(0.90, star) * (1.0 - smoothstep(0.05, 0.20, length(at + (vec2(brushHash(vec3(cell, 1.0)), brushHash(vec3(cell, 2.0))) - 0.5) * 0.5))) * (0.5 + 0.5 * sin(t * 2.0 + star * 90.0)) * 0.8;
      // the burning edge, and its light on the stones around it
      float off = r - edge, inside = 1.0 - smoothstep(-0.012, 0.012, off), fire = exp(-abs(off) * 42.0) + 0.38 * exp(-abs(off) * 11.0), lick = 0.7 + 0.6 * brushNoise(vec3(cos(a) * 5.0, sin(a) * 5.0, r * 7.0 - t * 1.4));
      color = mix(material.burns.rgb * 0.7, color, inside) + mix(material.burns.rgb, vec3(1.0, 0.92, 1.0), exp(-abs(off) * 90.0) * 0.8) * fire * lick;
      float spill = exp(-max(off, 0.0) * 9.5) * 0.62 * lick * (1.0 - smoothstep(0.80, 0.98, r));
      albedo = color; alpha *= max(inside, max(spill, min(1.0, fire * 1.1) * (1.0 - smoothstep(0.80, 0.98, r)))) * smoothstep(0.0, 0.08, material.hole.x);
    }` },
  },
};

interface Lamps { key?: SpotLight; front?: DirectionalLight; neon: (PointLight | DirectionalLight)[]; }
/** What the storm takes the light from: the lamps of `light()`, the arena's own glow, the sky and the planet in it. */
export interface Lit { lamps: Lamps; arena: Material3D; sky: FlatMaterial; planet: Container3D; }
type Burst = (at: Vector3, color: number, count: number, speed: number) => void;

const VIOLET = 0xa66bff;
const mixed = (from: number, to: number, k: number) => {
  const part = (at: number) => Math.round(((from >> at) & 255) + (((to >> at) & 255) - ((from >> at) & 255)) * k) << at;
  return part(16) | part(8) | part(0);
};
const soft = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

/** `thunder` is called with each flash, and where from: -1 left to 1 right. `calm` is for people who want less motion: nothing flashes, and it hardly turns. */
export function createStorm(view: View3D, world: Container3D, { lamps, arena, sky: painted, planet }: Lit, burst: Burst, quake: (force: number) => void, thunder: (pan: number) => void, calm: boolean) {
  const sky = view.environment as { skyColor: number; groundColor: number; intensity: number };
  const before = {
    sky: { ...sky }, key: lamps.key?.intensity ?? 0, keyColor: new Color(lamps.key?.color ?? 0).toNumber(), front: lamps.front?.intensity ?? 0, neon: lamps.neon.map(({ intensity }) => intensity), arena: arena.data.emissiveStrength ?? 1,
  };
  const root = new Container3D({ parent: world, visible: false });
  const bowl = new PlaneGeometry({ width: 1, height: 1, widthSegments: 64, heightSegments: 64 });
  // two bowls in each other: looking past the near one at the far one gives the clouds their depth
  const layers = [[-0.55, 1.5], [-0.12, 2.5]].map(([y, rim], i) => {
    const material = new FlatMaterial({ alphaMode: "blend", doubleSided: true, extraBits: [cloudBit] });
    const mesh = new Mesh3D({ geometry: bowl, material, castShadow: false, parent: root });
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    mesh.scale.set(WIDE, WIDE, 1);
    material.data.storm = [0, i * 40, rim, 1];
    material.data.bolt = [0, 3, 0, 0];
    return { material, rim };
  });

  // the hole it comes out of, which stays open under it
  const hole = new FlatMaterial({ alphaMode: "blend", doubleSided: true, extraBits: [voidBit] });
  const portal = new Mesh3D({ geometry: new PlaneGeometry({ width: HOLE, height: HOLE }), material: hole, castShadow: false, parent: world, visible: false });
  portal.rotation.x = -Math.PI / 2;
  portal.position.y = 0.034;

  const moon = new Container3D({ parent: world, visible: false }), stone = buildModel("prop-moon");
  // drawn once, tiny and out of sight, while the game loads: making these shaders would freeze the page as he arrives.
  // So would the one for creatures all in one color, as lightning strikes them or they're hit: the moon's shape is made like theirs
  const warm = new Container3D({ parent: view.root, position: { x: 0, y: -1, z: 0 }, scale: 0.0001 }), tiny = (geometry: Geometry3D, material: BaseMaterial3D) => new Mesh3D({ geometry, material, castShadow: false, parent: warm });
  tiny(bowl, layers[0].material);
  tiny(portal.geometry, hole);
  let dark: FlatMaterial | null = null, shown = 0;
  void stone.ready?.then(() => { for (const mesh of stone.children as Mesh3D[]) { mesh.material = dark = darkStone(mesh.material as Material3D); mesh.castShadow = false; tiny(mesh.geometry, dark); tiny(mesh.geometry, paint(0xffffff, 1.2)); } });
  stone.scale.set(0.56, 0.56, 0.56);
  moon.addChild(stone);

  let want = [0.6, 0.16, 1], burns = [...want];
  let up = false, level = 0, time = 0, risen = 0;
  let flash = 0, again = 0, next = 2.2, first = false, angle = 0, seed = 0, out = 3;
  /** Lets a cloud flash, `strong` as he arrives. */
  function strike(strong = false) {
    if (calm) { return; }
    // behind the table and at its sides, where clouds are seen
    angle = Math.PI * (strong ? 0.5 : 0.04 + 0.92 * Math.random());
    out = 2.7 + Math.random() * 1.5;
    seed = Math.random() * 90;
    flash = strong ? 1.5 : 0.75 + Math.random() * 0.45;
    again = 0.13 + Math.random() * 0.1;
    thunder(Math.cos(angle));
  }

  return {
    moon,
    /** 0 to 1: how dark it is. */
    level: () => level,
    /** Whether the moon is there. `atOnce` for who comes to a match in which it's been there for a while. */
    set(there: boolean, atOnce = false) {
      if (there !== up) {
        up = there;
        if (!atOnce) { quake(there ? 0.75 : 0.9); next = 1.3; first = there; }
      }
      if (!atOnce) { return; }
      level = risen = there ? 1 : 0;
      // the café has the same sky, and nothing is updated there
      if (!there) { flash = again = 0; root.visible = portal.visible = moon.visible = false; this.shine(0); }
    },
    /** While the game loads: once all of it was drawn for a few frames, it's ready. */
    warmUp() { if (dark && shown++ === 8) { warm.visible = false; } },
    strike,
    up: () => up,
    /** The hole burns in the color of who holds the moon, violet without anyone. */
    hold(color: number | null) { const c = new Color(color ?? 0x9a28ff); want = [c.red, c.green, c.blue]; },
    update(dt: number) {
      time += dt;
      const was = risen;
      level = up ? Math.min(1, level + dt / COMES) : Math.max(0, level - dt / GOES);
      risen = up ? Math.min(1, risen + dt / RISES) : Math.max(0, risen - dt / SINKS);
      if (risen !== was && !calm) {
        // the stones break as the hole opens, and sparks fly as the moon comes and goes
        for (const mark of up ? [0.06, 0.34, 0.5, 0.72] : [0.85, 0.6, 0.3]) {
          if ((was < mark) !== (risen < mark)) { burst(new Vector3(0, 0.06, 0), up ? VIOLET : mark > 0.5 ? 0x8e82b8 : VIOLET, up ? 12 : 20, up ? 1.5 : 1.9); quake(up ? 0.35 : 0.5); }
        }
      }
      // first the hole opens, then the moon comes up through it and stays there, half out of it. It goes the same way
      const open = soft(risen / 0.36), k = soft((risen - 0.26) / 0.74), tremble = k > 0 && k < 1 ? Math.sin(time * 61) * 0.012 : 0;
      portal.visible = risen > 0;
      hole.data.hole = [open * (1 + 0.16 * Math.sin(Math.min(1, risen / 0.5) * Math.PI)), time * (calm ? 0.25 : 1), 0, 0];
      burns = burns.map((c, i) => c + (want[i] - c) * Math.min(1, dt * 4));
      hole.data.burns = [...burns, 1];
      moon.visible = k > 0;
      moon.position.set(calm ? 0 : tremble, 0.2 - (1 - k) * 0.62 + Math.sin(k * Math.PI) * 0.1 + (calm ? 0 : Math.sin(time * 1.1) * 0.018 * k), 0);
      if (dark) { dark.data.heat = [calm ? 0 : time, 0, 0, 0]; }
      moon.rotation.y = (1 - k) * 1.4;

      root.visible = level > 0.001;
      if (!root.visible) { if (was !== risen || flash) { flash = 0; this.shine(0); } return; }
      if (up && (next -= dt) <= 0) { next = QUIET[0] + Math.random() * (QUIET[1] - QUIET[0]); strike(first); first = false; }
      if (again > 0 && (again -= dt) <= 0) { flash = Math.max(flash, 0.7); }
      flash = Math.max(0, flash - dt * (flash > 0.5 ? 5 : 1.9));
      const there = soft(level);
      layers.forEach(({ material, rim }, i) => {
        material.data.storm = [there * (i ? 0.72 : 1), i * 40 + time * (calm ? 0.2 : 1), rim, calm ? 0 : 1];
        material.data.bolt = [angle, out + i * 0.3, flash * there, seed + i];
      });
      this.shine(there);
    },
    /** Takes the light from the table, `k` of it, and gives it back for the moment of a flash. */
    shine(k: number) {
      const lit = flash * 0.5;
      sky.skyColor = mixed(before.sky.skyColor, 0x7a62d8, k);
      sky.groundColor = mixed(before.sky.groundColor, 0x35206a, k);
      sky.intensity = before.sky.intensity * (1 - 0.48 * k) + lit * 0.5;
      if (lamps.key) { lamps.key.intensity = before.key * (1 - 0.42 * k); lamps.key.color = mixed(before.keyColor, 0xb49cff, k); }
      if (lamps.front) { lamps.front.intensity = before.front * (1 - 0.4 * k) + lit * 0.8; }
      lamps.neon.forEach((lamp, i) => { lamp.intensity = before.neon[i] * (1 + 0.15 * k); });
      arena.data.emissiveStrength = before.arena * (1 - 0.58 * k) + lit * 0.35;
      painted.data.baseColor = new Float32Array([1 - 0.86 * k, 1 - 0.90 * k, 1 - 0.74 * k, 1]);
      planet.visible = k < 0.9;
    },
  };
}
export type Storm = ReturnType<typeof createStorm>;
