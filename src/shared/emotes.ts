/** What guests can do with their body to say something, and how long each takes in seconds. The dance goes on until they walk away. */
export const EMOTES = { wave: 2.2, cheer: 2, laugh: 2.4, dance: 60, clap: 2.4, nod: 1.6 } as const;
export type Emote = keyof typeof EMOTES;
export const isEmote = (value: unknown): value is Emote => typeof value === "string" && Object.hasOwn(EMOTES, value);

/** What players can say to each other at the table with one tap. */
export const TABLE_TALK = { luck: "Good luck", nice: "Nice move", wow: "Wow", oops: "Oops", thanks: "Thank you", gg: "Good game" } as const;
export type TableTalk = keyof typeof TABLE_TALK;
export const isTableTalk = (value: unknown): value is TableTalk => typeof value === "string" && Object.hasOwn(TABLE_TALK, value);
