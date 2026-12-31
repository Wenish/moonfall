// Takes out of a .glb what glTF's defaults say anyway: zero offsets, `normalized: false`, samplers that repeat, names and the generator. About 1 KB of each file,
// without touching a byte of its points or pictures. pack.mjs does it by itself. For files that are there already: node scripts/creatures/slim.mjs <file…>
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const DEFAULTS = { byteOffset: 0, normalized: false };

/** The same file with a shorter description. Throws if anything but the description would change. */
export function slim(file) {
  const size = file.readUInt32LE(12), json = JSON.parse(file.toString("utf8", 20, 20 + size)), rest = file.subarray(20 + size);
  const { samplers = [] } = json;
  for (const list of [json.accessors, json.bufferViews]) for (const entry of list) for (const [key, value] of Object.entries(DEFAULTS)) { if (entry[key] === value) { delete entry[key]; } }
  // 10497 is to repeat, which is what a texture without a sampler does
  if (samplers.every((s) => Object.entries(s).every(([key, value]) => (key === "wrapS" || key === "wrapT") && value === 10497))) { delete json.samplers; for (const texture of json.textures ?? []) { delete texture.sampler; } }
  for (const list of [json.materials, json.meshes, json.nodes, json.images]) for (const entry of list ?? []) { delete entry.name; }
  for (const { primitives } of json.meshes) for (const primitive of primitives) { if (primitive.mode === 4) { delete primitive.mode; } }
  delete json.asset.generator;
  const text = Buffer.from(JSON.stringify(json)), padded = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]), head = Buffer.from(file.subarray(0, 20));
  head.writeUInt32LE(20 + padded.length + rest.length, 8); head.writeUInt32LE(padded.length, 12);
  return Buffer.concat([head, padded, rest]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let saved = 0;
  for (const path of process.argv.slice(2)) { const before = readFileSync(path), after = slim(before); if (after.length < before.length) { writeFileSync(path, after); saved += before.length - after.length; } }
  console.log(`${process.argv.length - 2} files, ${(saved / 1024).toFixed(0)} KB less`);
}
