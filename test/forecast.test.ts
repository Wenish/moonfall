import assert from "assert";
import { nextAction } from "../src/shared/bot.js";
import { starterDeck } from "../src/shared/collection.js";
import { forecastAction, forecastChain, forecastClash, forecastEnd, forecastReach, publicMatch } from "../src/shared/forecast.js";
import { RecapRecorder, readRecap, writeRecap } from "../src/shared/recap.js";
import {
  DOCK, act, activeSeat, clash, createMatch, finishTurn, startTurn, whyNot,
  type Action, type GameEvent, type Match,
} from "../src/shared/rules.js";

function table(): Match {
  const match = createMatch([["cindra", "vitrix"], ["mosshara", "nocthra"]], [[], []], 0);
  startTurn(match);
  match.sides[0].energy = 20;
  match.sides[1].energy = 20;
  return match;
}

function put(match: Match, owner: number, card: string, zone: number, extra: Record<string, any> = {}) {
  const id = match.nextId++;
  match.monsters.push({
    id, owner, card, zone, order: id, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, bounty: 0, quick: 0, look: "", ...extra,
  });
  return id;
}

function give(match: Match, seat: number, card: string) {
  const id = match.nextId++;
  match.sides[seat].hand.push({ id, card });
  return id;
}

const copy = (match: Match): Match => structuredClone(match);

/** The match as the client puts it together. */
function asClient(match: Match, seat: number): Match {
  const seen = copy(match);
  seen.nextId = 0;
  seen.sides.forEach((side, i) => {
    side.deck = side.deck.map(() => "");
    if (i !== seat) { side.hand = side.hand.map(({ id }) => ({ id, card: "" })); side.looking = []; }
    side.looks = {};
    side.fired = [];
  });
  if (seen.showdown) {
    seen.showdown.chain = seen.showdown.chain.map((item) => ({ ...item, monster: item.monster ?? -1, moon: item.moon ?? -1, gear: item.gear ?? -1, crew: -1 }));
  }
  return seen;
}

