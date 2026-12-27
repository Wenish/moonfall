/** What guests can do with their body to say something, and how long each takes in seconds. The dance goes on until they walk away. */
export const EMOTES = { wave: 2.2, cheer: 2, laugh: 2.4, dance: 60, clap: 2.4, nod: 1.6 } as const;
export type Emote = keyof typeof EMOTES;
export const isEmote = (value: unknown): value is Emote => typeof value === "string" && Object.hasOwn(EMOTES, value);
