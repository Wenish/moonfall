import { finishStep, type Profile } from "./shared/collection.js";
import { cleanLook, missing, type Look } from "./shared/look.js";
import { WARDROBE, isWear, owns } from "./shared/wardrobe.js";

/*
 * The server's side of the wardrobe: what guests wear, and buying clothes. Clothes are paid for once and stay with their owner:
 * they can't be sold or traded. `profile.wardrobe` has what they bought. What's free is everyone's and isn't in there.
 */

/** Buys things to wear, all of them or none. */
export function buyWear(profile: Profile, ids: unknown): string | void {
  if (!Array.isArray(ids) || !ids.length || ids.length > 20 || !ids.every(isWear)) { return "The wardrobe doesn't have that. Reload the page"; }
  const wanted = [...new Set(ids as string[])].filter((id) => !owns(profile.wardrobe, id));
  if (!wanted.length) { return "You have that already"; }
  const price = wanted.reduce((sum, id) => sum + WARDROBE[id].price, 0);
  if (profile.coins < price) { return "Not enough coins"; }
  profile.coins -= price;
  profile.wardrobe.push(...wanted);
}

/** Puts on a look, made of things they have. With `buy` in it, they pay for the rest first: all of it, or nothing changes. */
export function wearLook(profile: Profile, data: unknown): string | void {
  const look: Look = cleanLook(data, profile.look), rest = missing(look, profile.wardrobe);
  if (rest.length && (data as { buy?: unknown })?.buy === true) { const reason = buyWear(profile, rest); if (reason) { return reason; } }
  const [first] = missing(look, profile.wardrobe);
  if (first) { return `${WARDROBE[first].name} isn't yours yet`; }
  profile.look = look;
  finishStep(profile, "look");
}