describe("forecast", () => {
  it("copies the match and hides what the viewer can't know", () => {
    const match = createMatch([["cindra", "vitrix"], ["mosshara", "nocthra"]], [Array(12).fill("cindra-m1"), Array(12).fill("mosshara-m2")], 0, undefined, [{ "cindra-m1": ["3/1"] }, {}]);
    put(match, 0, "cindra-m1", DOCK);
    match.sides[1].looking = [{ id: 99, card: "mosshara-m2", look: "9g/2" }];
    const seen = publicMatch(match, 0);
    assert.deepStrictEqual(seen.sides[0].hand, match.sides[0].hand);
    assert.strictEqual(seen.sides[1].hand.length, match.sides[1].hand.length);
    assert.ok(seen.sides[1].hand.every((c) => c.card === "?" && c.look === undefined));
    assert.ok(seen.sides[1].looking.every((c) => c.card === "?"));
    for (const side of seen.sides) {
      assert.ok(side.deck.length > 0 && side.deck.every((c) => c === "?"));
      assert.deepStrictEqual(side.looks, {});
    }
    assert.deepStrictEqual(seen.sides[0].pile, [...match.sides[0].pile].sort((a, b) => a - b));
    assert.ok(seen.nextId > 99);
    seen.monsters[0].damage = 1;
    seen.sides[0].hand[0].card = "vitrix-m1";
    seen.moons[0].holder = 1;
    assert.strictEqual(match.monsters[0].damage, 0);
    assert.strictEqual(match.sides[0].hand[0].card, "cindra-m1");
    assert.strictEqual(match.moons[0].holder, -1);
    assert.ok(publicMatch(match, -1).sides.every((side) => side.hand.every((c) => c.card === "?")));
  });

  it("foresees a clash without changing the match", () => {
    const match = table();
    assert.strictEqual(forecastClash(match, 0), null);
    const big = put(match, 0, "mosshara-m4", DOCK);
    const small = put(match, 1, "mosshara-m2", 1);
    const move: Action = { type: "move", monster: big, to: 1 };
    const kept = copy(match);
    const expected = { moon: 1, holder: 0, power: [5, 3], fallen: [small], changes: [{ id: big, by: 0, damage: 3 }], standoff: false };
    assert.deepStrictEqual(forecastAction(match, 0, move), expected);
    assert.deepStrictEqual(match, kept);
    act(match, 0, move);
    const during = copy(match);
    assert.deepStrictEqual(forecastClash(match, 1), expected);
    assert.deepStrictEqual(forecastClash(asClient(match, 0), 0), expected);
    assert.deepStrictEqual(match, during);
  });

  it("resolves Tricks on the chain before the clash", () => {
    const match = table();
    const mine = put(match, 0, "cindra-m2", DOCK);
    const theirs = put(match, 1, "mosshara-m4", 0);
    act(match, 0, { type: "move", monster: mine, to: 0 });
    assert.strictEqual(forecastClash(match, 0).holder, 1);
    const trick: Action = { type: "play", card: give(match, 0, "cindra-t2"), monster: theirs };
    const foreseen = forecastAction(asClient(match, 0), 0, trick);
    assert.deepStrictEqual(foreseen.fallen.sort(), [mine, theirs].sort(), "3 damage and 3 Power beat 5");
    assert.strictEqual(foreseen.holder, -1);
    act(match, 0, trick);
    assert.deepStrictEqual(forecastClash(asClient(match, 1), 1), forecastClash(match, 1));
    const boost: Action = { type: "play", card: give(match, 1, "mosshara-t2"), monster: theirs };
    const saved = forecastAction(asClient(match, 1), 1, boost);
    assert.strictEqual(saved.holder, 1);
    assert.deepStrictEqual(saved.power, [3, 7]);
  });

  it("tells a standoff and what is done outside showdowns", () => {
    const match = table();
    const mine = put(match, 0, "cindra-m2", DOCK, { shielded: true });
    const theirs = put(match, 1, "mosshara-m2", 0, { shielded: true });
    const clashSeen = forecastAction(match, 0, { type: "move", monster: mine, to: 0 });
    assert.strictEqual(clashSeen.standoff, true);
    assert.strictEqual(clashSeen.holder, 1);
    const surge = forecastAction(match, 0, { type: "play", card: give(match, 0, "cindra-heat"), monster: mine });
    assert.deepStrictEqual(surge.changes, [{ id: mine, by: 5, damage: 0 }]);
    match.monsters.find((m) => m.id === theirs).shielded = false;
    const hit = forecastAction(match, 0, { type: "play", card: give(match, 0, "cindra-t2"), monster: theirs });
    assert.deepStrictEqual([hit.moon, hit.holder, hit.fallen], [0, -1, [theirs]]);
  });

  it("arrives new attacks after earlier arrivals on the client's match", () => {
    const match = table();
    const first = put(match, 0, "cindra-m2", 0);
    const second = put(match, 0, "cindra-m2", DOCK);
    put(match, 1, "mosshara-m2", 0);
    match.showdown = { moon: 0, focus: 0, priority: 0, passes: 0, opening: true, done: false, passed: 0, chain: [] };
    const move: Action = { type: "move", monster: second, to: 0 };
    assert.deepStrictEqual(forecastAction(asClient(match, 0), 0, move), forecastAction(match, 0, move));
    assert.deepStrictEqual(forecastAction(asClient(match, 0), 0, move).fallen[0], first);
  });

  it("plays out co-op showdowns", () => {
    const match = table();
    const partner = createMatch([["cindra", "vitrix"], ["mosshara", "nocthra"]], [[], []], 0).sides[0];
    partner.energy = 20;
    match.partner = partner;
    const mine = put(match, 0, "cindra-m2", DOCK);
    const theirs = put(match, 1, "mosshara-m2", 0);
    act(match, 0, { type: "move", monster: mine, to: 0 }, 0);
    const card = match.nextId++;
    partner.hand.push({ id: card, card: "cindra-heat" });
    assert.deepStrictEqual(publicMatch(match, 0).partner.hand, [{ id: card, card: "?" }]);
    const seen = forecastAction(match, 0, { type: "play", card, monster: mine }, 1);
    assert.strictEqual(seen.holder, 0);
    assert.deepStrictEqual(seen.fallen, [theirs]);
    assert.ok(forecastAction(match, 0, { type: "pass" }, 1));
    act(match, 0, { type: "pass" }, 1);
    assert.ok(forecastClash(match, 0));
  });

  it("counts the points of ending the turn", () => {
    const match = table();
    put(match, 0, "cindra-m2", 0);
    put(match, 0, "cindra-m2", 1);
    assert.strictEqual(forecastEnd(match, 0), 2);
    assert.strictEqual(forecastEnd(match, 1), 0);
    match.sides[0].score = match.sides[0].goal - 1;
    assert.strictEqual(forecastEnd(match, 0), 1);
    assert.strictEqual(match.winner, -1);
  });

  describe("whom effects touch", () => {
    /** What the card itself did, without what others do because of it. */
    const touched = (events: GameEvent[]) => events.flatMap((e) => (e.type === "play" && e.touched) || []);
    const play = (match: Match, card: string, aim: { monster?: number; moon?: number } = {}): Action => ({ type: "play", card: give(match, 0, card), ...aim });

    it("names everyone an effect is about, and what it does to them", () => {
      const match = table();
      const weak = put(match, 1, "nocthra-m1", 0), strong = put(match, 1, "mosshara-m4", 0), bubble = put(match, 1, "mosshara-m4", 0, { shielded: true });
      const mine = put(match, 0, "cindra-m4", 1), docked = put(match, 1, "mosshara-m4", DOCK), tired = put(match, 0, "cindra-m4", DOCK, { tired: true });
      match.sides[0].energies = match.sides[0].energies.map((_, i) => `${["cindra", "vitrix", "mosshara", "nocthra"][i % 4]}-e1`);
      match.sides[0].pile = [];
      const cases: [Action, { id: number; what: string }[]][] = [
        [play(match, "cindra-t3", { moon: 0 }), [{ id: weak, what: "destroyed" }, { id: strong, what: "hurt" }, { id: bubble, what: "blocked" }]],
        [play(match, "vitrix-t2", { monster: strong }), [{ id: strong, what: "moved" }]],
        [play(match, "vitrix-zero"), [{ id: docked, what: "held" }]],
        [play(match, "nocthra-dim", { monster: strong }), [{ id: strong, what: "weaker" }]],
        [play(match, "mosshara-party"), [{ id: mine, what: "stronger" }, { id: tired, what: "stronger" }]],
        [play(match, "vitrix-t3", { monster: tired }), [{ id: tired, what: "ready" }]],
        [play(match, "vitrix-charts"), []],
      ];
      for (const [action, expected] of cases) {
        const kept = copy(match), seen = forecastReach(asClient(match, 0), 0, action);
        assert.deepStrictEqual(seen, expected, JSON.stringify(action));
        assert.deepStrictEqual(match, kept);
        assert.deepStrictEqual(touched(act(copy(match), 0, action)), expected);
      }
    });

    it("leaves out who is in Stealth when the strongest enemy is hit, and what others do because of it", () => {
      const match = table();
      put(match, 1, "cindra-ninja", DOCK);
      const open = put(match, 1, "nocthra-m1", DOCK), golem = put(match, 0, "cindra-m4", DOCK), there = put(match, 1, "mosshara-m4", 0);
      const attack = forecastReach(match, 0, { type: "move", monster: golem, to: 0 });
      assert.deepStrictEqual(attack, [{ id: there, what: "hurt" }], "its On Attack, not the clash");
      assert.ok(!forecastReach(match, 0, play(match, "vitrix-zero")).some(({ id }) => id === golem || id === there));
      assert.ok(forecastReach(match, 0, play(match, "vitrix-zero")).some(({ id }) => id === open));
    });

    it("tells in a showdown what each card on the chain will do", () => {
      const match = table();
      const mine = put(match, 0, "mosshara-m4", DOCK), theirs = put(match, 1, "mosshara-m4", 0);
      act(match, 0, { type: "move", monster: mine, to: 0 });
      const shot = play(match, "cindra-t2", { monster: theirs });
      assert.deepStrictEqual(forecastReach(match, 0, shot), [{ id: theirs, what: "hurt" }], "only the Trick");
      act(match, 0, shot);
      const boost: Action = { type: "play", card: give(match, 1, "mosshara-t2"), monster: theirs };
      act(match, 1, boost);
      const [first, second] = match.showdown.chain;
      for (const viewer of [0, 1, -1]) {
        assert.deepStrictEqual([...forecastChain(asClient(match, viewer), viewer)], [[second.id, [{ id: theirs, what: "stronger" }]], [first.id, [{ id: theirs, what: "hurt" }]]]);
      }
      assert.deepStrictEqual(forecastReach(match, 0, { type: "play", card: 404 }), []);
      assert.strictEqual(forecastChain(null, 0).size, 0);
    });

    it("doesn't tell how a Gamble goes", () => {
      const match = table();
      match.sides[0].deck = Array(9).fill("cindra-m1");
      put(match, 1, "mosshara-m4", DOCK);
      match.sides[0].energies = match.sides[0].energies.map(() => "nocthra-e1");
      match.sides[0].pile = [];
      const gamble = play(match, "nocthra-deadman"), sure = forecastReach(asClient(match, 0), 0, gamble), played = act(match, 0, gamble);
      assert.strictEqual(match.bets.length, 1);
      assert.deepStrictEqual(sure, touched(played), "only what's sure");
    });
  });

  it("returns nothing instead of failing", () => {
    const match = table();
    assert.strictEqual(forecastAction(match, 0, { type: "play", card: 404 }), null);
    const broken = copy(match);
    broken.monsters = [{ id: 1, owner: 0, card: "nope", zone: 0 } as any];
    broken.showdown = { moon: 0, focus: 0, priority: 0, passes: 0, opening: true, done: true, passed: 0, chain: [] };
    assert.strictEqual(forecastClash(broken, 0), null);
    assert.strictEqual(forecastEnd(broken, 0), 0);
    assert.strictEqual(forecastClash(null, 0), null);
  });

  it("foresees every action of a whole match from the client's side", () => {
    const deck = starterDeck(["cindra", "vitrix"]);
    const other = starterDeck(["mosshara", "nocthra"]);
    const match = createMatch([["cindra", "vitrix"], ["mosshara", "nocthra"]], [[...deck], [...other]], 0);
    startTurn(match);
    let steps = 0;
    while (match.winner === -1 && steps++ < 600) {
      if (match.showdown?.done) { clash(match, match.showdown.moon); continue; }
      const seat = activeSeat(match);
      const action = nextAction(match, seat);
      if (!action) {
        const gain = forecastEnd(asClient(match, seat), seat), had = match.sides[seat].score;
        finishTurn(match);
        assert.strictEqual(match.sides[seat].score - had, gain);
        if (match.winner === -1) { startTurn(match); }
        continue;
      }
      assert.strictEqual(whyNot(match, seat, action), null);
      const seen = forecastAction(asClient(match, seat), seat, action);
      assert.ok(seen, JSON.stringify(action));
      if (match.showdown) { assert.ok(forecastClash(asClient(match, seat), seat)); }
      const reach = forecastReach(asClient(match, seat), seat, action), there = match.monsters.map((m) => m.id), fights = match.showdown !== null;
      const own = act(match, seat, action).find((e) => e.type === "play" || e.type === "activate");
      // for what happens at once, it's what the rules then say
      if (!fights && own && "touched" in own) { for (const { id } of own.touched ?? []) { assert.ok(!there.includes(id) || reach.some((touch) => touch.id === id), JSON.stringify(action)); } }
    }
    assert.notStrictEqual(match.winner, -1);
  });
});

