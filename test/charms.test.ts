import assert from "assert";
import { nextAction, playTurn } from "../src/shared/bot.js";
import { CARDS, KEYWORDS, PLANET_IDS } from "../src/shared/cards.js";
import { CHARMS, charmsOf } from "../src/shared/charms.js";
import { buildDeck, autoEnergy } from "../src/shared/collection.js";
import { DOCK, act, clash, costOf, createMatch, finishTurn, flippedOf, holdCap, movesLeft, passThrough, powerOf, priceOf, startTurn, whyNot, whyNotCard, type Match } from "../src/shared/rules.js";

const CHICK = "cindra-m1", FILL = "cafe-m6";
/** A match before its first turn. Seat 0 begins, and has these charms. */
function fresh(mine: string[] = [], theirs: string[] = []): Match {
  const match = createMatch([["cindra", "vitrix"], ["mosshara", "nocthra"]], [Array(12).fill(FILL), Array(12).fill(FILL)], 0);
  match.sides[0].charms = mine;
  match.sides[1].charms = theirs;
  return match;
}
/** The same on seat 0's turn with empty hands and plenty of energy. */
function table(mine: string[] = [], theirs: string[] = []): Match {
  const match = fresh(mine, theirs);
  startTurn(match);
  for (const side of match.sides) { Object.assign(side, { energy: 20, hand: [] }); }
  return match;
}
function put(match: Match, owner: number, card: string, zone = DOCK, extra = {}) {
  const id = match.nextId++;
  match.monsters.push({ id, owner, card, zone, order: id, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, bounty: 0, quick: 0, look: "", ...extra });
  return match.monsters.at(-1);
}
function play(match: Match, card: string, aim: { monster?: number; moon?: number } = {}, seat = 0) {
  const id = match.nextId++;
  match.sides[seat].hand.push({ id, card });
  for (const planet of PLANET_IDS) { if (CARDS[card].planet === planet) { Object.assign(match.sides[seat], { energies: Array(12).fill(`${planet}-e1`), pile: [] }); } }
  const action = { type: "play" as const, card: id, ...aim };
  assert.strictEqual(whyNot(match, seat, action), null);
  return act(match, seat, action);
}
const move = (match: Match, id: number, to: number) => act(match, match.turn, { type: "move", monster: id, to });
/** Ends seat 0's turn and starts the enemy's. */
const pass = (match: Match) => { finishTurn(match); return startTurn(match); };
const last = (match: Match) => match.monsters.at(-1);

