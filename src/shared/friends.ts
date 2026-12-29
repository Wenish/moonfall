/** How many friends a player can have. */
export const MAX_FRIENDS = 50;
/** How many players one can block. */
export const MAX_BLOCKS = 100;
export const NICKNAME_LENGTH = { min: 3, max: 16 };

export type Whereabouts = "offline" | "cafe" | "home" | "store" | "match";

/** Someone on a player's list. `id` is the bond's, never a player id. */
export interface RequestView {
  id: string;
  name: string;
  /** Packed avatar look (`packLook`). */
  look: string;
}

export interface FriendView extends RequestView {
  where: Whereabouts;
  /** Their session on my floor, or "". */
  here: string;
  /** The room they're in when it can be gone to, or "". */
  home: string;
  /** Whether "Go to" can bring one there. */
  reachable: boolean;
}

/** What a player sees of their friends. */
export interface FriendsView {
  friends: FriendView[];
  incoming: RequestView[];
  blocked: RequestView[];
  /** What the guests on this floor are to them, by session. */
  here: Record<string, { relation: "friend" | "incoming" | "outgoing" | "blocked"; id: string }>;
}
export type BondRelation = FriendsView["here"][string]["relation"];

/** Letters that show as nothing. */
const INVISIBLE = /[\u115F\u1160\u3164\uFFA0]/u;

/** A name a player picked, tidied, or null when it isn't 3 to 16 letters and digits with single spaces between words. */
export function cleanNickname(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 200) { return null; }
  const name = value.normalize("NFC").replace(/\s+/g, " ").trim();
  const length = [...name].length;
  if (length < NICKNAME_LENGTH.min || length > NICKNAME_LENGTH.max) { return null; }
  if (INVISIBLE.test(name) || !/^[\p{L}\p{N}]+(?: [\p{L}\p{N}]+)*$/u.test(name)) { return null; }
  return name;
}
