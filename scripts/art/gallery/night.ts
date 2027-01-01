/**
 * The screens of The Long Night without a server. `node scripts/art/gallery/night.mjs` takes the pictures: `stage(name)` in the page shows
 * one of `SCENES`, each a run brought to that moment.
 */
import { Container, Graphics } from "pixi.js";
import { createCardArt } from "../../../src/client/cardArt.js";
import { charmBadge } from "../../../src/client/charmIcons.js";
import { engravingSign } from "../../../src/client/engravingSigns.js";
import { createNight } from "../../../src/client/night.js";
import { drawPlace } from "../../../src/client/nightMap.js";
import { createScene } from "../../../src/client/scene.js";
import { COLORS, label, loadFont } from "../../../src/client/theme.js";
import { createTooltip } from "../../../src/client/widgets.js";
import { CHARMS } from "../../../src/shared/charms.js";
import { ENGRAVINGS, engravingsFor } from "../../../src/shared/engravings.js";
import { ENCOUNTERS } from "../../../src/shared/encounters.js";
import { createRun, decide, endFight, roads, travel, viewOf, type Run, type Task } from "../../../src/shared/night.js";

await loadFont();
const scene = await createScene(), { app } = scene, art = createCardArt(app), ui = new Container(), over = new Container();
scene.layBacks(art);
scene.setMode("match");
const size = { width: 1280, height: 720 }, tooltip = createTooltip(over, () => size);
const night = createNight(art, tooltip, { travel() {}, decide() {}, look() {}, tell() {}, leave() {}, sound() {}, begin() {} }), sheet = new Container();
ui.addChild(night.root, sheet, over);
app.stage.addChild(ui);
const scale = Math.max(0.5, Math.min(1.7, Math.min(app.screen.width / 1180, app.screen.height / 720)));
ui.scale.set(scale);
Object.assign(size, { width: app.screen.width / scale, height: app.screen.height / scale });
night.layout(size.width, size.height, scale);
app.ticker.add(({ deltaMS }) => { night.tick(deltaMS / 1000); scene.update(deltaMS / 1000, null); });