/** What each charm does in a fight. Those for the way between fights are in night.test.ts. */
const PROOFS: Record<string, () => void> = {
  ember() { const m = table(["ember"]), big = put(m, 1, "cafe-m5"), small = put(m, 1, "cafe-m2"); play(m, "vitrix-charts"); assert.deepStrictEqual([big.damage, small.damage], [0, 1]); },
  cup() { const m = fresh(["cup"]); startTurn(m); assert.strictEqual(m.sides[0].hand.length, 4 + 2 + 1); },
  battery() { const m = fresh(["battery"]); startTurn(m); assert.deepStrictEqual([flippedOf(m.sides[0]).length, m.sides[0].energy], [3, 3]); },
  needle() { const m = table(["needle"]); put(m, 0, CHICK, 0); finishTurn(m); assert.strictEqual(m.sides[0].hand.length, 1); },
  thorn() { const m = table(["thorn"]), foe = put(m, 1, "cafe-m5"), mine = put(m, 0, CHICK); mine.damage = 2; play(m, "vitrix-charts"); assert.strictEqual(foe.damage, 1); },
  seed() { const m = fresh(["seed"]); startTurn(m); assert.deepStrictEqual(m.monsters.map(({ card, owner }) => [card, owner]), [["mosshara-m1", 0]]); assert.strictEqual(movesLeft(m, m.monsters[0]), 1, "it's there before the turn, so it's rested"); },
  shell() { const m = fresh(["shell"]); startTurn(m); assert.deepStrictEqual(m.monsters.map(({ card }) => card), ["nocthra-m2"]); },
  scarf() { const m = table(["scarf"]), weak = put(m, 0, CHICK), strong = put(m, 0, "cafe-m5"); finishTurn(m); assert.deepStrictEqual([weak.armor, strong.armor], [1, 0]); },
  drum() { const m = table(["drum"]), mine = put(m, 0, "cafe-m3"); put(m, 1, "cafe-m5", 0); move(m, mine.id, 0); assert.strictEqual(powerOf(m, mine), 5); },
  mitten() { const m = table(["mitten"]); play(m, "cafe-m2"); const one = last(m); play(m, "cafe-m2"); assert.deepStrictEqual([one.armor, last(m).armor], [2, 0]); },
  moth() { const m = table(["moth"]); put(m, 0, CHICK, DOCK, { damage: 2 }); put(m, 0, CHICK, DOCK, { damage: 2 }); play(m, "vitrix-charts"); assert.strictEqual(m.sides[0].hand.length, 2 + 1, "once, for two of them"); },
  ribbon() { const m = table(["ribbon"]), slip = CARDS["vitrix-slip"]; assert.strictEqual(costOf(m, 0, slip), 1); m.sides[0].tricks = 1; assert.strictEqual(costOf(m, 0, slip), 2); assert.strictEqual(costOf(m, 0, CARDS[CHICK]), 2, "monsters cost the same"); },
  feather() { const m = table(["feather"]), mine = put(m, 0, CHICK); move(m, mine.id, 1); assert.strictEqual(mine.armor, 1); },
  whistle() { const m = table(["whistle"]); play(m, "cafe-m2"); const one = last(m); play(m, "cafe-m2"); assert.deepStrictEqual([movesLeft(m, one), movesLeft(m, last(m))], [1, 0]); },
  bell() { const m = table(["bell"]); m.sides[0].energy = 3; put(m, 1, "cafe-m2", DOCK, { damage: 2 }); play(m, "cindra-rain"); assert.strictEqual(m.sides[0].energy, 2); },
  fang() { const m = table(["fang"]), mine = put(m, 0, "cafe-m3"); put(m, 1, "cafe-m2", DOCK, { damage: 2 }); put(m, 1, "cafe-m2", DOCK, { damage: 2 }); play(m, "cindra-rain"); assert.strictEqual(mine.bonus, 1, "once, for two of them"); },
  umbrella() { const m = table(["umbrella"]), mine = put(m, 0, CHICK, 0), home = put(m, 0, CHICK); assert.strictEqual(powerOf(m, mine), 2); pass(m); assert.deepStrictEqual([powerOf(m, mine), powerOf(m, home)], [3, 2]); },
  anchor() { const m = table(["anchor"]), mine = put(m, 0, CHICK, 0); assert.strictEqual(powerOf(m, mine), 3); put(m, 0, CHICK, 0); assert.strictEqual(powerOf(m, mine), 2); },
  ink() { const m = table(["ink"]), foe = put(m, 1, "cafe-m5", 0), mine = [put(m, 0, CHICK), put(m, 0, CHICK)]; for (const { id } of mine) { move(m, id, 0); } assert.strictEqual(foe.bonus, -1); },
  kettle() { const m = fresh(["kettle"]), foe = put(m, 1, "cafe-m5"); startTurn(m); assert.strictEqual(foe.damage, 1); },
  spring() { const m = table(["spring"]), mine = put(m, 0, "cafe-m2", DOCK, { tired: true }); play(m, "vitrix-charts"); assert.strictEqual(movesLeft(m, mine), 1); },
  screws() { const m = table(["screws"]); play(m, "cindra-furnace"); play(m, "cindra-furnace"); assert.strictEqual(m.sides[0].hand.length, 1, "only for the first"); },
  mask() { const m = table(["mask"]), foe = put(m, 1, "cafe-m6"), mine = put(m, 0, "cafe-m6"); play(m, "nocthra-dim", { monster: foe.id }); play(m, "nocthra-dim", { monster: foe.id }); assert.deepStrictEqual([foe.damage, foe.bonus, mine.damage], [2, -6, 0], "once each turn"); },
  photo() { const m = table(["photo"]), weak = put(m, 0, "cafe-m2"), strong = put(m, 0, "cafe-m5"); put(m, 0, CHICK, DOCK, { damage: 2 }); play(m, "vitrix-charts"); assert.deepStrictEqual([weak.bonus, strong.bonus], [1, 0]); },
  fan() { const m = table(["fan"]); put(m, 1, "cafe-m6"); const drawn = [1, 2, 3].map(() => { const before = m.sides[0].hand.length; play(m, "cindra-rain"); return m.sides[0].hand.length - before; }); assert.deepStrictEqual(drawn, [0, 1, 0]); },
  gloves() { const m = table(["gloves"]), weak = put(m, 0, CHICK), strong = put(m, 0, "cafe-m5"), away = put(m, 0, "cafe-m6", 0); finishTurn(m); assert.deepStrictEqual([weak.bonus, strong.bonus, away.bonus], [0, 1, 0]); },
  skates() { const m = table(["skates"]), drawn = [0, 1, 1].map((to) => { move(m, put(m, 0, CHICK).id, to); return m.sides[0].hand.length; }); assert.deepStrictEqual(drawn, [0, 1, 1]); },
  belt() { const m = table(["belt"]), mine = put(m, 0, "cafe-m5"), bare = put(m, 0, "cafe-m5"), before = powerOf(m, mine); play(m, "cindra-g", { monster: mine.id }); assert.deepStrictEqual([powerOf(m, mine), powerOf(m, bare)], [before + 2 + 1, before]); },
  poison() { const m = table(["poison"]), weak = put(m, 1, "cafe-m6", DOCK, { bonus: -1 }), fine = put(m, 1, "cafe-m6"), mine = put(m, 0, "cafe-m6", DOCK, { bonus: -1 }); finishTurn(m); assert.deepStrictEqual([weak.bonus, fine.bonus, mine.bonus], [-2, 0, -1]); },
  compost() { const m = table(["compost"]); for (let i = 0; i < 2; i++) { put(m, 0, CHICK, DOCK, { damage: 2 }); } play(m, "vitrix-charts"); assert.deepStrictEqual(m.monsters.map(({ card }) => card), ["mosshara-m1"]); put(m, 0, CHICK, 0, { damage: 2 }); m.sides[0].fired = []; play(m, "vitrix-charts"); assert.strictEqual(m.monsters.length, 1, "there's one in the dock already"); },
  storm() { const m = table(["storm"]), foes = [put(m, 1, "cafe-m6"), put(m, 1, "cafe-m6", 0)]; play(m, "vitrix-charts"); assert.strictEqual(foes[0].damage, 0); play(m, "vitrix-charts"); play(m, "vitrix-charts"); assert.deepStrictEqual(foes.map(({ damage }) => damage), [1, 1]); },
  oak() { const m = table(["oak"]), tall = put(m, 0, "cafe-m3", DOCK, { bonus: 7 - CARDS["cafe-m3"].power }), short = put(m, 0, "cafe-m3", DOCK, { bonus: 6 - CARDS["cafe-m3"].power }); assert.deepStrictEqual([powerOf(m, tall), powerOf(m, short)], [9, 6]); },
  vane() { const m = table(["vane"]), mine = [0, 1, 1].map(() => put(m, 0, CHICK)); mine.forEach((one, i) => { move(m, one.id, [0, 1, 1][i]); assert.strictEqual(movesLeft(m, mine[0]), i === 2 ? 1 : 0); }); move(m, mine[0].id, 1); assert.strictEqual(movesLeft(m, mine[0]), 0, "only once a turn"); },
  crown() { const m = table(["crown"]), mine = put(m, 0, CHICK), foe = put(m, 1, CHICK); assert.deepStrictEqual([powerOf(m, mine), powerOf(m, foe)], [3, 2]); },
  heart() { const m = fresh(["heart"]); startTurn(m); assert.strictEqual(m.sides[0].energy, 4); },
  ledger() { const m = fresh(["ledger"]); startTurn(m); assert.strictEqual(m.sides[0].hand.length, 4 + 1 + 1); },
  key() { const m = fresh(["key"]); startTurn(m); assert.strictEqual(m.sides[0].score, 1); },
  hourglass() { const m = table(["hourglass"]); play(m, "cafe-m2"); play(m, "cafe-m2"); assert.ok(m.monsters.every((o) => movesLeft(m, o) === 1)); },
  radio() { const m = table(["radio"]), foe = put(m, 1, "cafe-m6"); play(m, "cindra-fry", { monster: foe.id }); assert.strictEqual(foe.damage, 2); play(m, "cindra-fry", { monster: foe.id }); assert.strictEqual(foe.damage, 3); },
  greenhouse() {
    const m = table(["greenhouse"]);
    finishTurn(m);
    assert.deepStrictEqual(m.monsters.map(({ card }) => card), ["mosshara-m1"]);
    startTurn(m); pass(m);
    assert.strictEqual(m.monsters.length, 1, "there's one in the dock already");
  },
  "lamp-tinker"() { const m = table(["lamp-tinker"]), gear = CARDS["cindra-furnace"], costs = [costOf(m, 0, gear)]; play(m, gear.id); costs.push(costOf(m, 0, gear)); assert.deepStrictEqual(costs, [gear.cost - 1, gear.cost]); assert.strictEqual(costOf(m, 0, CARDS[CHICK]), CARDS[CHICK].cost); },
  "lamp-moth"() { const m = table(["lamp-moth"]); put(m, 0, "vitrix-slime", DOCK, { damage: 9 }); put(m, 0, "cindra-phoenix", DOCK, { damage: 9 }); play(m, "vitrix-charts"); assert.deepStrictEqual(m.sides[0].hand.map(({ card }) => card).filter((card) => card === "cindra-phoenix").length, 1, "one phoenix is enough"); assert.strictEqual(m.sides[0].hand.length, 2 + 2 + 1); },
  "lamp-paper"() { const m = table(["lamp-paper"]), mine = [0, 1, 1].map(() => put(m, 0, CHICK)); mine.forEach((one, i) => { move(m, one.id, [0, 1, 1][i]); }); assert.deepStrictEqual(mine.map(({ surge }) => surge), [0, 2, 0]); },
  "spirit-tide"() { const m = table(["spirit-tide"]), mine = put(m, 0, CHICK), foe = put(m, 1, CHICK); assert.deepStrictEqual([powerOf(m, mine), powerOf(m, foe)], [4, 2]); },
  "spirit-rise"() { const m = fresh(["spirit-rise"]); startTurn(m); assert.strictEqual(m.sides[0].hand.length, 4 + 1 + 2); },
  "spirit-pack"() { const m = fresh(["spirit-pack"]); startTurn(m); assert.strictEqual(m.sides[0].hand.length, 4 + 1 + 2); finishTurn(m); startTurn(m); finishTurn(m); startTurn(m); assert.strictEqual(m.sides[0].hand.length, 4 + 1 + 2 + 1, "only as the fight begins"); },
  "spirit-guest"() { const m = fresh(["spirit-guest"]); startTurn(m); assert.deepStrictEqual(m.monsters.map(({ card, owner, zone }) => [CARDS[card].name, owner, zone]), [["Croissant Ram", 0, DOCK]]); },
  "spirit-glass"() { const m = fresh(["spirit-glass"]); startTurn(m); assert.strictEqual(m.sides[0].energy, flippedOf(m.sides[0]).length + 3); },
  "spirit-sworn"() { const m = fresh(["spirit-sworn"]); startTurn(m); assert.strictEqual(m.sides[0].score, 2); },
  "spirit-palm"() { const m = table(["spirit-palm"]); assert.deepStrictEqual([costOf(m, 0, CARDS[FILL]), costOf(m, 1, CARDS[FILL]), costOf(m, 0, { ...CARDS[FILL], cost: 1 })], [CARDS[FILL].cost - 1, CARDS[FILL].cost, 1]); },
  "lamp-hollow"() { const m = fresh(["lamp-hollow"]); startTurn(m); assert.strictEqual(m.sides[0].hand.length, 4 + 1 + 1); },

  "foe-furnace"() { const m = table([], ["foe-furnace"]), there = put(m, 0, "cafe-m3", 0), home = put(m, 0, "cafe-m3"); pass(m); assert.deepStrictEqual([there.damage, home.damage], [1, 0]); },
  "foe-feathers"() { const m = table([], ["foe-feathers"]), mine = put(m, 0, "cafe-m5", 0), foe = put(m, 1, "cafe-m5"); pass(m); move(m, foe.id, 0); assert.ok(mine.dazed); },
  "foe-bloom"() { const m = table([], ["foe-bloom"]), foes = [CHICK, "cafe-m2", "cafe-m6"].map((card) => put(m, 1, card)); pass(m); finishTurn(m); assert.deepStrictEqual(foes.map(({ bonus }) => bonus), [1, 0, 0]); },
  "foe-curse"() { const m = table([], ["foe-curse"]), mine = put(m, 0, "cafe-m5"); pass(m); finishTurn(m); assert.strictEqual(mine.bonus, -1); },
  "foe-swarm"() { const m = table([], ["foe-swarm"]), mine = put(m, 0, "cafe-m5"); put(m, 1, CHICK, DOCK, { damage: 1 }); play(m, "cindra-rain"); assert.strictEqual(mine.damage, 2); },
  "foe-refill"() { const m = table([], ["foe-refill"]); pass(m); assert.deepStrictEqual([m.sides[1].hand.length, m.sides[1].energy], [2, 5]); },
  "foe-bite"() { const m = table([], ["foe-bite"]); put(m, 1, CHICK, 0); pass(m); finishTurn(m); assert.strictEqual(m.sides[1].score, 2); },
  "foe-ambush"() { const m = table([], ["foe-ambush"]); pass(m); m.sides[1].energy = 9; play(m, "cafe-m2", {}, 1); assert.strictEqual(movesLeft(m, last(m)), 1); },
  "foe-walls"() { const m = table([], ["foe-walls"]), foe = put(m, 1, CHICK, 0); assert.strictEqual(powerOf(m, foe), 3); pass(m); assert.strictEqual(powerOf(m, foe), 2); },
  "foe-spores"() { const m = table([], ["foe-spores"]), mine = put(m, 0, "cafe-m5"); put(m, 1, CHICK, DOCK, { damage: 1 }); play(m, "cindra-rain"); assert.strictEqual(mine.damage, 1); },
  "foe-plates"() { const m = table([], ["foe-plates"]); pass(m); m.sides[1].energy = 9; play(m, "cafe-m2", {}, 1); assert.strictEqual(last(m).armor, 1); },
  "foe-feast"() { const m = table([], ["foe-feast"]), foe = put(m, 1, "cafe-m5"); put(m, 0, CHICK, DOCK, { damage: 2 }); play(m, "vitrix-charts"); assert.strictEqual(foe.bonus, 1); },
  "foe-battery"() { const m = table([], ["foe-battery"]); pass(m); assert.strictEqual(m.sides[1].energy, 4); },
  "foe-far"() { const m = table([], ["foe-far"]), foe = put(m, 1, CHICK), mine = put(m, 0, CHICK); assert.deepStrictEqual([powerOf(m, foe), powerOf(m, mine)], [3, 2]); },
  "foe-strong"() { const m = table([], ["foe-far", "foe-strong"]), foe = put(m, 1, CHICK), mine = put(m, 0, CHICK); assert.deepStrictEqual([powerOf(m, foe), powerOf(m, mine)], [4, 2], "also on the Far Moon"); },
  "foe-tide"() { const m = table([], ["foe-tide"]), weak = put(m, 0, CHICK, 0), strong = put(m, 0, "cafe-m5", 1); pass(m); assert.deepStrictEqual([weak.zone, strong.zone], [DOCK, 1]); },
};
/** Charms that only matter between fights. */
const ON_THE_WAY = ["jar", "purse", "plaster", "loupe", "lantern", "lamp-magpie", "spirit-pearls", "spirit-bargain", "spirit-quiet"];

