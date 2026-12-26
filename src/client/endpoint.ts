/** Where the game server is: this page's own host in development, or `VITE_ENDPOINT` from `.env.client` when the client was built for another host. */
export const endpoint: string = import.meta.env.VITE_ENDPOINT || location.origin;

/** Tells `npm run smoke` that this page joined a room. Call it once the first state has arrived. */
export function markConnected() {
  document.documentElement.dataset.connected = "true";
}
