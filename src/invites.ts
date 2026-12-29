import { randomInt, randomUUID } from "node:crypto";
import { INVITE_LENGTH, INVITE_LETTERS, INVITE_MINUTES, cleanInvite } from "./shared/together.js";

/** Invites to a guest's café. They're only kept in memory, and end with the host's stay there. */
export interface Invite { code: string; room: string; session: string; player: string; until: number; }

/** Only this server can seat someone in a café without their key: with an invite. */
export const INVITE_PASS = randomUUID();

const invites = new Map<string, Invite>();

const drop = (invite: Invite) => { invites.delete(invite.code); };
function sweep(now: number) {
  for (const invite of invites.values()) { if (invite.until <= now) { drop(invite); } }
}

/** The invite of a guest in a café, a new one unless they have one. */
export function inviteOf(room: string, session: string, player: string, now = Date.now()): Invite {
  sweep(now);
  for (const invite of invites.values()) {
    if (invite.room === room && invite.session === session) {
      if (invite.player === player) { return invite; }
      drop(invite);
    }
  }
  let code: string;
  do { code = Array.from({ length: INVITE_LENGTH }, () => INVITE_LETTERS[randomInt(INVITE_LETTERS.length)]).join(""); } while (invites.has(code));
  const invite = { code, room, session, player, until: now + INVITE_MINUTES * 60_000 };
  invites.set(code, invite);
  return invite;
}

export function findInvite(code: unknown, now = Date.now()): Invite | null {
  sweep(now);
  return invites.get(cleanInvite(code)) ?? null;
}

/** The host left, or became someone else. */
export function endInvites(room: string, session?: string) {
  for (const invite of invites.values()) { if (invite.room === room && (session === undefined || invite.session === session)) { drop(invite); } }
}

/** Wrong codes each player may try within `TRY_WINDOW` ms. */
export const MAX_TRIES = 6, TRY_WINDOW = 60_000;
const tries = new Map<string, { count: number; until: number }>();

/** Whether a player may try another code. */
export function mayTry(player: string, now = Date.now()) {
  const tried = tries.get(player);
  return !tried || tried.until <= now || tried.count < MAX_TRIES;
}

export function wrongTry(player: string, now = Date.now()) {
  if (tries.size > 2000) { for (const [id, { until }] of tries) { if (until <= now) { tries.delete(id); } } }
  const tried = tries.get(player);
  if (tried && tried.until > now) { tried.count++; } else { tries.set(player, { count: 1, until: now + TRY_WINDOW }); }
}
