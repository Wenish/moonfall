/** Guests muted until the page is reloaded, and those blocked, by the name they go by here. */
const muted = new Set<string>();
let blocked = new Set<string>();

export const silenced = (name: string) => muted.has(name) || blocked.has(name);
export const isMuted = (name: string) => muted.has(name);
export function toggleMute(name: string) { if (!muted.delete(name)) { muted.add(name); } }
export function setBlocked(names: Iterable<string>) { blocked = new Set(names); }
