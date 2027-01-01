/** Always the same numbers for the same seed and purpose. */
export function chance(seed: number, purpose: string): () => number {
  let h = seed ^ 0x9e3779b9;
  for (let i = 0; i < purpose.length; i++) { h = Math.imul(h ^ purpose.charCodeAt(i), 0x5bd1e995); h ^= h >>> 15; }
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
