/** Reads `assets/avatars/<id>.bin`, which `scripts/avatars` writes. Nothing here draws, so tests and the checks read it too. */

/** One mesh. For each point: two bones and how much the first has, how open it is to the light, and its places in the lists of `avatarRig.ts`. */
export interface AvatarMesh {
  points: number;
  positions: Float32Array; normals: Float32Array; joints: Uint8Array; share: Uint8Array; light: Uint8Array;
  paint: Uint8Array; finish: Uint8Array;
  /** The part of the body, or 255 for what's worn. */
  region: Uint8Array;
  indices: Uint16Array;
}
export interface AvatarFile {
  /** Parts of the body nobody sees under it. */
  hides: number[];
  /** For headwear: closed ones need the hair's "hat" shape, others sit on top of it. */
  fit?: "closed" | "top" | "all";
  /** For hair and hats: how high they stand over the bare head, and how far out over the ears. `lobe` is the same where earrings hang, `hat…` what's left of hair there under a hat. */
  lift?: number; ear?: number; hatEar?: number; lobe?: number; hatLobe?: number;
  /** For hair: how far out a clip lies on it, and how many degrees further up than it's modeled. */
  clip?: number; clipUp?: number;
  /** Headphones, whose band goes over the head. Without it things hang from the lobes. */
  band?: boolean;
  /** Things on the neck that stay flat in front, like a bow tie. */
  flat?: boolean;
  /** For tops: how far they stand off the bare body at the neck, in front, behind, on the shoulders and at the wrist. */
  collar?: number; front?: number; back?: number; shoulder?: number; cuff?: number;
  /** For hoods and backpacks: how far they push long hair back. */
  push?: number;
  /** `full`, and for hair also `hat`, which is what's left of it under one. */
  meshes: Record<string, AvatarMesh>;
}
/** In steps to the unit. The same as STEPS in scripts/avatars/kit/mesh.py. */
const STEPS = 8000;

function channels(data: ArrayBuffer, at: number, points: number, scale: number, type: typeof Int16Array | typeof Int8Array): Float32Array {
  const out = new Float32Array(points * 3), size = type.BYTES_PER_ELEMENT * points;
  for (let axis = 0; axis < 3; axis++) {
    const from = new type(data.slice(at + axis * size, at + (axis + 1) * size));
    let sum = 0;
    // positions are steps from the point before
    for (let i = 0; i < points; i++) { sum = type === Int16Array ? sum + from[i] : from[i]; out[i * 3 + axis] = sum / scale; }
  }
  return out;
}

/** `data` is the file after unzipping. */
export function readAvatar(data: ArrayBuffer): AvatarFile {
  const size = new DataView(data).getUint32(0, true), start = 4 + size;
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size))), meshes: AvatarFile["meshes"] = {};
  for (const [key, { at, points, corners }] of Object.entries(head.meshes as Record<string, { at: number; points: number; corners: number }>)) {
    let from = start + at;
    const next = (bytes: number) => { const here = from; from += bytes; return here; }, bytes = (count: number) => new Uint8Array(data, next(count), count).slice();
    const positions = channels(data, next(points * 6), points, STEPS, Int16Array), normals = channels(data, next(points * 3), points, 127, Int8Array);
    const one = bytes(points), two = bytes(points), joints = new Uint8Array(points * 2);
    for (let i = 0; i < points; i++) { joints[i * 2] = one[i]; joints[i * 2 + 1] = two[i]; }
    const [share, light, paint, finish, region] = Array.from({ length: 5 }, () => bytes(points));
    from = start + at + Math.ceil((from - start - at) / 4) * 4;
    const steps = new Int16Array(data.slice(from, from + corners * 2)), indices = new Uint16Array(corners);
    for (let i = 0, sum = 0; i < corners; i++) { sum += steps[i]; indices[i] = sum; }
    meshes[key] = { points, positions, normals, joints, share, light, paint, finish, region, indices };
  }
  return { ...head, meshes };
}