describe("recap", () => {
  function step(recap: RecapRecorder, match: Match, events: GameEvent[]) { recap.observe(match, events); }

  it("remembers showdowns, defeats, captures and the strongest monsters", () => {
    const match = table();
    const recap = new RecapRecorder(match);
    const big = put(match, 0, "mosshara-m4", DOCK, { look: "9g/2" });
    put(match, 1, "mosshara-m2", 0);
    const own = put(match, 1, "cindra-m1", DOCK);
    step(recap, match, []);
    step(recap, match, act(match, 0, { type: "play", card: give(match, 0, "cindra-heat"), monster: big }));
    step(recap, match, act(match, 0, { type: "move", monster: big, to: 0 }));
    step(recap, match, act(match, 0, { type: "pass" }));
    step(recap, match, act(match, 1, { type: "pass" }));
    step(recap, match, [{ type: "clash", moon: 0 }]);
    step(recap, match, clash(match, 0));
    step(recap, match, finishTurn(match));
    step(recap, match, startTurn(match));
    match.sides[1].energy = 20;
    step(recap, match, act(match, 1, { type: "play", card: give(match, 1, "nocthra-roast"), monster: own }));
    step(recap, match, finishTurn(match));
    const result = recap.result(match);
    assert.deepStrictEqual(result.sides[0], { captures: 1, showdowns: 1, defeated: 1, best: { card: "mosshara-m4", look: "9g/2", power: 10 } });
    assert.deepStrictEqual(result.sides[1], { captures: 0, showdowns: 0, defeated: 0, best: { card: "mosshara-m2", look: "", power: 3 } });
    assert.deepStrictEqual(result.rounds[0], [1, 0]);
    assert.strictEqual(result.rounds.length, match.round);
    assert.strictEqual(result.comeback, null);
    assert.deepStrictEqual(recap.result(match), result, "reading it twice counts once");
  });

  it("credits clashes seen without their event, and takes an earlier state", () => {
    const match = table();
    const a = put(match, 0, "cindra-m2", DOCK);
    put(match, 1, "mosshara-m2", 0);
    const recap = new RecapRecorder(match);
    recap.observe(match, act(match, 0, { type: "move", monster: a, to: 0 }));
    recap.observe(match, act(match, 0, { type: "pass" }));
    recap.observe(match, act(match, 1, { type: "pass" }));
    const was = match.monsters.map((m) => ({ ...m }));
    recap.observe(match, clash(match, 0), was);
    const { sides } = recap.result(match);
    assert.deepStrictEqual(sides.map((s) => [s.defeated, s.showdowns]), [[1, 0], [1, 0]]);
  });

  it("names a comeback and packs itself", () => {
    const match = table();
    const recap = new RecapRecorder(match);
    match.sides[1].score = 3;
    recap.observe(match, []);
    match.round = 4;
    match.sides[0].score = 8;
    match.winner = 0;
    const result = recap.result(match);
    assert.deepStrictEqual(result.comeback, { seat: 0, by: 3 });
    assert.strictEqual(result.rounds.length, 4);
    assert.deepStrictEqual(result.rounds.at(-1), [8, 3]);
    assert.deepStrictEqual(readRecap(writeRecap(result)), result);
    assert.strictEqual(readRecap("nope"), null);
    assert.strictEqual(readRecap("{}"), null);
  });
});
