import { randomBytes } from "node:crypto";
import type { Application, Request } from "express";

/*
 * Signing in with Discord. The client only brings a code from Discord that works once and says nothing by itself.
 * This server asks Discord whose it is, with a secret that never leaves it, so nobody can claim to be someone else.
 *
 * Inside Discord the code comes from its SDK. Everywhere else the game opens a window on this server:
 * `/discord/login` sends it on to Discord, and `/discord/callback` hands the code to the page that opened the window.
 */

/** Discord's API. Tests put their own here. */
export const discordApi = { url: "https://discord.com/api/v10" };
const TIMEOUT_MS = 10_000;

const settings = () => ({ id: process.env.DISCORD_CLIENT_ID, secret: process.env.DISCORD_CLIENT_SECRET });
/** Whether this server can sign people in: only with an application at Discord. */
export const canUseDiscord = () => { const { id, secret } = settings(); return !!(id && secret); };

/** `id` is always the same for one person. It stays on the server. */
export interface DiscordPlayer { id: string; name: string; }

/** Discord locks out servers that send too much nonsense, so after this many bad codes in a minute nobody gets in for a while. */
const MAX_BAD = 60;
let bad = { count: 0, until: 0 };
function tooManyBad() {
  if (Date.now() > bad.until) { bad = { count: 0, until: Date.now() + 60_000 }; }
  return bad.count >= MAX_BAD;
}

/** Whose code this is, or `null` when it isn't one, was used before or Discord can't be reached. `web` says it came from the window. */
export async function whoIs(code: unknown, web: boolean): Promise<DiscordPlayer | null> {
  const { id, secret } = settings();
  if (!id || !secret || typeof code !== "string" || !/^[\w.-]{1,200}$/.test(code) || tooManyBad()) { return null; }
  try {
    const token = await fetch(`${discordApi.url}/oauth2/token`, {
      method: "POST", signal: AbortSignal.timeout(TIMEOUT_MS),
      body: new URLSearchParams({ client_id: id, client_secret: secret, grant_type: "authorization_code", code, ...(web && { redirect_uri: callbackUrl() }) }),
    });
    if (!token.ok) { bad.count++; console.warn(`discord: no token, ${token.status}`); return null; }
    const { access_token } = await token.json() as { access_token: string };
    const me = await fetch(`${discordApi.url}/users/@me`, { headers: { Authorization: `Bearer ${access_token}` }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!me.ok) { bad.count++; console.warn(`discord: no user, ${me.status}`); return null; }
    const user = await me.json() as { id: string; username: string; global_name?: string | null };
    return typeof user.id === "string" && user.id ? { id: user.id, name: user.global_name || user.username } : null;
  } catch (e) {
    console.warn("discord:", (e as Error).name); // never the message: it can have the code in it
    return null;
  }
}

/** This server as Discord knows it. Railway says its own address; otherwise it's the one last asked for. */
let origin = "";
function own(req: Request) {
  const domain = process.env.RAILWAY_PUBLIC_DOMAIN;
  return origin = domain ? `https://${domain}` : `${req.protocol}://${req.get("host")}`;
}
const callbackUrl = () => `${origin || `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`}/discord/callback`;

/** Whether a page may get someone's code: only where the game is. Any other page could sign in as them. */
export function isGamePage(page: string, self: string): boolean {
  let url: URL;
  try { url = new URL(page); } catch { return false; }
  if (url.origin !== page) { return false; }
  if (page === self || page === "https://wenish.github.io") { return true; }
  if (url.protocol === "https:" && url.hostname.endsWith(".itch.zone")) { return true; }
  return process.env.NODE_ENV !== "production" && url.hostname === "localhost";
}

const encode = (text: string) => Buffer.from(text).toString("base64url");
const decode = (text: string) => Buffer.from(text, "base64url").toString();

export function addDiscord(app: Application) {
  /** `origin` is the page that opened the window, `state` what it wants to hear back, so it knows the answer is its own. */
  app.get("/discord/login", (req, res) => {
    const { origin: page, state } = req.query, self = own(req);
    if (!canUseDiscord()) { return void res.status(503).type("text").send("Signing in with Discord isn't set up on this server"); }
    if (typeof page !== "string" || !isGamePage(page, self) || typeof state !== "string" || !/^\w{20,100}$/.test(state)) {
      return void res.status(400).type("text").send("Open this from the game");
    }
    res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" }).redirect(`https://discord.com/oauth2/authorize?${new URLSearchParams({
      response_type: "code", client_id: settings().id, scope: "identify", redirect_uri: callbackUrl(), state: `${state}.${encode(page)}`,
      // always asks, so no page can sign people in without them noticing
      prompt: "consent",
    })}`);
  });

  app.get("/discord/callback", (req, res) => {
    const text = (value: unknown) => typeof value === "string" ? value : "";
    const [state, page] = text(req.query.state).split("."), code = text(req.query.code);
    const to = decode(page ?? ""), nonce = randomBytes(16).toString("base64");
    if (!isGamePage(to, own(req))) { return void res.status(400).type("text").send("Open this from the game"); }
    const answer = JSON.stringify([{ type: "discord-code", state, code }, to]).replace(/</g, "\\u003c");
    res.set({
      "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; frame-ancestors 'none'`,
    }).type("html").send(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Moonhold Café</title>
<style nonce="${nonce}">body { margin: 0; height: 100vh; display: grid; place-items: center; background: #1f111d; color: #fff0dc; font: 700 20px system-ui, sans-serif; }</style>
<p>You can close this window and go back to the café.</p>
<script nonce="${nonce}">opener?.postMessage(...${answer}); if (opener) { close(); }</script></html>`);
  });
}
