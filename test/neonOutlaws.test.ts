import assert from "assert";
import type { CafeRoom } from "../src/rooms/CafeRoom.js";
import { nextAction, playTurn, type BotStyle } from "../src/shared/bot.js";
import { CARDS, CENTURIES, PLANET_IDS, TRIGGERS, effectText, explain, isDockGear, isEquipment, keywordName, type PlanetId, type Rarity } from "../src/shared/cards.js";
import { COPIES, autoEnergy, copiesOf } from "../src/shared/collection.js";
import { MOONS, MOON_SLOTS, PLANET_PILE } from "../src/shared/constants.js";
import { forecastAction, forecastClash } from "../src/shared/forecast.js";
import { chance, shuffled } from "../src/shared/night.js";
import {
  DOCK, act, activeSeat, at, clash, createMatch, finishTurn, gearUsesOf, gearsOn, mayRespond, movesLeft, other, passThrough, powerOf, quickdrawOf, startTurn, usesOf, whyNot,
  type Action, type GameEvent, type Match,
} from "../src/shared/rules.js";
import { colyseus, until } from "./server.js";

/** The 8th century. What each card and keyword should do is in Documentation/Expansions/NeonOutlaws/CARDS.md. */
describe("Neon Outlaws", () => {
  const SET = Object.values(CARDS).filter(({ century }) => century === 8);
  /** Cards that win a Gamble 3 and a Gamble 4, and that lose both. */
  const WIN = "cafe-m6", LOSE = "cindra-m1";
  let match: Match;

  /** Seat 0's turn. Both sides have one color, all its planets and lots of energy. */
  function table(mine: PlanetId = "cindra", theirs: PlanetId = "nocthra") {
    match = createMatch([[mine, mine], [theirs, theirs]], [Array(12).fill(LOSE), Array(12).fill(LOSE)], 0);
    startTurn(match);
    rich();
  }
  const rich = () => {
    for (const side of match.sides) {
      side.pile = [];
      side.energy = 30;
      side.hand = [];
    }
  };
  const put = (owner: number, card: string, zone: number, extra: Record<string, any> = {}) => {
    const id = match.nextId++;
    const { gear, ...rest } = extra;
    match.monsters.push({
      id, owner, card, zone, order: id, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0,
      pinned: false, acts: 0, bounty: 0, quick: 0, look: "", ...rest,
    });
    for (const one of [gear ?? []].flat()) { match.gears.push({ id: match.nextId++, owner, card: one, on: id, acts: 0, look: "" }); }
    return id;
  };
  const find = (id: number) => match.monsters.find((m) => m.id === id);
  const alive = (id: number) => find(id) !== undefined;
  const power = (id: number) => powerOf(match, find(id));
  type Target = { monster?: number; moon?: number };
  const hold = (seat: number, card: string) => {
    const id = match.nextId++;
    afford(seat, card);
    match.sides[seat].hand.push({ id, card });
    return id;
  };
  let events: GameEvent[] = [];
  /** Gives a side energy cards of this card's color. */
  const afford = (seat: number, card: string) => {
    if (CARDS[card].planet) { match.sides[seat].energies = Array(PLANET_PILE).fill(`${CARDS[card].planet}-e1`); }
  };
  /** Whoever's move it is plays it. Returns the new monster's id, if it is one. */
  const play = (card: string, target: Target = {}) => {
    const seat = activeSeat(match), action = { type: "play" as const, card: hold(seat, card), ...target };
    assert.strictEqual(whyNot(match, seat, action), null, card);
    events = act(match, seat, action);
    return events.find((e) => e.type === "play")?.monster;
  };
  const refused = (card: string, target: Target = {}) => {
    const seat = activeSeat(match), id = hold(seat, card), reason = whyNot(match, seat, { type: "play", card: id, ...target });
    match.sides[seat].hand = match.sides[seat].hand.filter((c) => c.id !== id);
    return reason ?? "";
  };
  /** An Action of a monster, or of the Gear it wears. */
  const usage = (monster: number, target?: number, gear = false): Action => {
    const card = gear ? gearsOn(match, find(monster))[0].card : find(monster).card;
    afford(activeSeat(match), card);
    return gear ? { type: "activate", gear: gearsOn(match, find(monster))[0].id, target } : { type: "activate", monster, target };
  };
  const use = (monster: number, target?: number, gear = false) => {
    const action = usage(monster, target, gear);
    assert.strictEqual(whyNot(match, activeSeat(match), action), null);
    events = act(match, activeSeat(match), action);
  };
  const refuses = (monster: number, target?: number, gear = false) => whyNot(match, activeSeat(match), usage(monster, target, gear)) ?? "";
  const pass = () => { events = act(match, activeSeat(match), { type: "pass" }); };
  /** Lets everything on the chain happen, and keeps what it did. */
  const settle = () => {
    const all: GameEvent[] = [];
    while (match.showdown?.chain.length) { pass(); all.push(...events); }
    events = all;
  };
  const move = (id: number, to = 0) => {
    const action: Action = { type: "move", monster: id, to };
    assert.strictEqual(whyNot(match, match.turn, action), null);
    events = act(match, match.turn, action);
  };
  /** Lets the showdown end, clash included. */
  const fight = () => {
    while (match.showdown && !match.showdown.done) { pass(); }
    if (match.showdown) { events = clash(match, match.showdown.moon); }
  };
  const hand = (seat = 0) => match.sides[seat].hand.map(({ card }) => card);
  const docked = (seat = 0) => match.monsters.filter((m) => m.owner === seat && m.zone === DOCK).map(({ card }) => card);
  const said = (type: GameEvent["type"]) => events.filter((e) => e.type === type);
  /** The next cards of a side, the first on top. */
  const stack = (seat: number, ...cards: string[]) => { match.sides[seat].deck = [...cards].reverse(); };
  const next = () => {
    events = finishTurn(match);
    if (match.winner === -1) { events.push(...startTurn(match)); }
    rich();
  };
  const refuse = (reason: string, wanted: RegExp) => assert.match(reason, wanted);
  beforeEach(() => table());

  it("has 63 cards: 6 commons, 4 uncommons, 3 rares and 2 super rares for each planet, and 3 of the café's", () => {
    const rarities = (planet?: PlanetId) => (["common", "uncommon", "rare", "super"] as Rarity[]).map((rarity) => SET.filter((card) => card.planet === planet && card.rarity === rarity).length);
    assert.strictEqual(SET.length, 63);
    for (const planet of PLANET_IDS) { assert.deepStrictEqual(rarities(planet), [6, 4, 3, 2], planet); }
    assert.deepStrictEqual(rarities(), [0, 0, 2, 1]);
    assert.strictEqual(CENTURIES.find(({ id }) => id === 8).name, "Neon Outlaws");
    assert.strictEqual(SET.filter(({ type }) => type === "monster").length, 39);
    assert.strictEqual(new Set(SET.map(({ name }) => name)).size, 63);
  });

  it("costs energy like Power, and Power of its own color, but for the Wanted Drifter", () => {
    for (const { id, planet, type, cost, power, recycle, effect, action, abilities, rarity, flavor } of SET) {
      if (type === "monster") {
        assert.strictEqual(cost, id === "nocthra-drifter" ? power - 1 : power, id);
        assert.ok(effect || action || abilities, `${id} is more than numbers`);
      }
      assert.deepStrictEqual(Object.keys(recycle ?? {}), planet ? [planet] : [], id);
      assert.strictEqual(!!flavor, rarity === "super", `${id}: super rares have a title`);
    }
  });

  it("explains the new words, with and without a number", () => {
    assert.strictEqual(TRIGGERS.collecting.name, "On Bounty");
    assert.strictEqual(keywordName("quickdraw", 2), "Quickdraw 2");
    assert.match(effectText(CARDS["nocthra-sierra"].action.effect), /or Weaken 3 if it has a Bounty\.$/);
    for (const [id, names] of [["cindra-scarlett", ["Quickdraw 2", "On Kill"]], ["mosshara-cross", ["Bounty 1", "On Bounty", "Boost 1"]], ["nocthra-deadman", ["Gamble 4", "Weaken 2"]]] as const) {
      const told = explain(CARDS[id]).map(({ name }) => name);
      for (const name of names) { assert.ok(told.includes(name), `${id}: ${name}`); }
    }
  });

  // ------------------------------------------------------------------ keywords

  describe("Quickdraw", () => {
    it("shoots before the clash, so who falls deals nothing", () => {
      const gunner = put(0, "cindra-gunner", DOCK), rat = put(1, "nocthra-m1", 0, { damage: 1 });
      move(gunner);
      assert.strictEqual(find(rat).damage, 1, "not as it attacks");
      fight();
      assert.deepStrictEqual([alive(rat), find(gunner).damage], [false, 0]);
      assert.deepStrictEqual(said("draw"), [{ type: "draw", monster: gunner, target: rat, amount: 1 }]);
      assert.ok(events.findIndex((e) => e.type === "draw") < events.findIndex((e) => e.type === "damage"));
      assert.strictEqual(match.showdown, null);
    });

    it("happens on both sides at the same moment", () => {
      const mine = put(0, "cindra-gunner", DOCK, { quick: 2 }), theirs = put(1, "cindra-gunner", 0, { quick: 2 });
      move(mine);
      fight();
      assert.deepStrictEqual([alive(mine), alive(theirs)], [false, false], "3 damage each");
      assert.strictEqual(said("draw").length, 2);
    });

    it("picks the same strongest enemy for all, before any of them deals damage", () => {
      const one = put(0, "cindra-gunner", DOCK, { quick: 2 }), two = put(0, "cindra-gunner", DOCK, { quick: 2 }), big = put(1, "cindra-m2", 0), small = put(1, "nocthra-m1", 0);
      move(one);
      move(two);
      act(match, 0, { type: "pass" });
      act(match, 1, { type: "pass" });
      events = clash(match, 0);
      assert.deepStrictEqual(said("draw").map((e) => e.type === "draw" && e.target), [big, big]);
      assert.strictEqual(alive(small), false, "that one falls in the clash");
    });

    it("is stopped by Shield and Armor, and a dazed monster doesn't draw", () => {
      const jelly = put(1, "cafe-m6", 0, { shielded: true }), gunner = put(0, "cindra-gunner", DOCK, { quick: 4, bonus: 9, armor: 9 });
      move(gunner);
      fight();
      assert.strictEqual(find(jelly), undefined, "the Shield is used up by it, and 12 Power beat 7");
      assert.strictEqual(events.findIndex((e) => e.type === "block") < events.findIndex((e) => e.type === "damage"), true);
      table();
      const armored = put(1, "cafe-m6", 0, { armor: 3 }), late = put(0, "cindra-gunner", DOCK, { quick: 1 });
      move(late);
      fight();
      assert.strictEqual(find(armored).armor, 0, "2 by Quickdraw, and the rest in the clash");
      assert.strictEqual(find(armored).damage, 2);
      table();
      const asleep = put(0, "cindra-gunner", DOCK, { dazed: true }), enemy = put(1, "nocthra-m1", 0);
      move(asleep);
      fight();
      assert.deepStrictEqual([said("draw").length, find(enemy).damage], [0, 0]);
    });

    it("counts for On Kill, as part of the clash", () => {
      const akita = put(0, "cindra-akita", DOCK, { quick: 2 }), rat = put(1, "nocthra-m1", 0);
      move(akita);
      fight();
      assert.deepStrictEqual([alive(rat), hand().length, find(akita).damage], [false, 1, 0]);
    });

    it("adds up from the monster, all its Gear and Tricks, and what Tricks gave is gone after the turn", () => {
      const gunner = put(0, "cindra-gunner", DOCK, { gear: ["cindra-pistol", "cindra-peacemaker"] });
      assert.strictEqual(quickdrawOf(match, find(gunner)), 4);
      put(1, "cafe-m6", 0, { bonus: 9 });
      move(gunner);
      play("cindra-reload", { monster: gunner });
      pass();
      pass();
      assert.strictEqual(quickdrawOf(match, find(gunner)), 6);
      match.showdown = null;
      find(gunner).zone = DOCK;
      finishTurn(match);
      assert.strictEqual(quickdrawOf(match, find(gunner)), 4);
    });

    it("isn't set off by damage outside of clashes", () => {
      const gunner = put(0, "cindra-gunner", DOCK), foe = put(1, "cafe-m6", DOCK);
      play("cindra-duel", { monster: foe });
      assert.deepStrictEqual([said("draw").length, find(foe)?.damage], [0, 3]);
      assert.strictEqual(alive(gunner), false);
    });

    it("ends the clash if only one side is left, and lets those who are left fight if not", () => {
      const gunner = put(0, "cindra-gunner", DOCK, { quick: 2 }), front = put(1, "cindra-m2", 0), rest = put(1, "nocthra-m1", 0);
      move(gunner);
      fight();
      assert.deepStrictEqual([alive(front), alive(rest), alive(gunner)], [false, false, true], "2 damage came back instead of 5");
      assert.strictEqual(find(gunner).damage, 2);
    });

    it("is in the forecast, and what it stops isn't in the Power of the clash", () => {
      const gunner = put(0, "cindra-gunner", DOCK, { quick: 2 });
      put(1, "cindra-m2", 0);
      put(1, "nocthra-m1", 0);
      const plan = forecastAction(match, 0, { type: "move", monster: gunner, to: 0 });
      assert.deepStrictEqual([plan.holder, plan.power, plan.fallen.length], [0, [3, 2], 2]);
      move(gunner);
      assert.deepStrictEqual(forecastClash(match, 1).power, [3, 2]);
      assert.strictEqual(match.monsters.length, 3, "nothing happened yet");
    });
  });

  describe("Bounty", () => {
    it("adds up to 9 and pays the other player when its monster is destroyed, whoever did it", () => {
      const target = put(1, "nocthra-m2", DOCK, { bounty: 8 });
      stack(0, ...Array(15).fill(LOSE));
      play("nocthra-wanted", { monster: target });
      assert.strictEqual(find(target).bounty, 9);
      play("cindra-t2", { monster: target });
      assert.deepStrictEqual([alive(target), hand(0).length, hand(1).length], [false, 9, 0]);
      assert.deepStrictEqual(said("bounty"), [{ type: "bounty", seat: 0, monster: target, card: "nocthra-m2", amount: 9 }]);
      const own = put(0, "cindra-m1", DOCK, { bounty: 2 });
      const mine = hand(0).length;
      play("nocthra-roast", { monster: own });
      assert.deepStrictEqual([hand(0).length, hand(1).length], [mine + 3, 2], "Dark Roast draws 3, the enemy 2");
    });

    it("isn't paid for who is saved, sent away or put back in a hand by a Trick", () => {
      const saved = put(1, "nocthra-m1", 0, { bounty: 1, fate: 1 }), sent = put(1, "nocthra-m1", 1, { bounty: 1 }), returned = put(1, "nocthra-m1", DOCK, { bounty: 1, fate: 2 });
      play("cindra-t2", { monster: saved });
      assert.deepStrictEqual([find(saved).zone, find(saved).bounty], [DOCK, 1], "the mark stays with it");
      play("vitrix-t2", { monster: sent });
      assert.deepStrictEqual([find(sent).zone, find(sent).bounty], [DOCK, 1]);
      play("cindra-t2", { monster: returned });
      assert.deepStrictEqual([alive(returned), hand(1)], [false, ["nocthra-m1"]], "Return Ticket");
      assert.strictEqual(hand(0).length, 0);
      next();
      play("nocthra-m1");
      assert.strictEqual(match.monsters.at(-1).bounty, 0);
    });

    it("is gone when the monster changes sides", () => {
      const target = put(1, "nocthra-m1", DOCK, { bounty: 3 });
      play("nocthra-invite", { monster: target });
      assert.deepStrictEqual([find(target).owner, find(target).bounty], [0, 0]);
    });

    it("is paid after On Death and before On Loss, with the Gear off", () => {
      const kai = put(0, "mosshara-kai", DOCK), owl = put(1, "nocthra-m4", DOCK, { bounty: 1, gear: "nocthra-g", damage: 4 }), cat = put(1, "nocthra-cat", DOCK);
      const gear = match.gears[0];
      play("cindra-t2", { monster: owl });
      const order = events.flatMap((e) => (e.type === "trigger" ? [e.trigger] : e.type === "bounty" ? ["paid"] : []));
      assert.deepStrictEqual(order, ["destroyed", "paid", "collecting", "mourning"]);
      assert.deepStrictEqual([gear.on, find(kai).bonus, find(cat).bonus], [DOCK, 2, 1]);
    });

    it("still counts as collected with an empty deck, and once for each monster whatever its number", () => {
      const kai = put(0, "mosshara-kai", DOCK), target = put(1, "nocthra-m1", DOCK, { bounty: 5 }), two = put(1, "nocthra-m1", DOCK, { bounty: 1 });
      stack(0);
      play("cindra-t2", { monster: target });
      assert.deepStrictEqual([hand().length, find(kai).bonus], [0, 2]);
      play("cindra-t2", { monster: two });
      assert.strictEqual(find(kai).bonus, 4);
    });

    it("is collected on the enemy's turn too", () => {
      const kai = put(0, "mosshara-kai", 0), attacker = put(1, "nocthra-m1", DOCK, { bounty: 1 });
      next();
      move(attacker);
      fight();
      assert.deepStrictEqual([alive(attacker), find(kai).bonus, hand().length], [false, 2, 1]);
    });
  });

  describe("Gamble", () => {
    it("turns over the top card for everyone, then puts it at the bottom in its condition", () => {
      stack(0, WIN, LOSE, LOSE);
      match.sides[0].looks = { [WIN]: ["9g/2"] };
      const bartender = put(0, "vitrix-bartender", DOCK);
      use(bartender);
      assert.deepStrictEqual(said("gamble"), [{ type: "gamble", seat: 0, card: WIN, look: "9g/2", least: 3, won: true }]);
      assert.deepStrictEqual([hand(), match.sides[0].deck], [[LOSE], [WIN, LOSE]], "the card after it is drawn");
      assert.deepStrictEqual(match.sides[0].looks[WIN], ["9g/2"]);
    });

    it("counts the printed energy, not Power or discounts", () => {
      stack(0, "nocthra-drifter");
      const bartender = put(0, "vitrix-bartender", DOCK);
      match.sides[0].polished = ["nocthra-drifter"];
      use(bartender);
      assert.strictEqual(said("gamble").every((e) => e.type === "gamble" && e.won), true, "3 energy");
      const enough = SET.filter(({ cost }) => cost === 2)[0].id;
      stack(0, enough);
      find(bartender).acts = 0;
      use(bartender);
      assert.strictEqual(said("gamble").some((e) => e.type === "gamble" && e.won), false);
    });

    it("is lost with an empty deck", () => {
      stack(0);
      const velvet = put(0, "nocthra-velvet", DOCK), foe = put(1, "cafe-m6", DOCK);
      use(velvet);
      assert.deepStrictEqual([said("gamble").length, power(foe)], [0, 6], "and what a loss does still happens");
      refuse(refuses(put(0, "vitrix-bartender", DOCK)), /deck is empty/);
    });

    it("isn't foretold: a forecast shows neither a win nor a loss", () => {
      stack(0, WIN);
      const velvet = put(0, "nocthra-velvet", DOCK);
      put(1, "cafe-m6", DOCK);
      assert.deepStrictEqual(forecastAction(match, 0, { type: "activate", monster: velvet }).changes, []);
    });
  });

  // ------------------------------------------------------------------ every card

  /** What each card does, at least once. Those that need a table of their own have more below. */
  const EFFECTS: Record<string, () => void> = {
    "cindra-gunner": () => assert.strictEqual(quickdrawOf(match, find(play("cindra-gunner"))), 1),
    "cindra-raider": () => {
      const raider = put(0, "cindra-raider", DOCK), foes = [put(1, "cafe-m6", 0), put(1, "nocthra-m2", 0)], far = put(1, "cafe-m6", 1);
      move(raider);
      assert.deepStrictEqual([...foes, far].map((id) => find(id).damage), [1, 1, 0]);
    },
    "cindra-mustang": () => {
      const mustang = put(0, "cindra-mustang", DOCK), friend = put(0, "cafe-m6", DOCK, { tired: true }), fresh = put(0, "cafe-m6", DOCK), pinned = put(0, "cafe-m6", DOCK, { tired: true, pinned: true });
      refuse(refuses(mustang, mustang), /another/);
      refuse(refuses(mustang, fresh), /can move already/);
      refuse(refuses(mustang, pinned), /pinned/);
      use(mustang, friend);
      assert.deepStrictEqual([movesLeft(match, find(friend)), movesLeft(match, find(mustang))], [1, 0]);
    },
    "cindra-reload": () => {
      const friend = put(0, "cafe-m6", DOCK);
      play("cindra-reload", { monster: friend });
      play("cindra-reload", { monster: friend });
      assert.strictEqual(quickdrawOf(match, find(friend)), 4);
      finishTurn(match);
      assert.strictEqual(find(friend).quick, 0);
    },
    "cindra-draw": () => {
      refuse(refused("cindra-draw"), /showdown/);
      const mine = put(0, "cafe-m5", DOCK), theirs = put(1, "cafe-m6", 0), weak = put(1, "nocthra-m1", 0);
      move(mine);
      find(mine).surge = 0;
      play("cindra-draw");
      settle();
      assert.deepStrictEqual([mine, theirs, weak].map((id) => find(id).damage), [3, 3, 0], "outdrawn: 7 against 6");
      find(mine).bonus = 1;
      play("cindra-draw"); // the defender, whose 7 aren't less than 7
      pass();
      pass();
      assert.deepStrictEqual([mine, theirs].map((id) => find(id).damage), [6, 3]);
    },
    "cindra-pistol": () => {
      const friend = put(0, "cindra-m1", DOCK);
      play("cindra-pistol", { monster: friend });
      assert.deepStrictEqual([power(friend), quickdrawOf(match, find(friend))], [3, 1]);
    },
    "cindra-ruby": () => {
      const ruby = put(0, "cindra-ruby", 0, { gear: "cindra-pistol" });
      match.gears.push({ id: match.nextId++, owner: 0, card: "nocthra-luckystar", on: DOCK, acts: 0 }, { id: match.nextId++, owner: 1, card: "nocthra-luckystar", on: DOCK, acts: 0 });
      assert.strictEqual(power(ruby), 4 + 1 + 2, "2 of your Gears, and the pistol's own Power");
      put(0, "cindra-m1", DOCK, { gear: ["vitrix-g", "vitrix-g"] });
      assert.strictEqual(power(ruby), 4 + 1 + 3, "3 at most");
      find(ruby).zone = DOCK;
      assert.strictEqual(power(ruby), 5);
    },
    "cindra-amber": () => {
      const amber = put(0, "cindra-amber", DOCK);
      put(1, "cafe-m6", 0);
      put(1, "cafe-m6", 0);
      put(1, "cafe-m6", 1);
      move(amber);
      assert.strictEqual(find(amber).surge, 2);
    },
    "cindra-ricochet": () => {
      const first = put(1, "nocthra-m1", 0), foes = [put(1, "cafe-m6", 1), put(1, "cafe-m5", DOCK), put(1, "cafe-m3", 0)];
      play("cindra-ricochet", { monster: first });
      assert.strictEqual(alive(first), false);
      assert.deepStrictEqual(foes.map((id) => find(id).damage), [2, 1, 0]);
      table();
      const alone = put(1, "cafe-m6", 0);
      play("cindra-ricochet", { monster: alone });
      assert.strictEqual(find(alone).damage, 3, "never the same one twice");
    },
    "cindra-sixshooter": () => {
      const shooter = put(0, "cafe-m6", DOCK, { gear: "cindra-sixshooter" }), foe = put(1, "cafe-m6", 0);
      refuse(refuses(shooter, undefined, true), /no enemies with it/);
      move(shooter);
      for (let shot = 1; shot <= 3; shot++) {
        use(shooter, undefined, true);
        pass();
        assert.strictEqual(find(foe).damage, shot);
        pass(); // the defender lets go of the focus
      }
      refuse(refuses(shooter, undefined, true), /Already used/);
    },
    "cindra-cherry": () => {
      const cherry = put(0, "cindra-cherry", DOCK), friend = put(0, "cafe-m6", 1), foes = [put(1, "cafe-m6", 0), put(1, "cafe-m6", 0), put(1, "cafe-m6", 1), put(1, "cafe-m6", DOCK)];
      refuse(refuses(cherry, foes[3]), /on a moon/);
      use(cherry, foes[0]);
      assert.deepStrictEqual([...foes, friend].map((id) => find(id).damage), [3, 1, 0, 0, 0]);
      assert.strictEqual(movesLeft(match, find(cherry)), 0);
    },
    "cindra-dante": () => {
      const dante = put(0, "cindra-dante", DOCK);
      put(1, "nocthra-m1", 0);
      put(1, "nocthra-m1", 1);
      move(dante, 0);
      fight();
      move(dante, 1);
      fight();
      assert.deepStrictEqual([find(dante).zone, find(dante).damage, movesLeft(match, find(dante))], [1, 4, 1], "his wounds stay");
    },
    "cindra-peacemaker": () => {
      const friend = put(0, "cindra-m1", DOCK, { gear: "cindra-peacemaker" });
      put(1, "nocthra-m1", 0);
      assert.deepStrictEqual([power(friend), quickdrawOf(match, find(friend))], [4, 2]);
      move(friend);
      fight();
      assert.strictEqual(hand().length, 1);
    },
    "cindra-scarlett": () => {
      const scarlett = put(0, "cindra-scarlett", DOCK), near = put(1, "nocthra-m1", 0), far = put(1, "nocthra-m2", 1), strong = put(1, "cafe-m6", 1, { bounty: 1, damage: 4 });
      move(scarlett);
      fight();
      assert.deepStrictEqual([near, far, strong].map(alive), [false, true, false], "one fight decides two moons");
      assert.deepStrictEqual([find(scarlett).damage, hand().length], [0, 1], "and the Bounty there is paid too");
    },
    "cindra-jax": () => {
      const jax = put(0, "cindra-jax", DOCK), foes = [put(1, "cafe-m6", 0), put(1, "cafe-m6", 0)];
      match.sides[0].energy = 6;
      move(jax);
      assert.deepStrictEqual([match.sides[0].energy, ...foes.map((id) => find(id).damage)], [2, 4, 4]);
      table();
      const broke = put(0, "cindra-jax", DOCK), foe = put(1, "cafe-m6", 0);
      match.sides[0].energy = 0;
      move(broke);
      assert.deepStrictEqual([find(foe).damage, said("trigger").length], [0, 0]);
    },

    "vitrix-bartender": () => {
      const bartender = put(0, "vitrix-bartender", DOCK);
      stack(0, LOSE, WIN);
      use(bartender);
      assert.strictEqual(hand().length, 0);
      refuse(refuses(bartender), /Already used/);
      next();
      next();
      stack(0, WIN, LOSE);
      use(bartender);
      assert.deepStrictEqual(hand(), [LOSE]);
    },
    "vitrix-deputy": () => {
      const deputy = put(0, "vitrix-deputy", DOCK), big = put(1, "cafe-m6", DOCK), small = put(1, "nocthra-m1", DOCK);
      move(deputy);
      next();
      assert.deepStrictEqual([find(big).pinned, find(small).pinned], [true, false], "through their turn");
    },
    "vitrix-courier": () => {
      move(put(0, "vitrix-courier", DOCK));
      const attacker = put(1, "cafe-m6", DOCK);
      next();
      move(attacker, 0);
      pass();
      assert.strictEqual(activeSeat(match), 0);
      const before = match.sides[0].energy;
      play("cindra-t2", { monster: attacker }); // 5 energy
      assert.strictEqual(match.sides[0].energy, before - 3);
      assert.strictEqual(match.sides[0].brewed, 0);
    },
    "vitrix-warning": () => {
      const weak = put(1, "cafe-m3", 0), strong = put(1, "cafe-m6", 0);
      refuse(refused("vitrix-warning", { monster: strong }), /more than 4 Power/);
      play("vitrix-warning", { monster: weak });
      assert.deepStrictEqual([find(weak).zone, hand().length], [DOCK, 1]);
      find(strong).damage = 3;
      assert.strictEqual(refused("vitrix-warning", { monster: strong }), "", "what it has left counts");
    },
    "vitrix-escape": () => {
      const friends = [put(0, "cindra-m1", 0, { used: 1 }), put(0, "cindra-m1", 0, { tired: true })], other = put(0, "cindra-m1", 1);
      play("vitrix-escape", { moon: 0 });
      assert.deepStrictEqual(friends.map((id) => [find(id).zone, movesLeft(match, find(id))]), [[DOCK, 1], [DOCK, 1]]);
      assert.strictEqual(find(other).zone, 1);
    },
    "vitrix-cartridges": () => {
      const friend = put(0, "cafe-m6", DOCK, { gear: "vitrix-cartridges" });
      put(1, "cafe-m6", 0);
      play("vitrix-t2", { monster: put(1, "nocthra-m1", 1) });
      assert.strictEqual(find(friend).surge, 0, "only in a showdown");
      move(friend);
      play("cindra-spit");
      assert.strictEqual(find(friend).surge, 2);
    },
    "vitrix-leon": () => {
      const leon = put(0, "vitrix-leon", DOCK, { tired: true }), guard = put(0, "cindra-m1", 0), attacker = put(1, "cafe-m3", DOCK);
      refuse(refuses(leon), /showdown/);
      next();
      move(attacker);
      pass();
      use(leon);
      pass();
      assert.strictEqual(find(leon).zone, 0);
      fight();
      assert.deepStrictEqual([alive(attacker), alive(guard), alive(leon)], [false, false, true], "backup came in time");
    },
    "vitrix-marcus": () => {
      const marcus = put(1, "vitrix-marcus", 0), friend = put(1, "nocthra-m1", 0), far = put(1, "nocthra-m1", 1);
      refuse(refused("cindra-t2", { monster: friend }), /Marcus Hale/);
      assert.strictEqual(refused("cindra-t2", { monster: far }), "");
      assert.strictEqual(refused("cindra-t2", { monster: marcus }), "");
      find(marcus).zone = DOCK;
      assert.strictEqual(refused("cindra-t2", { monster: friend }), "", "only on a moon");
    },
    "vitrix-duststorm": () => {
      const small = put(0, "cindra-m1", DOCK), big = put(0, "cafe-m6", DOCK, { tired: true }), pinned = put(0, "cafe-m6", DOCK, { bonus: 3, pinned: true });
      put(1, "cafe-m3", 0);
      refuse(refused("vitrix-duststorm", { monster: small }), /showdown/);
      move(small);
      refuse(refused("vitrix-duststorm", { monster: big }), /in this showdown/);
      play("vitrix-duststorm", { monster: small });
      pass();
      assert.deepStrictEqual([small, big, pinned].map((id) => find(id).zone), [DOCK, 0, DOCK]);
      assert.strictEqual(said("trigger").length, 0, "no On Move and no On Attack");
    },
    "vitrix-lasso": () => {
      const wearer = put(0, "cafe-m6", DOCK, { gear: "vitrix-lasso", bonus: 9 }), foe = put(1, "nocthra-m1", 0), hiding = put(1, "cafe-m6", DOCK), stealthy = put(1, "nocthra-kitten", DOCK);
      refuse(refuses(wearer, hiding, true), /showdown/);
      move(wearer);
      refuse(refuses(wearer, foe, true), /in their dock/);
      refuse(refuses(wearer, stealthy, true), /Stealth/);
      use(wearer, hiding, true);
      pass();
      assert.strictEqual(find(hiding).zone, 0);
      fight();
      assert.deepStrictEqual([foe, hiding].map(alive), [false, false]);
    },
    "vitrix-cole": () => {
      const cole = put(0, "vitrix-cole", DOCK);
      stack(0, WIN, LOSE, LOSE);
      move(cole, 0);
      assert.deepStrictEqual([find(cole).shielded, hand()], [true, [LOSE]]);
      find(cole).shielded = false;
      find(cole).used = 0;
      move(cole, 1);
      assert.deepStrictEqual([find(cole).shielded, hand().length], [false, 1], "lost, but Warp");
    },
    "vitrix-victoria": () => {
      const victoria = put(0, "vitrix-victoria", DOCK), foes = [put(1, "cafe-m6", 0), put(1, "nocthra-m1", 0)];
      move(victoria);
      play("cindra-spit");
      assert.deepStrictEqual(foes.map((id) => find(id).zone), [0, DOCK]);
      pass();
      pass();
      play("cindra-spit");
      assert.deepStrictEqual(foes.map((id) => find(id).zone), [DOCK, DOCK]);
      pass();
      assert.strictEqual(match.showdown, null, "nobody is left to fight");
    },
    "vitrix-spurs": () => {
      const friend = put(0, "cafe-m3", DOCK, { gear: "vitrix-spurs" });
      assert.strictEqual(movesLeft(match, find(friend)), 2);
      move(friend, 0);
      move(friend, 1);
      assert.deepStrictEqual([find(friend).armor, find(friend).zone, movesLeft(match, find(friend))], [2, 1, 0]);
    },
    "vitrix-nyxara": () => {
      const nyxara = put(0, "vitrix-nyxara", DOCK), friend = put(0, "vitrix-koi", DOCK, { tired: true }), away = put(0, "cindra-m1", 1);
      refuse(refuses(nyxara, friend), /has to be on a moon/);
      move(nyxara, 0);
      refuse(refuses(nyxara, away), /isn't in your dock/);
      use(nyxara, friend);
      assert.deepStrictEqual([find(friend).zone, find(friend).armor], [0, 0], "without On Move");
      refuse(refuses(nyxara, put(0, "cindra-m1", DOCK)), /Already used/);
    },
    "vitrix-seraphine": () => {
      put(0, "vitrix-seraphine", DOCK);
      const foes = [put(1, "cafe-m6", 0), put(1, "cafe-m5", DOCK, { pinned: true }), put(1, "cafe-m3", DOCK), put(1, "cafe-m2", DOCK), put(1, "nocthra-m1", DOCK)];
      match.sides[0].energy = 5;
      finishTurn(match);
      assert.deepStrictEqual(foes.map((id) => find(id).pinned), [true, true, true, false, false]);
      assert.strictEqual(match.sides[0].energy, 1, "2 for each, and the rest is still there to answer with");
      table();
      put(0, "vitrix-seraphine", DOCK);
      for (let i = 0; i < 5; i++) { put(1, "cafe-m6", DOCK); }
      finishTurn(match);
      assert.deepStrictEqual([match.monsters.filter((m) => m.pinned).length, match.sides[0].energy], [3, 24], "6 at most");
    },

    "mosshara-prospector": () => {
      match.sides[0].pile = [0, 1, 2];
      move(put(0, "mosshara-prospector", DOCK));
      finishTurn(match);
      assert.strictEqual(match.sides[0].pile.length, 2);
    },
    "mosshara-huntress": () => {
      const big = put(1, "cafe-m6", 0), small = put(1, "nocthra-m1", 0);
      play("mosshara-huntress");
      assert.deepStrictEqual([find(big).bounty, find(small).bounty], [1, 0]);
    },
    "mosshara-raptor": () => {
      const raptor = put(0, "mosshara-raptor", DOCK);
      put(1, "nocthra-m1", 0);
      move(raptor);
      assert.strictEqual(find(raptor).bonus, 1);
    },
    "mosshara-covering": () => {
      const mine = put(0, "cindra-m1", DOCK), theirs = put(1, "cafe-m6", 0), far = put(1, "cafe-m6", 1);
      refuse(refused("mosshara-covering", { moon: 0 }), /no monsters there/);
      move(mine);
      play("mosshara-covering", { moon: 0 });
      pass();
      assert.deepStrictEqual([find(mine).armor, find(theirs).damage, find(far).damage], [1, 1, 0]);
    },
    "mosshara-sunset": () => {
      const rider = put(0, "cindra-m1", 0);
      refuse(refused("mosshara-sunset", { monster: put(0, "cindra-m1", DOCK) }), /on a moon/);
      play("mosshara-sunset", { monster: rider });
      assert.deepStrictEqual([find(rider).zone, power(rider)], [DOCK, 4]);
    },
    "mosshara-holster": () => {
      const friend = put(0, "cindra-m1", DOCK, { gear: "mosshara-holster" });
      put(1, "nocthra-m1", 0);
      move(friend);
      assert.strictEqual(find(friend).armor, 2);
    },
    "mosshara-ivy": () => {
      const ivy = put(0, "mosshara-ivy", DOCK), small = put(0, "cindra-m1", DOCK), big = put(0, "cafe-m3", DOCK);
      refuse(refuses(ivy, big), /more than 3 energy/);
      use(ivy, small);
      assert.strictEqual(power(small), 4);
    },
    "mosshara-kai": () => {
      const kai = put(0, "mosshara-kai", DOCK);
      for (let i = 0; i < 6; i++) { next(); }
      assert.strictEqual(find(kai).grown, 2);
      play("cindra-t2", { monster: put(1, "nocthra-m1", DOCK, { bounty: 1 }) });
      assert.strictEqual(power(kai), 8);
    },
    "mosshara-stampede": () => {
      const herd = [0, 0, 0].map(() => put(0, "cindra-m1", 0)), away = put(0, "cindra-m1", 1);
      play("mosshara-stampede", { moon: 0 });
      assert.deepStrictEqual([...herd, away].map(power), [5, 5, 5, 2]);
    },
    "mosshara-duster": () => {
      const friend = put(0, "cindra-m1", DOCK, { gear: "mosshara-duster" }), other = put(0, "cindra-m1", DOCK, { gear: "mosshara-duster", armor: 1 });
      next();
      assert.strictEqual(find(friend).armor, 0, "your turns only");
      next();
      assert.deepStrictEqual([find(friend).armor, find(other).armor], [3, 1]);
      next();
      next();
      assert.strictEqual(find(friend).armor, 3, "it doesn't pile up");
    },
    "mosshara-jade": () => {
      const jade = put(0, "mosshara-jade", DOCK);
      put(1, "nocthra-m1", 0);
      move(jade);
      fight();
      assert.deepStrictEqual(docked(), ["nocthra-m1"]);
      assert.strictEqual(match.sides[1].lost, "nocthra-m1", "they still lost it");
      table();
      const other = put(0, "mosshara-jade", DOCK);
      put(1, "cafe-m6", 0, { damage: 5, dazed: true });
      move(other);
      fight();
      assert.deepStrictEqual(docked(), [], "too big to tame");
    },
    "mosshara-knox": () => {
      const foes = [put(1, "cafe-m6", 0), put(1, "nocthra-kitten", DOCK)];
      play("mosshara-knox");
      assert.deepStrictEqual(foes.map((id) => find(id).bounty), [1, 1], "also those in Stealth");
    },
    "mosshara-noon": () => {
      const small = put(0, "cindra-m1", DOCK);
      refuse(refused("mosshara-noon", { monster: small }), /no enemies/);
      put(1, "cafe-m6", 0);
      play("mosshara-noon", { monster: small });
      assert.deepStrictEqual([power(small), find(small).bonus, find(small).surge], [8, 5, 1]);
      const big = put(0, "cafe-m6", DOCK, { bonus: 4 });
      play("mosshara-noon", { monster: big });
      assert.deepStrictEqual([find(big).bonus, find(big).surge], [4, 1], "never less than before");
    },
    "mosshara-cross": () => {
      const cross = put(0, "mosshara-cross", DOCK), friend = put(0, "cindra-m1", 1), foe = put(1, "nocthra-m1", 0);
      refuse(refuses(cross, put(1, "nocthra-m1", DOCK)), /on a moon/);
      use(cross, foe);
      assert.strictEqual(find(foe).bounty, 1);
      play("cindra-t2", { monster: foe });
      assert.deepStrictEqual([find(cross).bonus, find(friend).bonus, hand().length], [1, 1, 1]);
      find(cross).acts = 0;
      refuse(refuses(cross, put(1, "cafe-m6", 0, { bounty: 9 })), /can't be more than 9/);
    },
    "mosshara-atlas": () => {
      const atlas = put(0, "mosshara-atlas", DOCK), friend = put(0, "cindra-m1", DOCK), away = put(0, "cindra-m1", DOCK);
      move(friend);
      move(atlas);
      finishTurn(match);
      assert.deepStrictEqual([atlas, friend, away].map((id) => [find(id).bonus, find(id).armor]), [[2, 2], [2, 2], [0, 0]]);
    },

    "nocthra-enforcer": () => {
      const enforcer = put(0, "nocthra-enforcer", DOCK);
      play("nocthra-roast", { monster: put(0, "cindra-m1", DOCK) });
      assert.strictEqual(find(enforcer).armor, 2);
    },
    "nocthra-gambler": () => {
      const foe = put(1, "cafe-m6", 0);
      stack(0, WIN, LOSE);
      play("nocthra-gambler");
      assert.strictEqual(power(foe), 5);
      play("nocthra-gambler");
      assert.strictEqual(power(foe), 5);
    },
    "nocthra-drifter": () => {
      const drifter = play("nocthra-drifter");
      assert.deepStrictEqual([power(drifter), find(drifter).bounty], [4, 1]);
      play("nocthra-roast", { monster: drifter });
      assert.strictEqual(hand(1).length, 1, "the enemy draws, whoever did it");
    },
    "nocthra-collected": () => {
      const big = put(1, "cafe-m6", 0);
      play("nocthra-collected", { monster: big });
      assert.deepStrictEqual([power(big), hand().length], [5, 0]);
      play("nocthra-collected", { monster: put(1, "nocthra-m1", DOCK) });
      assert.strictEqual(hand().length, 2);
      const caught = put(1, "cafe-m6", 0, { damage: 5, fate: 1 });
      play("nocthra-collected", { monster: caught });
      assert.deepStrictEqual([alive(caught), hand().length], [true, 2], "caught by Safety Net");
    },
    "nocthra-brawl": () => {
      refuse(refused("nocthra-brawl"), /showdown/);
      const mine = put(0, "cindra-m1", DOCK), foes = [put(1, "cafe-m6", 0), put(1, "nocthra-m1", 0)];
      move(mine);
      play("nocthra-brawl");
      pass();
      assert.deepStrictEqual(foes.map(power), [5, 2], "2 others there");
      pass();
      for (let i = 0; i < 3; i++) { put(0, "cindra-m1", 0); }
      play("nocthra-brawl");
      pass();
      assert.strictEqual(power(foes[0]), 1, "4 at most");
    },
    "nocthra-bandana": () => {
      const friend = put(0, "cafe-m6", DOCK, { gear: "nocthra-bandana" }), foes = [put(1, "cafe-m6", 0), put(1, "nocthra-m1", 0)];
      move(friend);
      assert.deepStrictEqual(foes.map(power), [6, 2]);
    },
    "nocthra-sierra": () => {
      const sierra = put(0, "nocthra-sierra", DOCK), plain = put(1, "cafe-m6", 0), wanted = put(1, "cafe-m6", 0, { bounty: 1 });
      use(sierra, plain);
      ready(sierra);
      use(sierra, wanted);
      assert.deepStrictEqual([power(plain), power(wanted), movesLeft(match, find(sierra))], [6, 4, 0]);
    },
    "nocthra-silas": () => {
      put(0, "nocthra-silas", DOCK);
      const foes = [put(1, "cafe-m6", 0), put(1, "cafe-m3", DOCK)];
      stack(0, WIN, LOSE, LOSE);
      play("cindra-rain");
      assert.deepStrictEqual(foes.map(power), [7, 3]);
      play("cindra-rain");
      assert.deepStrictEqual(foes.map(power), [7, 3]);
    },
    "nocthra-wanted": () => {
      const small = put(1, "cindra-match", DOCK), big = put(1, "cafe-m6", DOCK);
      play("nocthra-wanted", { monster: big });
      assert.deepStrictEqual([find(big).bounty, power(big)], [2, 6]);
      play("nocthra-wanted", { monster: small });
      assert.deepStrictEqual([alive(small), hand().length], [false, 2], "the mark comes first");
    },
    "nocthra-luckystar": () => {
      play("nocthra-luckystar");
      next();
      stack(0, WIN, LOSE);
      finishTurn(match);
      const flipped = 12;
      startTurn(match);
      assert.strictEqual(match.sides[0].energy, flipped + 2);
      stack(0, LOSE, LOSE);
      next();
      stack(0, LOSE, LOSE);
      finishTurn(match);
      startTurn(match);
      assert.strictEqual(match.sides[0].energy, flipped);
    },
    "nocthra-vincent": () => {
      const vincent = put(0, "nocthra-vincent", DOCK), foe = put(1, "nocthra-m1", DOCK), small = put(1, "nocthra-m1", DOCK, { bonus: -1 }), big = put(1, "cafe-m6", 0);
      use(vincent, foe);
      assert.strictEqual(find(foe).bounty, 1);
      play("cindra-t2", { monster: foe });
      assert.deepStrictEqual([find(big).bounty, power(big), alive(small)], [1, 5, true], "the chain ends when an enemy survives");
      assert.strictEqual(hand().length, 1);
    },
    "nocthra-raven": () => {
      const raven = put(0, "nocthra-raven", DOCK), weak = put(1, "cafe-m3", 0, { shielded: true }), strong = put(1, "cafe-m6", 0);
      move(raven);
      assert.deepStrictEqual([alive(weak), alive(strong)], [false, true]);
      table();
      const other = put(0, "nocthra-raven", DOCK), tough = put(1, "cafe-m5", 0);
      move(other);
      assert.strictEqual(alive(tough), true);
    },
    "nocthra-deadman": () => {
      refuse(refused("nocthra-deadman"), /no enemies/);
      const big = put(1, "cafe-m6", DOCK, { bonus: 1 }), small = put(1, "cafe-m3", DOCK);
      stack(0, WIN, LOSE, WIN, WIN, LOSE, LOSE);
      play("nocthra-deadman");
      assert.deepStrictEqual(said("gamble").map((e) => e.type === "gamble" && e.won), [true, false, true, true, false]);
      assert.deepStrictEqual([power(big), power(small)], [2, 4], "8, 6, 4, and then as strong as the other, but there first");
    },
    "nocthra-velvet": () => {
      const velvet = put(0, "nocthra-velvet", DOCK), foe = put(1, "cafe-m6", 0);
      stack(0, WIN, LOSE);
      use(velvet);
      assert.deepStrictEqual([hand(), power(foe), match.sides[0].deck], [[WIN], 7, [LOSE]]);
      assert.deepStrictEqual(said("gamble"), [{ type: "gamble", seat: 0, card: WIN, look: "", least: 3, won: true, kept: true }]);
      use(velvet);
      assert.deepStrictEqual([hand(), power(foe)], [[WIN], 6]);
      refuse(refuses(velvet), /Already used/);
    },
    "nocthra-lucian": () => {
      const powers: number[] = [];
      for (put(0, "nocthra-lucian", DOCK, { look: "9g/2" }); match.monsters.length > 0;) {
        const [lucian] = match.monsters;
        powers.push(powerOf(match, lucian));
        assert.strictEqual(lucian.look, "9g/2");
        assert.strictEqual(match.sides[0].lost, "", "who comes back isn't lost");
        play("nocthra-roast", { monster: lucian.id });
      }
      assert.deepStrictEqual([powers, match.sides[0].lost], [[6, 4, 2], "nocthra-lucian"]);
    },

    "cafe-whiskey": () => {
      const whiskey = put(0, "cafe-whiskey", DOCK), friend = put(0, "cafe-m6", 0, { damage: 5 });
      use(whiskey, friend);
      assert.deepStrictEqual([find(friend).damage, find(friend).surge, find(friend).armor], [0, 1, 1]);
    },
    "cafe-express": () => {
      const express = put(0, "cafe-express", DOCK);
      stack(0, WIN, LOSE, LOSE);
      put(1, "nocthra-m1", 0);
      match.sides[0].energy = 0;
      move(express);
      assert.ok(mayRespond(match), "nobody passes for who has a card to pick");
      const [first] = match.sides[0].looking;
      refuse(refused("cindra-spit"), /Pick a card/);
      act(match, 0, { type: "pick", card: first.id });
      assert.deepStrictEqual([hand(), match.sides[0].deck], [[WIN], [LOSE, LOSE]]);
      fight();
      assert.strictEqual(find(express).zone, 0);
    },
    "cafe-stranger": () => {
      const stranger = put(0, "cafe-stranger", DOCK), friend = put(0, "cafe-m3", DOCK), late = put(0, "cafe-m3", DOCK), best = put(1, "cafe-m6", 0), rest = put(1, "cafe-m5", 0);
      move(friend);
      move(stranger);
      move(late);
      assert.deepStrictEqual([stranger, friend, late, best, rest].map((id) => find(id).dazed), [false, true, false, false, true]);
    },
  };
  const ready = (id: number) => Object.assign(find(id), { tired: false, used: 0, acts: 0 });

  it("has a test for each card", () => assert.deepStrictEqual(Object.keys(EFFECTS).sort(), SET.map(({ id }) => id).sort()));
  for (const [id, check] of Object.entries(EFFECTS)) { it(`${CARDS[id]?.name}: ${effectText([CARDS[id]?.effect, CARDS[id]?.action?.effect].filter(Boolean).join(" ")) || "only keywords"}`, check); }

  // ------------------------------------------------------------------ showdowns stay whole

  describe("in the middle of a showdown", () => {
    it("Marcus Hale also steps in while a Trick or an Action waits on the chain", () => {
      for (const action of [false, true]) {
        table();
        const marcus = put(1, "vitrix-marcus", DOCK), friend = put(1, "cafe-m3", 0), attacker = put(0, action ? "cindra-crab" : "cafe-m6", DOCK, { bonus: 5 });
        move(attacker);
        if (action) { use(attacker, friend); } else { play("cindra-t2", { monster: friend }); }
        play("cafe-door", { monster: marcus });
        pass(); // he comes in first
        assert.strictEqual(find(marcus).zone, 0);
        settle();
        assert.ok(events.some((e) => e.type === "resolve" && e.fizzled), "it lost its target");
        assert.strictEqual(find(friend)?.damage, 0);
      }
    });

    it("lets a Trick turned around by Return to Sender past Marcus Hale only where it may go", () => {
      const marcus = put(0, "vitrix-marcus", 0), guarded = put(0, "cafe-m3", 0), attacker = put(1, "cafe-m6", DOCK);
      next();
      move(attacker);
      play("cindra-t2", { monster: marcus });
      play("vitrix-sender", { monster: attacker });
      settle();
      assert.deepStrictEqual([find(attacker).damage, find(marcus).damage, find(guarded).damage], [3, 0, 0]);
    });

    it("never fits more than 4 on one side of a moon", () => {
      const leon = put(0, "vitrix-leon", DOCK), nyxara = put(0, "vitrix-nyxara", 0), wearer = put(0, "cafe-m6", DOCK, { gear: "vitrix-lasso" }), friend = put(0, "cindra-m1", DOCK), hiding = put(1, "cafe-m6", DOCK);
      for (let i = 0; i < 2; i++) { put(0, "cindra-m1", 0); }
      for (let i = 0; i < MOON_SLOTS; i++) { put(1, "nocthra-m1", 0); }
      match.showdown = { moon: 0, focus: 0, priority: 0, passes: 0, opening: true, done: false, passed: 0, chain: [] };
      refuse(refuses(wearer, hiding, true), /full/);
      use(leon);
      use2(nyxara, friend); // both want the last place: the one that leaves the chain first gets it
      assert.deepStrictEqual([find(friend).zone, find(leon).zone], [0, DOCK]);
      assert.strictEqual(at(match, 0, 0).length, MOON_SLOTS);
      find(leon).acts = 0;
      match.showdown.priority = 0;
      refuse(whyNot(match, 0, { type: "activate", monster: leon }), /full/);
    });
    /** The other player passes, this one adds an Action, and then both let the chain resolve. */
    const use2 = (id: number, target: number) => {
      match.showdown.priority = 0;
      use(id, target);
      while (match.showdown?.chain.length) { pass(); }
    };

    it("ends without a clash when everyone on one side is gone, whoever they were", () => {
      const mine = [put(0, "cafe-m6", DOCK), put(0, "cindra-m1", DOCK)];
      put(1, "nocthra-m1", 0);
      for (const id of mine) { move(id); }
      play("vitrix-escape", { moon: 0 });
      pass();
      assert.deepStrictEqual([match.showdown, mine.map((id) => movesLeft(match, find(id)))], [null, [1, 1]]);
      move(mine[0]);
      assert.ok(match.showdown, "and they can come back");
    });

    it("doesn't leave Ruby Riot standing with nothing left after a standoff", () => {
      const ruby = put(0, "cindra-ruby", DOCK, { gear: ["vitrix-g", "vitrix-g"], damage: 4 }), foe = put(1, "nocthra-m1", 0, { shielded: true, dazed: true });
      const inDock = power(ruby);
      find(ruby).damage = inDock - 1;
      move(ruby);
      find(ruby).damage = inDock; // lives by what her Gears add on a moon
      fight();
      assert.deepStrictEqual([said("standoff").length, alive(ruby), alive(foe)], [1, false, true]);
    });

    it("loses its effect when who it's about has left", () => {
      const small = put(0, "cindra-m1", DOCK), foe = put(1, "vitrix-crane", 0), hiding = put(1, "cafe-m6", DOCK);
      put(0, "cafe-m6", DOCK);
      const wearer = put(0, "cafe-m6", DOCK, { gear: "vitrix-lasso" });
      move(small);
      play("vitrix-duststorm", { monster: small });
      match.monsters.find((m) => m.id === small).zone = DOCK; // sent away in the meantime
      put(0, "cindra-m1", 0);
      pass();
      assert.ok(events.some((e) => e.type === "resolve" && e.fizzled));
      match.showdown.priority = match.showdown.focus = 0;
      use(wearer, hiding, true);
      use(foe); // the only defender goes home
      settle();
      assert.strictEqual(find(hiding).zone, 0, "the lasso brings a new one, so the showdown goes on");
      assert.strictEqual(match.showdown.chain.length, 0);
    });

    it("doesn't do Draw! or Saloon Brawl once there's nobody left to hit", () => {
      for (const card of ["cindra-draw", "nocthra-brawl"]) {
        table();
        const mine = put(0, "cafe-m6", DOCK), foe = put(1, "vitrix-crane", 0);
        move(mine);
        play(card);
        use(foe);
        settle();
        assert.ok(events.some((e) => e.type === "resolve" && e.fizzled), card);
        assert.strictEqual(match.showdown, null);
      }
    });

    it("works for either of two in The Long Night", () => {
      match.partner = { ...structuredClone(match.sides[0]), deck: [WIN, WIN], hand: [] };
      const leon = put(0, "vitrix-leon", DOCK), attacker = put(0, "cindra-m1", DOCK), foe = put(1, "cafe-m3", 0, { bounty: 1 });
      act(match, 0, { type: "move", monster: attacker, to: 0 }, 0);
      const had = match.sides[0].energy, waiting = match.partner.energy;
      assert.strictEqual(whyNot(match, 0, { type: "activate", monster: leon }, 1), null);
      act(match, 0, { type: "activate", monster: leon }, 1);
      act(match, 1, { type: "pass" });
      assert.deepStrictEqual([find(leon).zone, match.sides[0].energy, match.partner.energy, match.lead], [0, had, waiting - 2, 0], "whoever used it pays");
      while (match.showdown && !match.showdown.done) {
        if (activeSeat(match) === 1) { act(match, 1, { type: "pass" }); } else { for (const crew of [0, 1]) { act(match, 0, { type: "pass" }, crew); } }
      }
      clash(match, 0);
      assert.deepStrictEqual([alive(foe), match.sides[0].hand.length], [false, 1], "the one whose turn it is draws the Bounty");
    });
  });

  // ------------------------------------------------------------------ what they do together

  describe("together", () => {
    it("Vincent's debts end, however many small enemies there are", () => {
      put(0, "nocthra-vincent", DOCK);
      const first = put(1, "nocthra-m1", DOCK, { bounty: 1 });
      stack(0, ...Array(12).fill(LOSE));
      for (let i = 0; i < 7; i++) { put(1, "nocthra-m1", DOCK); }
      play("cindra-t2", { monster: first });
      assert.deepStrictEqual([match.monsters.filter((m) => m.owner === 1).length, hand().length], [0, 8]);
    });

    it("a Bounty on Lucian Graves pays, and he comes back without it", () => {
      const lucian = put(1, "nocthra-lucian", DOCK, { bounty: 2, bonus: 1 });
      play("cafe-thunder", { monster: lucian });
      const [back] = match.monsters;
      assert.deepStrictEqual([hand().length, powerOf(match, back), back.bounty, back.zone, back.tired], [2, 5, 0, DOCK, true]);
    });

    it("Lucian Graves stays gone without room, and goes to the hand with a Return Ticket", () => {
      for (let i = 0; i < 8; i++) { put(1, "nocthra-m1", DOCK); }
      play("cafe-thunder", { monster: put(1, "nocthra-lucian", 0) });
      assert.strictEqual(match.sides[1].lost, "nocthra-lucian");
      table();
      play("cafe-thunder", { monster: put(1, "nocthra-lucian", 0, { fate: 2 }) });
      assert.deepStrictEqual([hand(1), match.monsters.length], [["nocthra-lucian"], 0], "only once");
    });

    it("Jade Wilder can't tame who came back", () => {
      const jade = put(0, "mosshara-jade", DOCK, { bonus: 5 });
      put(1, "nocthra-lucian", 0);
      move(jade);
      fight();
      assert.deepStrictEqual([docked(0), docked(1)], [[], ["nocthra-lucian"]]);
    });

    it("Gears are ready for every set: Equipment, and one that stands in the dock", () => {
      const gears = SET.filter(({ type }) => type === "gear");
      assert.deepStrictEqual(gears.filter(isDockGear).map(({ id }) => id), ["nocthra-luckystar"]);
      assert.strictEqual(gears.filter(isEquipment).length, gears.length - 1);
    });
  });

  // ------------------------------------------------------------------ bots

  describe("bots", () => {
    const PLAIN: BotStyle = { moons: 1, board: 1, hand: 1, energy: 1, attack: 1, mistakes: 0, deep: false };

    it("Gamble by the odds of what's left, and never by the card that comes next", () => {
      const styles = [undefined, PLAIN, { ...PLAIN, deep: true }];
      const wanted = (good: number, onTop: string, style?: BotStyle) => {
        table();
        match.sides[0].energy = 1;
        put(0, "vitrix-bartender", DOCK, { tired: true });
        stack(0, onTop, ...Array(good - (onTop === WIN ? 1 : 0)).fill(WIN), ...Array(10 - good - (onTop === LOSE ? 1 : 0)).fill(LOSE));
        return nextAction(match, 0, style, 3)?.type ?? "end";
      };
      for (const style of styles) {
        assert.deepStrictEqual([wanted(9, WIN, style), wanted(9, LOSE, style)], ["activate", "activate"]);
      }
      table();
      match.sides[0].energy = 1;
      put(0, "vitrix-bartender", DOCK, { tired: true });
      for (const style of styles) { assert.strictEqual(nextAction(match, 0, style, 3), null, "nothing in the deck can win"); }
    });

    it("leave the match as it was, and act the same whatever order the decks have", () => {
      for (let seed = 0; seed < 6; seed++) {
        const now = dealt(seed);
        for (let turn = 0; turn < 8 && now.winner === -1; turn++) { startTurn(now); if (now.winner === -1) { playTurn(now); } }
        if (now.winner !== -1) { continue; }
        startTurn(now);
        if (now.winner !== -1) { continue; }
        const seat = activeSeat(now), before = JSON.stringify(now), action = nextAction(now, seat);
        assert.strictEqual(JSON.stringify(now), before);
        for (const side of now.sides) { side.deck.reverse(); }
        assert.deepStrictEqual(nextAction(now, seat), action);
      }
    });

    it("see what a Bounty is worth, and what it costs to lose your own", () => {
      match.sides[0].energy = 5;
      const plain = put(1, "nocthra-m2", DOCK), wanted = put(1, "nocthra-m2", DOCK, { bounty: 2 });
      const id = hold(0, "cindra-t2");
      assert.deepStrictEqual(nextAction(match, 0), { type: "play", card: id, monster: wanted });
      assert.ok(alive(plain));
      table();
      const own = [put(0, "cindra-m1", DOCK, { bounty: 3, tired: true }), put(0, "cindra-m1", DOCK, { tired: true })];
      const roast = hold(0, "nocthra-roast");
      match.sides[0].energy = 1;
      assert.deepStrictEqual(nextAction(match, 0), { type: "play", card: roast, monster: own[1] });
    });

    it("know that Quickdraw wins a fight that would be lost without", () => {
      const attack = (quick: number) => {
        table();
        match.moons[0].holder = match.moons[0].heldAtStart = 1;
        match.moons[1].holder = match.moons[1].heldAtStart = 1;
        match.sides[0].energy = 0;
        const mine = put(0, "cafe-m3", DOCK, { quick });
        put(1, "cafe-m3", 0, { bonus: 1 });
        put(1, "cafe-m6", 1, { bonus: 9 });
        const action = nextAction(match, 0);
        return action?.type === "move" && action.monster === mine && action.to === 0;
      };
      assert.deepStrictEqual([attack(0), attack(5)], [false, true]);
    });
  });

  // ------------------------------------------------------------------ nothing goes on forever

  /** Decks of two planets, with two of every card of this set they can have, and an energy deck that suits them. */
  function dealt(seed: number, random = chance(seed, "outlaws")): Match {
    const pairs = [0, 1].map(() => shuffled([...PLANET_IDS], random).slice(0, 2));
    const decks = pairs.map((pair) => {
      const deck: string[] = [];
      for (const { id } of shuffled(SET.filter(({ planet }) => !planet || pair.includes(planet)).flatMap((card) => [card, card]), random)) {
        if (deck.length < 25 && copiesOf(deck, id) < COPIES) { deck.push(id); }
      }
      return deck;
    });
    return createMatch(pairs, decks, seed % 2, decks.map((deck) => shuffled(autoEnergy(deck, {}), random)));
  }

  /** What has to be true at any time. */
  function whole(now: Match) {
    for (let moon = 0; moon < MOONS; moon++) { for (const seat of [0, 1]) { assert.ok(at(now, moon, seat).length <= MOON_SLOTS, "a moon is too full"); } }
    for (const m of now.monsters) {
      assert.ok([m.bounty, m.quick, m.armor, m.damage, m.bonus, m.surge].every(Number.isInteger), `${m.card} has a broken number`);
      assert.ok(m.bounty >= 0 && m.bounty <= 9 && m.quick >= 0 && m.quick < 256 && m.bonus < 100 && m.bonus > -128 && m.damage < 256, m.card);
      assert.ok(m.damage < powerOf(now, m), `${m.card} should be gone`);
    }
    const { showdown } = now;
    if (showdown && showdown.chain.length === 0) { assert.ok([0, 1].every((seat) => at(now, showdown.moon, seat).length > 0), "a showdown with nobody to fight"); }
    if (!showdown) { for (let moon = 0; moon < MOONS; moon++) { assert.ok([0, 1].some((seat) => at(now, moon, seat).length === 0), "two sides on a moon without a showdown"); } }
    assert.ok(now.nextId < 65_536);
  }

  /** Everything that seat could do. */
  function options(now: Match, seat: number): Action[] {
    const ids = now.monsters.map(({ id }) => id), side = now.sides[seat];
    const all: Action[] = side.looking.length ? side.looking.map(({ id }) => ({ type: "pick", card: id })) : [
      ...side.hand.flatMap(({ id }): Action[] => [{ type: "play", card: id }, ...ids.map((monster): Action => ({ type: "play", card: id, monster })), { type: "play", card: id, moon: 0 }, { type: "play", card: id, moon: 1 }]),
      ...ids.flatMap((monster): Action[] => [DOCK, 0, 1].map((to) => ({ type: "move", monster, to }))),
      ...now.monsters.flatMap((m) => usesOf(now, seat, m)),
      ...now.gears.flatMap((g) => gearUsesOf(now, seat, g)),
      ...now.gears.flatMap((g) => ids.map((monster): Action => ({ type: "equip", gear: g.id, monster }))),
    ];
    return all.filter((action) => whyNot(now, seat, action) === null);
  }

  it("ends every one of 300 matches played at random, with a table that's never broken", function () {
    this.timeout(60_000);
    const seen = new Set<string>();
    let gambles = 0, bounties = 0, draws = 0;
    for (let seed = 0; seed < 300; seed++) {
      const now = dealt(seed), random = chance(seed, "moves");
      const look = (what: GameEvent[]) => {
        for (const e of what) {
          if (e.type === "gamble") { gambles++; } else if (e.type === "bounty") { bounties++; } else if (e.type === "draw") { draws++; }
          if (e.type === "play" || e.type === "activate") { seen.add(e.card); }
        }
      };
      const cards = now.sides.map(({ deck, hand }) => deck.length + hand.length);
      let turns = 0;
      for (; now.winner === -1 && turns < 120; turns++) {
        look(startTurn(now));
        if (now.winner !== -1) { break; }
        for (const side of now.sides) { side.energy += 4; } // so more happens
        for (let n = 0; ; n++) {
          assert.ok(n < 400, `the turn ends (${seed})`);
          whole(now);
          if (now.showdown?.done) { look(clash(now, now.showdown.moon)); continue; }
          const seat = activeSeat(now), can = options(now, seat), stop = random() < (now.showdown ? 0.35 : 0.12);
          if (can.length > 0 && !stop) { look(act(now, seat, can[Math.floor(random() * can.length)])); continue; }
          if (!now.showdown) { break; }
          look(act(now, seat, { type: "pass" }));
        }
        look(finishTurn(now));
      }
      assert.notStrictEqual(now.winner, -1, `match ${seed} ends`);
      now.sides.forEach((side, seat) => assert.ok(side.deck.length <= cards[seat], "a Gamble makes no cards"));
    }
    assert.deepStrictEqual(SET.filter(({ id }) => !seen.has(id)).map(({ id }) => id), [], "every card was played");
    assert.ok(gambles > 300 && bounties > 300 && draws > 300, `${gambles} Gambles, ${bounties} Bounties, ${draws} Quickdraws`);
  });

  it("ends every match of 30 between bots", function () {
    this.timeout(60_000);
    for (let seed = 0; seed < 30; seed++) {
      const now = dealt(seed + 1000);
      while (now.winner === -1 && now.round < 60) {
        startTurn(now);
        if (now.winner !== -1) { break; }
        assert.ok(playTurn(now) < 200, "the turn ends");
        whole(now);
      }
      assert.notStrictEqual(now.winner, -1, `match ${seed} ends`);
    }
  });

  // ------------------------------------------------------------------ at the table

  describe("in a room", () => {
    beforeEach(async () => { await colyseus.cleanup(); });

    it("shows both players the marks, each card a Gamble turned over and each Bounty that was paid", async () => {
      const room = await colyseus.createRoom("cafe", {}) as unknown as CafeRoom;
      room.pace = 0.02;
      const heard: GameEvent[][] = [[], []], clients: any[] = [];
      for (const planets of [["cindra", "nocthra"], ["mosshara", "nocthra"]]) {
        const i = clients.length, client = await colyseus.connectTo(room as any, { planets });
        client.onMessage("*", (type: string | number, data: any) => { if (type === "events") { heard[i].push(...data); } });
        client.send("ready");
        clients.push(client);
      }
      await until("they play", () => clients.every(({ state }) => state.phase === "playing"));
      match = room.match;
      const { turn } = match, enemy = other(turn);
      match.monsters.length = 0;
      for (const side of match.sides) { side.hand = []; side.energy = 9; side.pile = []; }
      match.sides[turn].deck = [LOSE, LOSE, WIN];
      const velvet = put(turn, "nocthra-velvet", DOCK), gunner = put(turn, "cindra-gunner", DOCK, { bonus: 5, quick: 1 }), wanted = put(enemy, "nocthra-m1", 0, { bounty: 2 });
      clients[turn].send("act", { type: "activate", monster: velvet });
      await until("both saw the card", () => heard.every((all) => all.some((e) => e.type === "gamble")));
      for (const all of heard) { assert.deepStrictEqual(all.find((e) => e.type === "gamble"), { type: "gamble", seat: turn, card: WIN, look: "", least: 3, won: true, kept: true }); }
      await until("both see the marks and the log", () => clients.every(({ state }) => state.monsters.get(String(wanted))?.bounty === 2 && state.monsters.get(String(gunner))?.quick === 1 && state.plays.at(-1)?.news === "won"));
      clients[turn].send("act", { type: "move", monster: gunner, to: 0 });
      clients[turn].send("act", { type: "pass" }); // Lady Velvet could Gamble once more
      await until("both saw it was paid", () => heard.every((all) => all.some((e) => e.type === "bounty")));
      for (const all of heard) {
        assert.ok(all.some((e) => e.type === "draw" && e.monster === gunner && e.target === wanted && e.amount === 2));
        assert.deepStrictEqual(all.find((e) => e.type === "bounty"), { type: "bounty", seat: turn, monster: wanted, card: "nocthra-m1", amount: 2 });
      }
      await until("the log has it", () => clients.every(({ state }) => state.plays.at(-1)?.news === "bounty" && state.plays.at(-1).card === "nocthra-m1"));
      assert.strictEqual(match.sides[turn].hand.length, 3, "the card that was won, and 2 for the Bounty");
      const shared = JSON.stringify(clients[enemy].state.toJSON());
      assert.ok(!shared.includes("trial"), "nothing of the bot's is in the state");
    });
  });
});
