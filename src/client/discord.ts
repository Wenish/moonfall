import { endpoint, inDiscord } from "./endpoint.js";

/** A code from Discord that says who the player is, but only to the server. `web` says it came from the window. */
export interface DiscordCode { code: string; web: boolean; }

/** Discord's own code around the game. It's only downloaded in there, and waits until Discord has said hello. */
const activity = inDiscord ? start() : null;
async function start() {
  const { DiscordSDK } = await import("@discord/embedded-app-sdk");
  // the application's id is the first part of the address Discord gives the game
  const sdk = new DiscordSDK(location.hostname.split(".")[0]);
  await sdk.ready();
  return sdk;
}
activity?.catch(() => {}); // whoever asks for a code hears about it

const failed = () => new Error("Discord sign-in didn't work. Try again");

/**
 * Asks Discord who the player is, for the server to look up. Inside Discord it can be called at any time, and only the
 * first time shows a question. Elsewhere it opens a window, so call it right in a click. Rejects with an `Error` to
 * show the player.
 */
export async function discordCode(): Promise<DiscordCode> {
  if (!activity) { return { code: await fromWindow(), web: true }; }
  try {
    const sdk = await activity;
    const { code } = await sdk.commands.authorize({ client_id: sdk.clientId, response_type: "code", state: "", prompt: "none", scope: ["identify"] });
    return { code, web: false };
  } catch { throw failed(); }
}

function fromWindow(): Promise<string> {
  const server = new URL(endpoint, location.href);
  const mine = Array.from(crypto.getRandomValues(new Uint8Array(24)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const popup = window.open(`${server.origin}/discord/login?${new URLSearchParams({ origin: location.origin, state: mine })}`, "discord-login", "popup,width=520,height=780");
  if (!popup) { return Promise.reject(new Error("Your browser blocked the Discord window")); }

  return new Promise((resolve, reject) => {
    const done = (problem: Error | null, code?: string) => {
      removeEventListener("message", onMessage);
      clearInterval(watch);
      if (problem) { reject(problem); } else { resolve(code); }
    };
    const onMessage = ({ origin, data }: MessageEvent) => {
      if (origin !== server.origin || data?.type !== "discord-code" || data.state !== mine) { return; }
      done(data.code ? null : new Error("Discord didn't sign you in"), data.code); // no code: they said no
    };
    // the answer can arrive just after the window closes
    const watch = setInterval(() => {
      if (popup.closed) { clearInterval(watch); setTimeout(done, 1000, new Error("The Discord window was closed. Try again")); }
    }, 500);
    addEventListener("message", onMessage);
  });
}