const start = (level = 0, seed = 5) => createRun({ seed, level, crew: [{ planet: "nocthra", own: { card: "nocthra-m2", look: "7g/2" } }] });
/** Walks on and wins every fight, until `until` says stop. */
function walk(run: Run, until: (run: Run) => boolean): Run {
  for (let i = 0; i < 200 && !until(run); i++) {
    const [task] = run.crew[0].tasks;
    if (task?.kind === "dare") { decide(run, 0, { pick: -1 }); } else if (task) { if (decide(run, 0, { pick: task.kind === "trader" ? -1 : task.kind === "encounter" ? ENCOUNTERS[task.id].choices.length - 1 : 0 })) { decide(run, 0, { pick: -1 }); } } else if (run.foe) { endFight(run, true, 2); if (run.light < 9) { run.light = 14; } } else { travel(run, roads(run).at(-1)); }
  }
  return run;
}
const facing = (task: Task, run = walk(start(), (run) => run.way.length === 3 && !run.foe && !run.crew[0].tasks.length)) => { run.crew[0].tasks = [task]; return run; };
/** Two on their way, the second of them with `task`. Seen by the first. */
function two(task: Task | null, own: Task | null = null): Run {
  const run = createRun({ seed: 5, crew: [{ planet: "nocthra", own: { card: "nocthra-m2", look: "7g/2" } }, { planet: "cindra", own: { card: "cindra-m2", look: "" } }] });
  run.crew.forEach((who) => { who.tasks = []; });
  run.charms.push("umbrella", "crown");
  run.way = [run.stops[0].steps[0][0].lane];
  run.crew[0].tasks = own ? [own] : [];
  run.crew[1].tasks = task ? [task] : [];
  return run;
}
const TRADER: Task = { kind: "trader", removed: false, remove: 50, cards: ["cindra-m1", "cindra-m3", "cindra-m4", "cafe-m3", "cafe-m5"].map((id, i) => ({ id, price: 30 + i * 10, sold: i === 1 })), charms: [{ id: "hourglass", price: 70, sold: false }, { id: "greenhouse", price: 90, sold: false }] };
/** What the second of two has picked, and where each of them wants to go. */
let eyes = "", votes: number[] = [], away = [false, false];
const free = (run: Run) => !run.foe && !run.crew[0].tasks.length;
let before: Run | null = null;
const SCENES: Record<string, () => Run | void> = {
  begin: () => start(),
  map: () => walk(start(3), (run) => run.way.length === 0 && free(run)),
  middle: () => walk(start(), (run) => run.way.length === 3 && free(run)),
  far: () => walk(start(7), (run) => run.stop === 2 && run.way.length === 1 && free(run)),
  reward() { const run = walk(start(), (run) => run.way.length === 2 && !!run.foe); before = structuredClone(run); endFight(run, true, 2); return run; },
  rares() { const run = walk(start(), (run) => run.way.length === 7 && !!run.foe); before = structuredClone(run); endFight(run, true, 3); return run; },
  charm: () => facing({ kind: "charm", charms: ["crown", "hourglass", "greenhouse"] }),
  found: () => facing({ kind: "charm", charms: ["umbrella"] }),
  spirit: () => facing({ kind: "spirit", id: "koi", charms: ["crown", "spirit-tide", "spirit-pearls"] }),
  worm: () => facing({ kind: "spirit", id: "worm", charms: ["hourglass", "spirit-quiet", "spirit-palm"] }),
  wood: () => facing({ kind: "spirit", id: "oak", charms: ["greenhouse", "spirit-bargain", "spirit-guest"] }),
  planet: () => facing({ kind: "planet", planets: ["cindra", "vitrix", "mosshara"] }),
  campfire: () => facing({ kind: "campfire" }),
  polish: () => { const run = walk(start(), (run) => run.stop === 1 && run.way.length === 4 && free(run)); const { crew: [who] } = run; who.polished = who.deck.slice(3, 4); who.marks = [...new Set(who.deck.slice(4))].flatMap((card, i) => { const id = Object.keys(ENGRAVINGS)[1 + (i % 7)]; return engravingsFor(card).includes(id) ? [`${card} ${id}`] : []; }); return facing({ kind: "deck", what: "polish" }, run); },
  engrave: () => facing({ kind: "engrave", card: "nocthra-m2", options: ["polished", "loyal", "hungry"] }),
  trick: () => facing({ kind: "engrave", card: "nocthra-roast", options: ["polished", "echoing", "borrowed"] }),
  fits() { const run = walk(start(), (run) => run.way.length === 2 && !!run.foe); before = structuredClone(run); endFight(run, true, 2); Object.assign(run.crew[0].tasks[0], { fits: "fall" }); return run; },
  trader: () => { const run = walk(start(), (run) => run.crew[0].tasks[0]?.kind === "trader"); run.crew[0].dust = 120; return run; },
  encounter: () => facing({ kind: "encounter", id: "wreck" }),
  after: () => facing({ kind: "encounter", id: "fox", after: "“Good? Well. A night, anyway.”" }),
  dare: () => walk(start(), (run) => run.crew[0].tasks[0]?.kind === "dare"),
  dares: () => { const run = walk(start(10), (run) => run.stop === 1 && run.way.length === 7 && run.crew[0].tasks[0]?.kind === "dare"); (run.crew[0].tasks[0] as Extract<Task, { kind: "dare" }>).dares = [{ id: "awake" }, { id: "ruled", rule: "foe-plates" }]; return run; },
  foe: () => walk(start(), (run) => run.way.length === 1 && !!run.foe),
  boss: () => { const run = walk(start(10), (run) => run.stop === 2 && run.way.length === 7 && !!run.foe); run.foe = "afterhours"; return run; },
  won: () => walk(start(), (run) => !!run.over),
  lost() { const run = walk(start(), (run) => run.won.fight >= 6 && !!run.foe); before = structuredClone(run); endFight(run, false, 30); return run; },
  twoCharm() { eyes = "hourglass"; return two({ kind: "charm", charms: ["lantern", "hourglass", "greenhouse"] }); },
  twoDare() { eyes = "choice 1"; return two({ kind: "dare", foe: "nest", dares: [{ id: "awake" }, { id: "ruled", rule: "foe-plates" }] }); },
  twoStory: () => two({ kind: "encounter", id: "wreck" }),
  twoOwn: () => two(TRADER, { kind: "charm", charms: ["lantern", "hourglass", "greenhouse"] }),
  twoTrader: () => two(TRADER),
  twoWatch() { eyes = "cards cindra-m4"; return two(TRADER); },
  twoWays() { const run = two(null); votes = [-1, roads(run).at(-1)]; return run; },
  twoAway() { away = [false, true]; return two({ kind: "campfire" }); },
  marks() {
    sheet.addChild(new Graphics().rect(0, 0, size.width, size.height).fill(COLORS.panel));
    Object.keys(ENGRAVINGS).forEach((id, i) => { const sign = engravingSign(id, 110), small = engravingSign(id, 26), x = 90 + (i % 4) * 150, y = 90 + Math.floor(i / 4) * 160; sign.position.set(x, y); small.position.set(x + 70, y + 40); sheet.addChild(sign, small); });
  },
  signs() {
    const g = new Graphics().rect(0, 0, size.width, size.height).fill(COLORS.panel);
    sheet.addChild(g);
    Object.keys(CHARMS).forEach((id, i) => {
      const badge = charmBadge(id, 54), small = charmBadge(id, 26), name = label(CHARMS[id].name, 10, { fontWeight: "700" });
      const x = 44 + (i % 13) * 97, y = 40 + Math.floor(i / 13) * 92;
      badge.position.set(x, y); small.position.set(x + 42, y + 14); name.anchor.set(0.5, 0); name.position.set(x + 6, y + 31);
      sheet.addChild(badge, small, name);
    });
    (["fight", "elite", "boss", "trader", "campfire", "encounter", "treasure"] as const).forEach((kind, i) => { const sign = drawPlace(new Graphics(), kind); sign.position.set(80 + i * 110, size.height - 32); sign.scale.set(1.3); sheet.addChild(sign); });
  },
};
Object.assign(window, {
  scenes: Object.keys(SCENES),
  stage(name: string) {
    for (const child of sheet.removeChildren()) { child.destroy({ children: true }); }
    night.clear();
    before = null;
    eyes = "";
    votes = [];
    away = [false, false];
    const run = SCENES[name]();
    if (!run) { return; }
    if (before) { night.set(viewOf(before, 0)); }
    night.set(viewOf(run, 0, ["Mochi", "Churro"], votes, away));
    night.show(!!run.foe && !run.over);
    if (name === "twoWatch") { night.watch(); }
    night.eyes(1, eyes);
  },
});
document.documentElement.dataset.ready = "true";
