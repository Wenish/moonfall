/**
 * Files that are always loaded together are one file in the built client, because itch.io takes no more than 1000 of them.
 * `vite.config.ts` puts them together, byte for byte as they are. While developing they stay apart, and there are no packs.
 * A pack is the length of its list (4 bytes), the list as JSON (names and sizes), then the files one after the other.
 */
export const PACKED = import.meta.env?.PROD ?? false;

export function pack(files: [name: string, bytes: Uint8Array][]): Uint8Array {
  const list = new TextEncoder().encode(JSON.stringify(files.map(([name, bytes]) => [name, bytes.length])));
  const all = new Uint8Array(files.reduce((sum, [, bytes]) => sum + bytes.length, 4 + list.length));
  new DataView(all.buffer).setUint32(0, list.length);
  all.set(list, 4);
  let at = 4 + list.length;
  for (const [, bytes] of files) { all.set(bytes, at); at += bytes.length; }
  return all;
}

export function unpack(all: ArrayBuffer): Map<string, ArrayBuffer> {
  let at = 4 + new DataView(all).getUint32(0);
  const list: [string, number][] = JSON.parse(new TextDecoder().decode(new Uint8Array(all, 4, at - 4)));
  return new Map(list.map(([name, size]) => [name, all.slice(at, at += size)]));
}

export async function loadPack(path: string): Promise<Map<string, ArrayBuffer>> {
  const answer = await fetch(new URL(path, document.baseURI).href);
  if (!answer.ok) { throw new Error(`${path}: ${answer.status}`); }
  return unpack(await answer.arrayBuffer());
}
