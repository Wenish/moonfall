/**
 * Small moving lights on a few accessories. They're drawn in code around a point of the accessory's model, and follow its bone.
 * `avatars.ts` puts them on a guest and calls `animate()`.
 */
import { Container3D, type Mesh3D } from "@pixi/3d";
import type { WITH_EFFECT } from "../shared/wardrobe.js";
import type { Bones } from "./avatarMotion.js";
import { BONES } from "./avatarRig.js";
import { build, type Part } from "./models.js";
import { mixColor } from "./style.js";

type Point = readonly [number, number, number];
interface Effect {
  /** The bone it moves with. */
  bone: string;
  /** Where it starts, in the 1-tall space of `scripts/avatars/items/`. */
  at: readonly Point[];
  make(color: number, other: number, at: readonly Point[]): { node: Container3D; move(time: number, moving: number): void };
}

/** The café's size of that space: SCALE in scripts/avatars/kit/rig.py. */
export const EFFECT_SCALE = 0.93;

const spark = (color: number, size: number, glow = 1.6): Part => ["gem", color, [0, 0, 0], [size, size, size], undefined, glow];
const dot = (color: number, size: number, glow = 1.4): Part => ["ball", color, [0, 0, 0], [size, size, size], undefined, glow];
const meshes = (parts: Part[]) => { const node = build(parts); return { node, each: node.children as Mesh3D[] }; };
const size = (mesh: Mesh3D, s: number) => mesh.scale.set(s, s, s);
const wave = (t: number) => t - Math.floor(t);

const ALL: Readonly<Record<typeof WITH_EFFECT[number], Effect>> = {
  "clip-comet": {
    bone: "head", at: [[0.165, 0.956, 0.137]],
    make(color, other) {
      const { node, each } = meshes(Array.from({ length: 6 }, (_, i) => spark(i % 2 ? other : color, 0.02)));
      return { node, move(time) {
        each.forEach((mesh, i) => {
          const t = wave(time * 0.7 + i / each.length), a = i * 2.4;
          mesh.position.set(Math.cos(a) * 0.035 * t + 0.05 * t, 0.09 * t, -0.07 * t + Math.sin(a) * 0.025 * t);
          size(mesh, 0.036 * Math.sin(t * Math.PI));
          mesh.rotation.set(time * 2 + i, time * 3, 0);
        });
      } };
    },
  },
  "neck-star": {
    bone: "chest", at: [[0, 0.432, 0.098]],
    make(color, other) {
      const light = mixColor(color, 0xffffff, 0.5);
      const { node, each: [core, ring, one, two] } = meshes([dot(light, 0.02, 2), ["hoop", color, [0, 0, 0], [0.1, 0.1, 0.1], [Math.PI / 2, 0, 0], 1.2], spark(other, 0.026), spark(light, 0.02)]);
      return { node, move(time) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 3);
        core.position.set(0, 0, 0.016);
        size(core, 0.012 + pulse * 0.012);
        ring.position.set(0, 0, 0.012);
        size(ring, 0.1 + pulse * 0.025);
        [one, two].forEach((mesh, i) => {
          const a = time * 2.4 + i * Math.PI;
          mesh.position.set(Math.cos(a) * 0.065, Math.sin(a) * 0.065, 0.024 + Math.sin(a * 2) * 0.008);
          mesh.rotation.set(a, a * 1.3, 0);
        });
      } };
    },
  },
  "back-planet": {
    bone: "back", at: [[0, 0.430, -0.094]],
    make(color, other, [[ax, ay, az]]) {
      const node = new Container3D(), planet = new Container3D({ parent: node });
      const body = meshes([["ball", color, [0, 0, 0], [0.09, 0.09, 0.09], undefined, 0.55], ["ring", other, [0, 0, 0], [0.17, 0.06, 0.17], [0.35, 0, 0.3], 0.9]]);
      planet.addChild(body.node);
      const trail = meshes(Array.from({ length: 4 }, (_, i) => spark(i % 2 ? other : color, 0.02)));
      node.addChild(trail.node);
      // around the guest's middle, below the head
      const place = (target: Container3D, a: number) => target.position.set(Math.cos(a) * 0.38 - ax, 0.40 + Math.sin(a * 2) * 0.04 - ay, Math.sin(a) * 0.32 - az);
      return { node, move(time) {
        const a = time * 1.1;
        place(planet, a);
        planet.rotation.y = time * 1.5;
        trail.each.forEach((mesh, i) => { place(mesh, a - 0.35 - i * 0.22); size(mesh, 0.026 - i * 0.005); mesh.rotation.set(time * 3 + i, time * 2, 0); });
      } };
    },
  },
  "back-jetpack": {
    bone: "back", at: [[0.068, 0.300, -0.118], [-0.068, 0.300, -0.118]],
    make(color, _other, at) {
      const hot = mixColor(color, 0xffffff, 0.6), [x0, y0, z0] = at[0];
      const { node, each } = meshes(at.flatMap(() => [["cone", color, [0, 0, 0], [0.04, 0.08, 0.04], [Math.PI, 0, 0], 1.5] as Part, ["cone", hot, [0, 0, 0], [0.022, 0.05, 0.022], [Math.PI, 0, 0], 2.2] as Part, spark(color, 0.015), spark(hot, 0.012)]));
      return { node, move(time, moving) {
        at.forEach(([x, y, z], n) => {
          const [outer, inner, ...sparks] = each.slice(n * 4, n * 4 + 4), flicker = 0.85 + 0.15 * Math.sin(time * 23 + n * 2) + 0.08 * Math.sin(time * 37 + n);
          const long = (0.075 + moving * 0.09) * flicker, wide = 0.042 + moving * 0.014, ox = x - x0, oy = y - y0, oz = z - z0;
          outer.position.set(ox, oy - long / 2, oz); outer.scale.set(wide, long, wide);
          inner.position.set(ox, oy - long * 0.3, oz - 0.004); inner.scale.set(wide * 0.6, long * 0.6, wide * 1.05);
          sparks.forEach((mesh, i) => {
            const t = wave(time * (1.6 + moving) + i * 0.5 + n * 0.3);
            mesh.position.set(ox + Math.sin(i * 3 + n) * 0.02 * t, oy - long * 0.6 - t * (0.06 + moving * 0.08), oz - t * 0.03 * moving);
            size(mesh, 0.022 * (1 - t) * (0.6 + moving * 0.4));
          });
        });
      } };
    },
  },
};