describe("charms", () => {
  for (const [id, prove] of Object.entries(PROOFS)) { it(`${CHARMS[id].name} does what it says`, prove); }

  it("has a proof, a name of its own and a proper text for every charm", () => {
    assert.deepStrictEqual(Object.keys(CHARMS).filter((id) => !PROOFS[id] && !ON_THE_WAY.includes(id)), []);
    const all = Object.values(CHARMS);
    assert.strictEqual(new Set(all.map(({ name }) => name)).size, all.length);
    for (const { id, text, rarity } of all) {
      assert.ok(text.endsWith("."), id);
      for (const [, keyword] of text.matchAll(/\{(\w+)/g)) { assert.ok(keyword in KEYWORDS, `${id}: ${keyword}`); }
      assert.strictEqual(id.startsWith("foe-"), rarity === "foe", id);
      assert.strictEqual(id.startsWith("spirit-"), rarity === "spirit", id);
    }
    assert.ok(charmsOf("common").length >= 12 && charmsOf("uncommon").length >= 8 && charmsOf("boss").length >= 7);
  });

  it("wins at the goal of each side, with a capture or by holding both moons", () => {
    const match = table();
    match.sides[0].goal = 3;
    match.sides[1].goal = 30;
    Object.assign(match.sides[0], { score: 2 });
    Object.assign(match.sides[1], { score: 8 });
    assert.deepStrictEqual(match.sides.map(holdCap), [2, 29]);
    put(match, 0, CHICK, 0);
    put(match, 1, CHICK, 1);
    Object.assign(match.moons[0], { holder: 0, heldAtStart: 0 });
    finishTurn(match);
    assert.strictEqual(match.winner, -1, "holding one moon isn't enough");
    startTurn(match);
    finishTurn(match);
    assert.deepStrictEqual([match.winner, match.sides[1].score], [-1, 9], "8 points don't win for who needs 30");
    startTurn(match);
    assert.strictEqual(match.sides[0].score, 2);
    match.moons[0].heldAtStart = -1;
    finishTurn(match);
    assert.strictEqual(match.winner, 0);

    const doubled = table();
    doubled.sides[0].goal = 4;
    doubled.sides[0].score = 2;
    put(doubled, 0, CHICK, 0);
    put(doubled, 0, CHICK, 1);
    Object.assign(doubled.moons[0], { holder: 0, heldAtStart: 0 });
    Object.assign(doubled.moons[1], { holder: 0, heldAtStart: 0 });
    finishTurn(doubled);
    startTurn(doubled);
    finishTurn(doubled);
    startTurn(doubled);
    assert.deepStrictEqual([doubled.winner, doubled.sides[0].score], [0, 4], "holding both moons reaches a custom goal");
  });

  it("lets the dark take more Light every round, until it's gone", () => {
    const match = fresh();
    Object.assign(match, { dark: 10, round: 10 });
    match.sides[1].goal = 6;
    const taken: number[] = [];
    while (match.winner === -1) {
      for (const event of startTurn(match)) { if (event.type === "dark") { taken.push(event.amount); } }
      if (match.winner === -1) { finishTurn(match); }
    }
    assert.deepStrictEqual([taken, match.winner, match.sides[1].score], [[1, 2, 3], 1, 6]);
  });

  it("polishes cards: a monster gets Power, a Trick costs less, and only for who did it", () => {
    const match = table();
    match.sides[0].polished = [CHICK, "vitrix-slip", "vitrix-charts"];
    assert.deepStrictEqual([powerOf(match, put(match, 0, CHICK)), powerOf(match, put(match, 1, CHICK))], [3, 2]);
    assert.deepStrictEqual([0, 1].map((seat) => costOf(match, seat, CARDS["vitrix-slip"])), [1, 2]);
    assert.strictEqual(costOf(match, 0, CARDS["vitrix-charts"]), 1, "never for nothing");
  });

  it("takes 1 Power off polished Tricks and Gear, down to none", () => {
    const match = table(), [mine] = match.sides, turtle = put(match, 0, "vitrix-turtle");
    Object.assign(mine, { energies: Array(12).fill("cindra-e1"), pile: [], polished: ["vitrix-charts", "cindra-furnace", "vitrix-turtle"] });
    assert.strictEqual(whyNotCard(match, 0, "vitrix-charts"), null, "needs no Vitrix planet anymore");
    assert.deepStrictEqual(priceOf(match, 0, CARDS["vitrix-charts"]), { cost: 1, recycle: undefined });
    assert.deepStrictEqual(priceOf(match, 1, CARDS["vitrix-charts"]), { cost: 1, recycle: { vitrix: 1 } }, "the enemy pays it all");
    assert.deepStrictEqual(priceOf(match, 0, CARDS["vitrix-turtle"]).recycle, { vitrix: 1 }, "monsters pay as before");
    assert.deepStrictEqual(CARDS["vitrix-charts"].recycle, { vitrix: 1 }, "the printed card stays as it is");

    const cast = (card: string) => { const id = match.nextId++; mine.hand.push({ id, card }); act(match, 0, { type: "play", card: id }); };
    cast("vitrix-charts");
    assert.strictEqual(turtle.shielded, false, "nothing was recycled");
    assert.deepStrictEqual(priceOf(match, 0, CARDS["cindra-furnace"]), { cost: 3, recycle: { cindra: 1 } });
    const before = mine.energy;
    cast("cindra-furnace");
    assert.deepStrictEqual([before - mine.energy, mine.pile.length, turtle.shielded], [3, 1, true]);
  });

  it("lets bots play with any charms to the end, without looking into the player's hand", function () {
    this.timeout(60_000);
    const mine = [...charmsOf("common"), ...charmsOf("uncommon"), ...charmsOf("boss")], theirs = charmsOf("foe");
    for (let n = 0; n < 24; n++) {
      const pairs = [[PLANET_IDS[n % 4], PLANET_IDS[(n + 1) % 4]], [PLANET_IDS[(n + 2) % 4], PLANET_IDS[(n + 3) % 4]]];
      const decks = pairs.map((pair) => buildDeck(pair, Math.random));
      const match = createMatch(pairs, decks, 0, decks.map((deck) => autoEnergy(deck, {})));
      const some = (ids: string[]) => ids.filter(() => Math.random() < 0.3);
      match.sides[0].charms = some(mine);
      match.sides[1].charms = some(theirs);
      match.sides[1].goal = 30;
      match.dark = 10;
      while (match.winner === -1) { startTurn(match); if (match.winner === -1) { playTurn(match); } }
      assert.ok(match.round < 20);
    }
  });

  it("doesn't use up a charm while the bot only thinks", () => {
    const match = table(["whistle"]);
    match.sides[0].hand = [{ id: 900, card: "cafe-m2" }];
    nextAction(match, 0);
    assert.deepStrictEqual(match.sides[0].fired, []);
    put(match, 1, CHICK, 0);
    const mine = put(match, 0, "cafe-m5");
    move(match, mine.id, 0);
    passThrough(match);
    clash(match, 0);
  });
});
