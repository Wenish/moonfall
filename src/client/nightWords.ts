import type { PlaceKind, RunView, Task } from "../shared/night.js";

export const PLACE_NAMES: Record<PlaceKind, string> = { fight: "Fight", elite: "Strong enemy", boss: "Boss", trader: "Trader", campfire: "Campfire", encounter: "Encounter", treasure: "Treasure" };

/** After "You", and after a name. */
type Words = [you: string, they: string];
const DECK: Record<Extract<Task, { kind: "deck" }>["what"], Words> = {
  remove: ["take a card out", "takes a card out"], polish: ["engrave a card", "engraves a card"], copy: ["copy a card", "copies a card"],
};
function wordsFor(task: Task): Words {
  switch (task.kind) {
    case "charm": return ["pick a charm for both", "picks a charm for both"];
    case "spirit": return ["choose a gift for both", "chooses a gift for both"];
    case "dare": return ["decide on a dare for both", "decides on a dare for both"];
    case "encounter": return task.after === undefined ? ["decide for both", "decides for both"] : ["read on", "reads on"];
    case "cards": return ["pick a card", "picks a card"];
    case "planet": return ["pick a planet", "picks a planet"];
    case "deck": return DECK[task.what];
    case "engrave": return DECK.polish;
    case "campfire": return ["are at the campfire", "is at the campfire"];
    case "trader": return ["are at the trader", "is at the trader"];
  }
}

/** What one of two does between fights, to read after "You" or their name, and whether it's on them that it goes on. */
export function doing(view: RunView, who: number): { text: string; state: "busy" | "waits" | "away" } {
  const { crew, votes, roads, seat, stops, stop, way } = view, at = who === seat ? 0 : 1;
  if (view.away[who]) { return { text: ["are reconnecting…", "is reconnecting…"][at], state: "away" }; }
  const task = crew[who].doing, wish = votes[who] ?? -1;
  if (task) { return { text: wordsFor(task)[at], state: "busy" }; }
  if (!roads.length) { return { text: ["wait", "waits"][at], state: "waits" }; }
  if (wish === -1) { return { text: ["pick a way", "picks a way"][at], state: "busy" }; }
  const place = stops[stop].steps[way.length].find(({ lane }) => lane === wish);
  return { text: `${["want", "wants"][at]} the ${PLACE_NAMES[place.kind].toLowerCase()}`, state: "waits" };
}
export const callOf = (view: RunView, who: number) => (who === view.seat ? "You" : view.names[who] || "They");