export const EFFECTS: Readonly<Record<string, Effect | undefined>> = ALL;

/** Where a bone is in the avatar's own space, and how it's turned. */
function boneAt({ localPosition: p, localRotation: q, localScale: s }: Bones, bone: number) {
  const chain: number[] = [];
  for (let i = bone; i >= 0; i = BONES[i][1]) { chain.unshift(i); }
  let x = 0, y = 0, z = 0, qx = 0, qy = 0, qz = 0, qw = 1, sx = 1, sy = 1, sz = 1;
  for (const i of chain) {
    const [dx, dy, dz] = turn(qx, qy, qz, qw, p[i * 3] * sx, p[i * 3 + 1] * sy, p[i * 3 + 2] * sz);
    x += dx; y += dy; z += dz;
    const ax = q[i * 4], ay = q[i * 4 + 1], az = q[i * 4 + 2], aw = q[i * 4 + 3];
    [qx, qy, qz, qw] = [qw * ax + qx * aw + qy * az - qz * ay, qw * ay - qx * az + qy * aw + qz * ax, qw * az + qx * ay - qy * ax + qz * aw, qw * aw - qx * ax - qy * ay - qz * az];
    sx *= s[i * 3]; sy *= s[i * 3 + 1]; sz *= s[i * 3 + 2];
  }
  return { x, y, z, qx, qy, qz, qw };
}
function turn(qx: number, qy: number, qz: number, qw: number, x: number, y: number, z: number): Point {
  const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  return [x + qw * tx + qy * tz - qz * ty, y + qw * ty + qz * tx - qx * tz, z + qw * tz + qx * ty - qy * tx];
}

export type AvatarEffect = ReturnType<typeof createEffect>;
/** One effect on a guest. `at` are its points as they're worn, in the café's size. */
export function createEffect(id: string, color: number, other: number, at: readonly Point[]) {
  const effect = EFFECTS[id], bone = BONES.findIndex(([name]) => name === effect.bone), { node, move } = effect.make(color, other, at);
  const holder = new Container3D();
  holder.addChild(node);
  return {
    node: holder,
    /** `rest` is where the bone is when nothing is turned. */
    animate(bones: Bones, rest: Point, time: number, moving: number) {
      const b = boneAt(bones, bone), [dx, dy, dz] = turn(b.qx, b.qy, b.qz, b.qw, at[0][0] - rest[0], at[0][1] - rest[1], at[0][2] - rest[2]);
      holder.position.set(b.x + dx, b.y + dy, b.z + dz);
      holder.quaternion.set(b.qx, b.qy, b.qz, b.qw);
      move(time, moving);
    },
    bone,
    destroy() { holder.destroy({ children: true }); },
  };
}
