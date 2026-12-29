/** Asking a guest for a match, and inviting a friend to your café. */
export const PLAY_ASK_SECONDS = 20;
export const PLAY_NO_SECONDS = 30;
export const INVITE_LENGTH = 6;
export const INVITE_MINUTES = 10;
/** No letters or digits that look alike. */
export const INVITE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** What someone typed, the way codes are written. */
export const cleanInvite = (text: unknown) => (typeof text === "string" ? text.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, INVITE_LENGTH) : "");
