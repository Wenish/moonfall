/** The game was opened inside Discord, as an activity. */
export const inDiscord = location.hostname.endsWith(".discordsays.com");

/**
 * Where the game server is: this page's own host in development, or `VITE_ENDPOINT` from `.env.client` when the client
 * was built for another host. Inside Discord nothing but Discord can be reached, which passes `/server` on to it.
 */
export const endpoint: string = inDiscord ? `${location.origin}/.proxy/server` : import.meta.env.VITE_ENDPOINT || location.origin;

/** Tells `npm run smoke` that this page joined a room. Call it once the first state has arrived. */
export function markConnected() {
  document.documentElement.dataset.connected = "true";
}
