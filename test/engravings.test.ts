import assert from "assert";
import { playTurn } from "../src/shared/bot.js";
import { CARDS, KEYWORDS, PLANET_IDS } from "../src/shared/cards.js";
import { CHARMS } from "../src/shared/charms.js";
import { DECK_MAX, buildDeck } from "../src/shared/collection.js";
import { ENGRAVINGS, canEngrave, engravingsFor, engravingText, isMark, markOf } from "../src/shared/engravings.js";
import { chance } from "../src/shared/night.js";
import { DOCK, act, costOf, createMatch, powerOf, priceOf, startTurn, whyNot, type Match } from "../src/shared/rules.js";
import { leaning, themesOf } from "../src/shared/themes.js";

const HOUND = "cafe-m3", FILL = "cafe-m6";
/** Seat 0's turn, with these engravings, empty hands and plenty of energy. */
function table(...marks: string[]): Match {
  const match = createMatch([["cindra", "vitrix"], ["mosshara", "nocthra"]], [Array(12).fill(FILL), Array(12).fill(FILL)], 0);
  match.sides[0].marks = marks;
  startTurn(match);
  for (const side of match.sides) { Object.assign(side, { energy: 20, hand: [] }); }
  return match;
}
function put(match: Match, owner: number, card: string, zone = DOCK, extra = {}) {
  const id = match.nextId++;
  match.monsters.push({ id, owner, card, zone, order: id, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, bounty: 0, quick: 0, look: "", ...extra });
  return match.monsters.at(-1);
}
function play(match: Match, card: string, aim: { monster?: number; moon?: number } = {}) {
  const id = match.nextId++;
  match.sides[0].hand.push({ id, card });
  for (const planet of PLANET_IDS) { if (CARDS[card].planet === planet) { Object.assign(match.sides[0], { energies: Array(12).fill(`${planet}-e1`), pile: [] }); } }
  assert.strictEqual(whyNot(match, 0, { type: "play", card: id, ...aim }), null);
  return act(match, 0, { type: "play", card: id, ...aim });
}
const marksIn = (events: { type: string }[]) => events.flatMap((event) => (event.type === "mark" ? [(event as unknown as { engraving: string }).engraving] : []));

