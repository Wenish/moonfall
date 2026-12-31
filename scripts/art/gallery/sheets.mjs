// Contact sheets of a set, to compare all of it at a glance: node scripts/art/gallery/sheets.mjs <folder> [names of sheets, or parts of them]
// Neon Outlaws (8th century): cards by color, rarity and kind, then the figures alone: women, men, super rares, without paint and as they stand on the table.
// With "echoes" as the first name it's Echoes of Eternity (9th): by civilization too, people, creatures, machines and ships, and the ten entrances.
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { createServer } from "vite";

const [out = ".smoke/sheets", ...only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "error" });
const { CARDS } = await server.ssrLoadModule("/src/shared/cards.ts");
await server.close();

const WOMEN = "cindra-gunner cindra-ruby cindra-amber cindra-cherry cindra-scarlett vitrix-bartender vitrix-courier vitrix-victoria vitrix-nyxara vitrix-seraphine mosshara-huntress mosshara-ivy mosshara-jade nocthra-gambler nocthra-sierra nocthra-raven nocthra-velvet".split(" ");
const echoes = only[0] === "echoes" && Boolean(only.shift());
/** Who is who in the 9th century. What belongs to nobody is in "free". */
const CIVILIZATIONS = {
  solaryn: "cindra-legionnaire cindra-standard vitrix-attendant cindra-decree mosshara-sunwarden nocthra-bloodline cindra-interceptor cindra-seraphon cindra-coronation cindra-aurelia cindra-cathedral",
  vaelari: "mosshara-pathfinder mosshara-beastkeeper mosshara-glasshorn mosshara-transport cindra-storm mosshara-carapace mosshara-shepherd cindra-stormglass vitrix-skimmer mosshara-maeryn mosshara-mountain mosshara-rhakar mosshara-horizon",
  covenant: "cindra-infantry nocthra-initiate cindra-excavator cindra-executioner nocthra-carrier cindra-mordek mosshara-monastery nocthra-veyra",
  aetherion: "nocthra-acolyte vitrix-meditation nocthra-fallen vitrix-weaver vitrix-archive mosshara-mantle nocthra-elyssara vitrix-ancestral vitrix-caelion",
  thalassian: "vitrix-navigator mosshara-reef vitrix-lantern vitrix-withdrawal vitrix-ambassador mosshara-harvest vitrix-vaelor vitrix-leviathan vitrix-nymara",
  architects: "nocthra-hive nocthra-drone vitrix-compass nocthra-sentinel nocthra-awakening nocthra-architect",
  free: "nocthra-orbital nocthra-treaty cindra-resonance nocthra-pilgrim cafe-caravan cafe-cartographer cafe-aeternum vitrix-moonworm",
};
const CREATURES = "mosshara-glasshorn nocthra-hive mosshara-reef vitrix-lantern nocthra-drone nocthra-sentinel mosshara-horizon nocthra-architect cafe-aeternum vitrix-moonworm".split(" ");
const MACHINES = "cindra-excavator nocthra-orbital mosshara-transport cindra-interceptor vitrix-skimmer nocthra-carrier vitrix-archive vitrix-leviathan mosshara-monastery cafe-caravan cindra-cathedral".split(" ");
const set = Object.values(CARDS).filter(({ century }) => century === (echoes ? 9 : 8)), ids = (is) => set.filter(is).map(({ id }) => id);
const monsters = ids(({ type }) => type === "monster"), things = ["cindra-mustang", "mosshara-raptor", "cafe-whiskey", "cafe-express"];
const men = monsters.filter((id) => !WOMEN.includes(id) && !things.includes(id));

/** A name, the query and the size of the picture. */
const cards = (name, list, scale, across) => [`cards-${name}`, `view=cards&ids=${list}&scale=${scale}`, Math.ceil(across * (300 * scale + 12) + 12), Math.ceil(Math.ceil(list.length / across) * (416 * scale + 12) + 12)];
const figures = (name, list, more = "", across = 6) => [`figures-${name}`, `view=showcase&ids=${list}&across=${across}&room=1.62${more}`, 1700, Math.ceil(1700 / (across * 1.35) * 1.62 * Math.ceil(list.length / across))];
const table = (name, list) => [`table-${name}`, `view=table&ids=${list}&zones=${list.map((_, i) => Math.floor(i / 2) % 3 - 1)}`, 1500, 900];
const supers = ids(({ rarity }) => rarity === "super"), kinds = [...CREATURES, ...MACHINES];

const ninth = () => {
  const known = Object.values(CIVILIZATIONS).join(" ").split(" "), lost = set.filter(({ id }) => !known.includes(id)).map(({ id }) => id);
  if (lost.length || known.length !== set.length) { throw new Error(`Not in exactly one civilization: ${lost}`); }
  return Object.entries(CIVILIZATIONS).map(([name, list]) => cards(`civilization-${name}`, list.split(" "), 0.7, 7));
};
const sheets = [
  ...["cindra", "vitrix", "mosshara", "nocthra"].map((planet) => cards(planet, ids((card) => card.planet === planet), 0.8, 5)),
  cards("cafe", ids(({ planet }) => !planet), 0.8, 3),
  ...["common", "uncommon", "rare", "super"].map((rarity) => cards(rarity, ids((card) => card.rarity === rarity), 0.7, rarity === "super" ? 5 : 8)),
  ...["trick", "gear"].map((type) => cards(type, ids((card) => card.type === type), 0.7, 6)),
  cards("portraits", ids(({ rarity, type }) => rarity === "super" && type === "monster"), 1.2, 5),
  cards("all", set.map(({ id }) => id), 0.58, 11),
  ...(echoes ? [...ninth(), figures("people", monsters.filter((id) => !kinds.includes(id)), "", 7), figures("creatures", CREATURES, "", 5), figures("machines", MACHINES, "", 6)] : [figures("women", WOMEN), figures("men", men), figures("others", things, "", 4)]), figures("super", ids(({ rarity }) => rarity === "super"), "", 5),
  figures("shapes", monsters, "&bare", 10), figures("backs", monsters, "&turn=205", 10),
  ...["cindra", "vitrix", "mosshara", "nocthra"].map((planet) => table(planet, ids((card) => card.planet === planet && card.type === "monster"))),
].filter(([name]) => !only.length || only.some((part) => name.includes(part)));
if (echoes && (!only.length || only.includes("summon"))) {
  const many = supers, parts = [many.slice(0, 3), many.slice(3, 6), many.slice(6)];
  const { spawn } = await import("node:child_process");
  const codes = await Promise.all(parts.map((part, i) => new Promise((done) => { spawn(process.execPath, ["scripts/art/gallery/spells.mjs", join(out, `summon-${i + 1}.png`), part.join(","), "0.5,1.0,1.5,2.0,2.5", "", "380"], { stdio: "inherit" }).on("exit", done); })));
  if (codes.some(Boolean)) { process.exit(1); }
}
if (!sheets.length) { process.exit(0); }
const args = sheets.flatMap(([name, query, w, h]) => [join(out, `${name}.png`), query, String(w), String(h)]);
process.exit(spawnSync(process.execPath, ["scripts/art/gallery/shoot.mjs", ...args], { stdio: "inherit" }).status ?? 1);
