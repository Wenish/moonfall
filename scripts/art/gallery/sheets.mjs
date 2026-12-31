// Contact sheets of Neon Outlaws, to compare the whole set at a glance: node scripts/art/gallery/sheets.mjs <folder> [names of sheets, or parts of them]
// Cards by color, rarity and kind, then the figures alone: women, men, super rares, without paint and as they stand on the table.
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
const set = Object.values(CARDS).filter(({ century }) => century === 8), ids = (is) => set.filter(is).map(({ id }) => id);
const monsters = ids(({ type }) => type === "monster"), things = ["cindra-mustang", "mosshara-raptor", "cafe-whiskey", "cafe-express"];
const men = monsters.filter((id) => !WOMEN.includes(id) && !things.includes(id));

/** A name, the query and the size of the picture. */
const cards = (name, list, scale, across) => [`cards-${name}`, `view=cards&ids=${list}&scale=${scale}`, Math.ceil(across * (300 * scale + 12) + 12), Math.ceil(Math.ceil(list.length / across) * (416 * scale + 12) + 12)];
const figures = (name, list, more = "", across = 6) => [`figures-${name}`, `view=showcase&ids=${list}&across=${across}&room=1.62${more}`, 1700, Math.ceil(1700 / (across * 1.35) * 1.62 * Math.ceil(list.length / across))];
const table = (name, list) => [`table-${name}`, `view=table&ids=${list}&zones=${list.map((_, i) => Math.floor(i / 2) % 3 - 1)}`, 1500, 900];
const sheets = [
  ...["cindra", "vitrix", "mosshara", "nocthra"].map((planet) => cards(planet, ids((card) => card.planet === planet), 0.8, 5)),
  cards("cafe", ids(({ planet }) => !planet), 0.8, 3),
  ...["common", "uncommon", "rare", "super"].map((rarity) => cards(rarity, ids((card) => card.rarity === rarity), 0.7, rarity === "super" ? 5 : 8)),
  ...["trick", "gear"].map((type) => cards(type, ids((card) => card.type === type), 0.7, 6)),
  cards("portraits", ids(({ rarity, type }) => rarity === "super" && type === "monster"), 1.2, 5),
  cards("all", set.map(({ id }) => id), 0.58, 11),
  figures("women", WOMEN), figures("men", men), figures("others", things, "", 4), figures("super", ids(({ rarity }) => rarity === "super"), "", 5),
  figures("shapes", monsters, "&bare", 10), figures("backs", monsters, "&turn=205", 10),
  ...["cindra", "vitrix", "mosshara", "nocthra"].map((planet) => table(planet, ids((card) => card.planet === planet && card.type === "monster"))),
].filter(([name]) => !only.length || only.some((part) => name.includes(part)));
const args = sheets.flatMap(([name, query, w, h]) => [join(out, `${name}.png`), query, String(w), String(h)]);
process.exit(spawnSync(process.execPath, ["scripts/art/gallery/shoot.mjs", ...args], { stdio: "inherit" }).status ?? 1);