describe("engravings", () => {
  const PROOFS: Record<string, () => void> = {
    polished() { const m = table(); m.sides[0].polished = [HOUND, "vitrix-slip"]; assert.strictEqual(powerOf(m, put(m, 0, HOUND)), CARDS[HOUND].power + 1); assert.strictEqual(costOf(m, 0, CARDS["vitrix-slip"]), 1); },
    keen() {
      const m = table(`${HOUND} keen`), mine = put(m, 0, HOUND), other = put(m, 0, "cafe-m2");
      put(m, 1, "cafe-m5", 0);
      const events = act(m, 0, { type: "move", monster: mine.id, to: 0 });
      act(m, 0, { type: "move", monster: other.id, to: 0 });
      assert.deepStrictEqual([mine.surge, other.surge, marksIn(events)], [2, 0, ["keen"]]);
      const calm = put(m, 0, HOUND);
      m.showdown = null;
      act(m, 0, { type: "move", monster: calm.id, to: 1 });
      assert.strictEqual(calm.surge, 0, "nobody's there to attack");
    },
    sturdy() { const m = table(`${HOUND} sturdy`); play(m, HOUND); assert.strictEqual(m.monsters[0].armor, 2); play(m, "cafe-m5"); assert.strictEqual(m.monsters[1].armor, 0); },
    loyal() {
      const m = table(`${HOUND} loyal`);
      for (let i = 0; i < 2; i++) { put(m, 0, HOUND, DOCK, { damage: 9 }); }
      play(m, "cafe-m5");
      assert.deepStrictEqual([m.sides[0].hand.map(({ card }) => card), m.monsters.map(({ card }) => card)], [[HOUND], ["cafe-m5"]], "only the first one comes back");
      assert.deepStrictEqual([m.sides[0].marks, m.sides[0].lost], [[], HOUND]);
    },
    hungry() {
      const m = table(`${HOUND} hungry`);
      m.sides[1].goal = 3;
      for (const score of [1, 2, 2]) { play(m, HOUND); assert.strictEqual(m.sides[1].score, score, "never the last Light"); }
      assert.strictEqual(powerOf(m, put(m, 0, HOUND)), CARDS[HOUND].power + 3);
      assert.strictEqual(m.winner, -1);
    },
    bright() { for (const card of [HOUND, "cindra-furnace", "cindra-rain"]) { const m = table(`${card} bright`); put(m, 1, FILL); play(m, card); assert.strictEqual(m.sides[0].hand.length, 1, card); } },
    echoing() {
      const m = table("cindra-fry echoing"), foe = put(m, 1, FILL), start = foe.damage;
      play(m, "cindra-fry", { monster: foe.id });
      const once = CARDS["cindra-fry"] && foe.damage - start;
      play(m, "cindra-fry", { monster: foe.id });
      assert.deepStrictEqual([once, foe.damage - start], [2, 3], "twice, then as always");
      const loud = table("cindra-fry echoing");
      loud.sides[0].echo = true;
      play(loud, "cindra-fry", { monster: put(loud, 1, FILL).id });
      assert.deepStrictEqual(loud.sides[0].marks, ["cindra-fry echoing"], "it would have happened twice anyway");
    },
    borrowed() {
      const m = table("cindra-furnace borrowed"), card = CARDS["cindra-furnace"], before = m.sides[0].energy;
      assert.deepStrictEqual(priceOf(m, 0, card), { cost: card.cost - 2, recycle: card.recycle });
      play(m, card.id);
      assert.deepStrictEqual([before - m.sides[0].energy, m.sides[1].score], [card.cost - 2, 1]);
    },
  };
  for (const [id, prove] of Object.entries(PROOFS)) { it(`${ENGRAVINGS[id].name} does what it says`, prove); }

  it("has a proof and a proper text for each, and something for every card of a run", () => {
    assert.deepStrictEqual(Object.keys(ENGRAVINGS), Object.keys(PROOFS));
    for (const { id, text, other = "" } of Object.values(ENGRAVINGS)) {
      assert.ok(text.endsWith("."), id);
      for (const [, keyword] of `${text}${other}`.matchAll(/\{(\w+)/g)) { assert.ok(keyword in KEYWORDS, `${id}: ${keyword}`); }
    }
    for (const card of Object.values(CARDS).filter(({ type }) => type !== "energy")) {
      const fits = engravingsFor(card.id);
      assert.ok(fits.includes("bright") && (card.type !== "monster" || fits.length >= 5), card.id);
      for (const id of fits) { assert.ok(engravingText(id, card.id) && isMark(`${card.id} ${id}`), `${card.id} ${id}`); }
    }
    assert.ok(!engravingsFor("cafe-t1").includes("polished"), "1 energy and no Power can't get cheaper");
    assert.ok(isMark("cafe-m3 echoing"), "a run that was saved goes on when a card has changed and it doesn't fit any more");
    assert.ok(!isMark("cafe-m3 shiny") && !isMark("nobody keen") && !isMark("cafe-m3"));
  });

  it("goes on a card once, and also counts for its other pictures", () => {
    const who = { polished: ["cafe-m2"], marks: [`${HOUND} keen`] };
    assert.deepStrictEqual([markOf(who, "cafe-m2"), markOf(who, HOUND), markOf(who, "cafe-m5")], ["polished", "keen", ""]);
    assert.deepStrictEqual(["cafe-m2", HOUND, "cafe-m5"].map((card) => canEngrave(who, card)), [false, false, true]);
    const { id, altOf } = Object.values(CARDS).find((card) => card.altOf && card.type === "monster");
    assert.strictEqual(markOf({ polished: [], marks: [`${altOf} loyal`] }, id), "loyal");
  });

  it("plays whole fights with everything engraved, and the bot's trials don't use anything up", () => {
    const ids = Object.keys(ENGRAVINGS), some = Object.values(CHARMS).filter(({ rarity }) => rarity === "common" || rarity === "uncommon").map(({ id }) => id);
    const random = chance(7, "engraved");
    for (let n = 0; n < 12; n++) {
      const decks = [buildDeck(["cindra", "vitrix"], random), buildDeck(["mosshara", "nocthra"], random)];
      const match = createMatch([["cindra", "vitrix"], ["mosshara", "nocthra"]], decks, n % 2);
      const marks = [...new Set(decks[0])].flatMap((card, i) => { const id = ids[1 + ((i + n) % 7)]; return engravingsFor(card).includes(id) && !CARDS[card].altOf ? [`${card} ${id}`] : []; });
      Object.assign(match.sides[0], { marks, charms: some });
      assert.ok(marks.length > 5 && decks[0].length <= DECK_MAX);
      for (let turn = 0; match.winner === -1 && turn < 60; turn++) {
        startTurn(match);
        if (match.winner === -1) { playTurn(match); }
        assert.ok(match.monsters.every((m) => !("weakened" in m)), "nobody is told about it");
      }
      assert.ok(match.sides[0].marks.every((mark) => marks.includes(mark)));
      assert.ok(marks.filter((mark) => !match.sides[0].marks.includes(mark)).every((mark) => /loyal|echoing/.test(mark)));
    }
  });
});

describe("themes", () => {
  it("knows what a card goes with", () => {
    assert.deepStrictEqual(themesOf("cindra-furnace"), ["gear"]);
    assert.deepStrictEqual(themesOf("nocthra-dim"), ["weaken", "tricks"]);
    assert.deepStrictEqual(themesOf("vitrix-m2"), ["move"], "Drift");
    assert.deepStrictEqual(themesOf("mosshara-m2"), ["grow"], "Grow");
  });
  it("needs a few cards or charms before a deck leans anywhere, and charms count more", () => {
    assert.strictEqual(leaning([HOUND, "cindra-furnace", "cindra-g"], []), null);
    assert.strictEqual(leaning(["cindra-furnace", "cindra-g", "vitrix-g"], []), "gear");
    assert.strictEqual(leaning(["nocthra-dim"], ["mask"]), "weaken");
    assert.strictEqual(leaning(["cindra-furnace", "cindra-g", "vitrix-g"], ["mask", "poison"]), "weaken");
  });
});
