import assert from "assert";
import { nextAction } from "../src/shared/bot.js";
import { CARDS, baseOf, CENTURIES, KEYWORDS, PLANET_IDS, TRIGGERS, abilitiesOf, effectText, explain, isDockGear, isEquipment, keywordsOn, type Card, type Keyword, type PlanetId } from "../src/shared/cards.js";
import { DECK_MAX, autoEnergy, buildDeck, starterDeck } from "../src/shared/collection.js";
import { PLANET_PILE } from "../src/shared/constants.js";
import { DOCK, act, activeSeat, canRespond, clash, costOf, createMatch, dockGears, equipUsesOf, finishTurn, flippedOf, gearUsesOf, gearsOn, glowing, leavePartner, mayRespond, movesLeft, passThrough, powerOf, startTurn, usesOf, whyNot, whyNotPay, type Match, type Side } from "../src/shared/rules.js";

/** A match on seat 0's turn with plenty of energy and empty hands. */
function table(): Match {
  const match = createMatch([["cindra", "vitrix"], ["mosshara", "nocthra"]], [[], []], 0);
  startTurn(match);
  match.sides[0].energy = 20;
  match.sides[1].energy = 20;
  return match;
}

function put(match: Match, owner: number, card: string, zone: number, extra: Record<string, any> = {}) {
  const id = match.nextId++;
  const { gear, ...rest } = extra;
  match.monsters.push({
    id, owner, card, zone, order: id, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, bounty: 0, quick: 0, look: "", ...rest,
  });
  if (gear) { match.gears.push({ id: match.nextId++, owner, card: gear, on: id, acts: 0, look: "" }); }
  return id;
}

function give(match: Match, seat: number, card: string) {
  const id = match.nextId++;
  match.sides[seat].hand.push({ id, card });
  return id;
}

/** Puts this many of a side's energy cards on the table: of the first color and the second in turns. */
const flipTo = (side: Side, count: number) => { side.pile = [0, 6, 1, 7, 2, 8, 3, 9, 4, 10, 5, 11].slice(count); };
/** Gives a side energy cards of these colors, all of them on the table. */
const fund = (side: Side, ...planets: PlanetId[]) => {
  side.planets = [planets[0], planets[1] ?? planets[0]];
  side.energies = Array.from({ length: PLANET_PILE }, (_, i) => `${side.planets[i < 6 ? 0 : 1]}-e1`);
  flipTo(side, PLANET_PILE);
};
const ready = (m: Match["monsters"][number]) => { m.tired = false; m.used = 0; };
const find = (match: Match, id: number) => match.monsters.find((m) => m.id === id);

describe("rules", () => {
  it("builds 25-card decks with at most two copies", () => {
    for (const a of PLANET_IDS) for (const b of PLANET_IDS) {
      if (a === b) { continue; }
      const deck = buildDeck([a, b], Math.random);
      assert.strictEqual(deck.length, DECK_MAX);
      assert.ok(deck.filter((id) => CARDS[id].type === "monster").length >= 12, "enough monsters");
      assert.ok(deck.every((id) => !CARDS[id].planet || [a, b].includes(CARDS[id].planet)));
      for (const id of deck) { assert.ok(deck.filter((other) => other === id).length <= 2); }
    }
  });

  it("keeps the condition of a card with it, from the deck to the table and back to the hand", () => {
    const deck = ["nocthra-m1", "cafe-t1", "nocthra-m1", ...Array(5).fill("cindra-m1")];
    const match = createMatch([["cindra", "nocthra"], ["mosshara", "vitrix"]], [deck, []], 0, undefined, [{ "nocthra-m1": ["3/1", "9g/2"] }, {}]);
    startTurn(match);
    const side = match.sides[0];
    side.energy = 20;
    fund(side, "nocthra");
    assert.ok(side.hand.every((c) => c.look === ""), "a card without a condition is like new");
    act(match, 0, { type: "play", card: give(match, 0, "cafe-t1") });
    assert.deepStrictEqual(side.looking.map((c) => c.look), ["9g/2", "", "3/1"]);
    const [kept] = side.looking;
    act(match, 0, { type: "pick", card: kept.id });
    assert.deepStrictEqual(side.looks["nocthra-m1"], ["3/1"], "the other one is back in the deck");
    const [played] = act(match, 0, { type: "play", card: kept.id });
    assert.strictEqual(played.type === "play" && played.look, "9g/2");
    const [monster] = match.monsters;
    assert.strictEqual(monster.look, "9g/2");
    monster.damage = 9;
    act(match, 0, { type: "play", card: give(match, 0, "vitrix-m1") });
    act(match, 0, { type: "play", card: give(match, 0, "nocthra-echo") });
    assert.strictEqual(side.hand.find((c) => c.card === "nocthra-m1").look, "9g/2");
  });

  it("puts every card in a known century", () => {
    for (const card of Object.values(CARDS)) { assert.ok(CENTURIES.some(({ id }) => id === card.century), card.id); }
  });

  it("has 5 commons, 3 uncommons and 2 rares per planet from the 2nd century on", () => {
    for (const century of [2, 3, 4, 6, 7]) {
      const fresh = Object.values(CARDS).filter((card) => card.century === century && card.type !== "energy" && !(card.planet && card.rarity === "super"));
      assert.deepStrictEqual(fresh.filter((card) => !card.planet).map(({ rarity }) => rarity), century === 4 ? ["uncommon", "rare", "super"] : century === 6 ? ["uncommon", "uncommon", "rare"] : century === 7 ? ["super", "super", "super"] : []);
      assert.strictEqual(fresh.filter((card) => card.planet).length, 40);
      for (const planet of PLANET_IDS) {
        const count = (rarity: string) => fresh.filter((card) => card.planet === planet && card.rarity === rarity).length;
        assert.deepStrictEqual([count("common"), count("uncommon"), count("rare")], [5, 3, 2], planet);
      }
    }
    for (const { id, name, century, type, cost, planet, recycle } of Object.values(CARDS)) {
      if (type === "energy") { continue; }
      if (id.endsWith("-mofu")) { assert.deepStrictEqual([cost, recycle, century], [2, undefined, 7], name); continue; } // exactly 2 energy, and nothing else
      if (recycle) { assert.deepStrictEqual(Object.keys(recycle), [planet], name); }
      assert.ok(cost > 0, name);
      if (!planet) { assert.strictEqual(recycle, undefined, name); }
    }
  });

  it("has as many cards that cost Power in every color: about 3 of 5, and all the strong ones", () => {
    const shares = PLANET_IDS.map((planet) => {
      const cards = Object.values(CARDS).filter((card) => card.planet === planet && card.type !== "energy" && !card.altOf);
      const share = (list: Card[]) => (100 * list.filter(({ recycle }) => recycle).length) / list.length;
      const among = (...rarities: string[]) => share(cards.filter(({ rarity }) => rarities.includes(rarity)));
      assert.ok(among("common") >= 35 && among("common") <= 45, `${planet}: ${among("common")}% of the commons`);
      assert.ok(among("uncommon") >= 55 && among("uncommon") <= 65, `${planet}: ${among("uncommon")}% of the uncommons`);
      assert.ok(among("rare", "super") >= 90, planet);
      for (const type of ["monster", "trick", "gear"]) {
        const some = share(cards.filter((card) => card.type === type));
        assert.ok(some >= 50 && some <= 75, `${planet}: ${some}% of each ${type}`);
      }
      return share(cards);
    });
    assert.ok(Math.min(...shares) >= 58 && Math.max(...shares) <= 62, shares.join(", "));
    assert.ok(Math.max(...shares) - Math.min(...shares) <= 3, shares.join(", "));
  });

  it("costs as much energy as a monster has Power, but for those that keep paying off or don't come alone", () => {
    const more: Record<string, number> = {
      "cindra-match": 1, "cindra-phoenix": 1, "cindra-skull": 1, "vitrix-shrimp": 1, "mosshara-cub": 1, "mosshara-newt": 1, "mosshara-ladybug": 1, "mosshara-tanuki": 1, "mosshara-sloth": 1, "mosshara-mofu": 1,
      "mosshara-squirrel": 2, "mosshara-queen": 2, "mosshara-bear": 2, "mosshara-ryu": 2, "nocthra-m2": 1, "nocthra-ferry": 1, "nocthra-spider": 2, "vitrix-moonworm": 1, "cafe-wraith": 1, "cafe-barista": 1, "cafe-golem": 1, "cafe-herder": 4,
      "cindra-hamster": -1, "cindra-hyena": -2, "cindra-newt": -1, "nocthra-kitten": -1, "nocthra-drifter": -1, "nocthra-doctor": -1,
    };
    for (const { id, name, type, cost, power } of Object.values(CARDS)) {
      if (type === "monster") { assert.strictEqual(cost, power + (more[baseOf(id)] ?? 0), name); }
    }
  });

  it("only has 5 violet cards that ask for one of your own, and none that weaken them", () => {
    const violet = Object.values(CARDS).filter(({ planet }) => planet === "nocthra");
    const asks = violet.filter(({ effect, action }) => action?.sacrifice || /Destroy 1 of your|Destroy your/.test(`${effect} ${action?.effect ?? ""}`)).map(({ id }) => id);
    assert.deepStrictEqual(asks.sort(), ["nocthra-bow", "nocthra-censer", "nocthra-pact", "nocthra-roast", "nocthra-vole"]);
    assert.ok(violet.every(({ effect }) => !/(your monsters|this monster) [^.]*\{weaken/.test(effect)));
  });

  it("flips two energy cards each turn, and three on the second player's first", () => {
    const match = createMatch([["cindra", "vitrix"], ["cindra", "vitrix"]], [starterDeck(["cindra", "vitrix"]), starterDeck(["cindra", "vitrix"])], 0);
    startTurn(match);
    assert.strictEqual(match.sides[0].energy, 2);
    assert.strictEqual(match.sides[0].hand.length, 5);
    finishTurn(match);
    startTurn(match);
    assert.strictEqual(match.sides[1].energy, 3);
  });

  it("captures an empty moon, then scores it each turn it's held", () => {
    const match = table();
    const id = put(match, 0, "cindra-m1", DOCK);
    act(match, 0, { type: "move", monster: id, to: 1 });
    finishTurn(match);
    assert.strictEqual(match.sides[0].score, 1);
    assert.strictEqual(match.moons[1].holder, 0);
    startTurn(match);
    finishTurn(match);
    startTurn(match);
    assert.strictEqual(match.sides[0].score, 2);
    finishTurn(match);
    assert.strictEqual(match.sides[0].score, 2, "keeping a moon isn't a capture");
  });

  it("fills enemies in arrival order and captures once they're gone", () => {
    const match = table();
    put(match, 0, "cindra-m4", 0, { bonus: 2 }); // 7 Power
    put(match, 1, "nocthra-m1", 0, { bonus: 1 }); // 3
    put(match, 1, "mosshara-m2", 0); // 3
    match.moons[0].holder = match.moons[0].heldAtStart = 1;
    clash(match, 0);
    finishTurn(match);
    assert.deepStrictEqual(match.monsters.map((m) => m.owner), [0]);
    assert.strictEqual(match.sides[0].score, 1);
    assert.strictEqual(match.moons[0].holder, 0);
  });

  it("lets a stronger defense hold, losing monsters from the front", () => {
    const match = table();
    put(match, 0, "nocthra-m4", 0); // 5 attack
    const front = put(match, 1, "nocthra-m1", 0); // 2
    const back = put(match, 1, "mosshara-m4", 0); // 5, takes the other 3
    match.moons[0].holder = match.moons[0].heldAtStart = 1;
    clash(match, 0);
    finishTurn(match);
    assert.strictEqual(find(match, front), undefined);
    assert.deepStrictEqual(match.monsters.map((m) => m.id), [back]);
    assert.strictEqual(find(match, back).damage, 0, "survivors heal");
    assert.strictEqual(match.moons[0].holder, 1);
    assert.strictEqual(match.sides[0].score, 0);
  });

  it("only lets the eighth point come from a capture or holding both moons", () => {
    const match = table();
    match.sides[0].score = 7;
    const id = put(match, 0, "cindra-m1", 0);
    match.moons[0].holder = match.moons[0].heldAtStart = 0;
    finishTurn(match);
    startTurn(match);
    finishTurn(match);
    startTurn(match);
    assert.strictEqual(match.sides[0].score, 7);
    act(match, 0, { type: "move", monster: id, to: DOCK });
    finishTurn(match);
    startTurn(match);
    finishTurn(match);
    startTurn(match);
    act(match, 0, { type: "move", monster: id, to: 0 });
    finishTurn(match);
    assert.strictEqual(match.winner, 0);
    assert.strictEqual(match.winMoon, 0);
  });

  it("wins at turn start when holding both moons from 7 or 6 points", () => {
    for (const startScore of [7, 6]) {
      const match = table();
      match.sides[0].score = startScore;
      put(match, 0, "cindra-m1", 0);
      put(match, 0, "cindra-m1", 1);
      match.moons[0].holder = match.moons[0].heldAtStart = 0;
      match.moons[1].holder = match.moons[1].heldAtStart = 0;
      finishTurn(match);
      startTurn(match);
      finishTurn(match);
      const events = startTurn(match);
      assert.strictEqual(match.sides[0].score, 8, `from ${startScore}`);
      assert.strictEqual(match.winner, 0, `from ${startScore}`);
      assert.strictEqual(match.winMoon, -1, `from ${startScore}`);
      assert.strictEqual(events.filter((e) => e.type === "hold").length, 8 - startScore, `from ${startScore}`);
    }
  });

  it("applies keywords", () => {
    const match = table();
    act(match, 0, { type: "play", card: give(match, 0, "cindra-m2") });
    assert.strictEqual(movesLeft(match, match.monsters[0]), 1, "Ambush enters ready");
    act(match, 0, { type: "play", card: give(match, 0, "vitrix-m2") });
    assert.strictEqual(movesLeft(match, match.monsters[1]), 0, "others enter tired");
    const crab = put(match, 1, "nocthra-m2", 0);
    assert.strictEqual(powerOf(match, find(match, crab)), 5, "Shell defends");
    finishTurn(match);
    startTurn(match);
    assert.strictEqual(powerOf(match, find(match, crab)), 3, "Shell is off on its own turn");
    const snail = put(match, 1, "mosshara-m2", DOCK);
    for (let i = 0; i < 10; i++) { finishTurn(match); startTurn(match); }
    assert.strictEqual(find(match, snail).grown, 3);
    if (match.turn === 0) { assert.strictEqual(movesLeft(match, match.monsters.find((m) => m.card === "vitrix-m2")), 2, "Drift"); }
  });

  it("gives every card an effect with a trigger, keywords or both, all of them explained", () => {
    const used = new Set<Keyword>();
    for (const card of Object.values(CARDS).filter(({ type }) => type !== "energy")) {
      assert.strictEqual(!!card.trigger, card.effect !== "", card.name);
      if (card.effect) { assert.match(effectText(card.effect), /^[A-Z][^{}]*\.$/, card.name); }
      if (card.action) { assert.match(effectText(card.action.effect), /^[A-Z][^{}]*\.$/, card.name); }
      assert.ok(card.trigger || card.action || abilitiesOf(card).length, card.name);
      for (const [keyword, value] of keywordsOn(card)) {
        assert.ok(KEYWORDS[keyword], `${card.name}: ${keyword}`);
        assert.ok(value > 0, card.name);
        used.add(keyword);
      }
      for (const { meaning } of explain(card)) { assert.doesNotMatch(meaning, /\bX\b/, card.name); }
    }
    assert.deepStrictEqual([...used].sort(), Object.keys(KEYWORDS).sort(), "no keyword without a card");
  });

  it("keeps the numbers printed on cards true", () => {
    const match = table();
    assert.strictEqual(effectText(CARDS["mosshara-t2"].effect), "Give 1 of your monsters Boost 2.");
    const bean = put(match, 0, "cindra-m1", DOCK);
    act(match, 0, { type: "play", card: give(match, 0, "mosshara-t2"), monster: bean });
    act(match, 0, { type: "play", card: give(match, 0, "mosshara-t2"), monster: bean });
    assert.strictEqual(powerOf(match, find(match, bean)), 6, "Boosts add up");
  });

  it("gives keywords from Gear, which don't add up with the monster's own", () => {
    const match = table();
    const ray = put(match, 0, "vitrix-m2", DOCK, { gear: "vitrix-g" });
    assert.strictEqual(movesLeft(match, find(match, ray)), 2);
    const crab = put(match, 1, "nocthra-m2", 0, { gear: "nocthra-g" });
    assert.strictEqual(powerOf(match, find(match, crab)), 7, "3, +2 from Gear and one Shell 2");
    act(match, 0, { type: "play", card: give(match, 0, "vitrix-m1") });
    const dewdrop = match.monsters.at(-1).id;
    assert.strictEqual(movesLeft(match, find(match, dewdrop)), 0);
    const events = act(match, 0, { type: "play", card: give(match, 0, "cindra-g"), monster: dewdrop });
    assert.strictEqual(movesLeft(match, find(match, dewdrop)), 1);
    assert.deepStrictEqual(events.at(-1), { type: "trigger", monster: dewdrop, seat: 0, card: "vitrix-m1", look: "", trigger: "played", ability: "ambush", touched: [{ id: dewdrop, what: "ready" }] });
  });

  it("pins a monster until its owner's turn is over, and Ready doesn't undo it", () => {
    const match = table();
    const bean = put(match, 1, "cindra-m1", DOCK);
    act(match, 0, { type: "play", card: give(match, 0, "nocthra-t2"), monster: bean });
    finishTurn(match);
    startTurn(match);
    match.sides[1].energy = 9;
    assert.match(whyNot(match, 1, { type: "move", monster: bean, to: 0 }), /Pinned/);
    act(match, 1, { type: "play", card: give(match, 1, "vitrix-t3"), monster: bean });
    assert.strictEqual(movesLeft(match, find(match, bean)), 0);
    finishTurn(match);
    assert.strictEqual(find(match, bean).pinned, false);
  });

  it("fires attacking as the monster moves in, before anyone can respond", () => {
    const match = table();
    const golem = put(match, 0, "cindra-m4", DOCK);
    const first = put(match, 1, "nocthra-m1", 0); // 2 Power: gone before it can hit back
    put(match, 1, "cindra-m4", 0);
    const events = act(match, 0, { type: "move", monster: golem, to: 0 });
    assert.ok(match.showdown);
    assert.strictEqual(find(match, first), undefined);
    assert.strictEqual(find(match, golem).damage, 0);
    assert.deepStrictEqual(events.filter((e) => e.type === "trigger"), [{ type: "trigger", monster: golem, seat: 0, card: "cindra-m4", look: "", trigger: "attacking", touched: [{ id: first, what: "destroyed" }] }]);
  });

  it("starts a showdown on attack, then gives the turn back", () => {
    const match = table();
    const fox = put(match, 0, "cindra-m2", DOCK), bean = put(match, 0, "cindra-m1", DOCK), late = put(match, 0, "cindra-m1", DOCK);
    const stag = put(match, 1, "mosshara-m4", 0); // 5 Power: only the two together can beat it with a Trick
    const flare = give(match, 0, "cindra-t2"), trickless = give(match, 0, "vitrix-m1");
    act(match, 0, { type: "move", monster: fox, to: 0 });
    assert.strictEqual(activeSeat(match), 0, "the attacker starts with focus");
    assert.match(whyNot(match, 0, { type: "move", monster: bean, to: 1 }), /showdown/);
    assert.match(whyNot(match, 0, { type: "play", card: trickless }), /Showdown Tricks/);
    act(match, 0, { type: "move", monster: bean, to: 0 });
    act(match, 0, { type: "pass" });
    assert.ok(whyNot(match, 0, { type: "pass" }), "it's the defender's focus now");
    act(match, 1, { type: "pass" });
    assert.ok(match.showdown.done);
    clash(match, 0);
    assert.strictEqual(match.showdown, null);
    assert.strictEqual(find(match, stag), undefined);
    assert.strictEqual(match.turn, 0);
    assert.strictEqual(whyNot(match, 0, { type: "play", card: trickless }), null, "back to the normal turn");
    assert.strictEqual(whyNot(match, 0, { type: "move", monster: late, to: 1 }), null);
    assert.ok(match.sides[0].hand.some((c) => c.id === flare));
  });

  it("resolves the chain last in, first out, and passes focus after it", () => {
    const match = table();
    const fox = put(match, 0, "cindra-m2", DOCK), late = put(match, 0, "cindra-m1", DOCK);
    const snail = put(match, 1, "mosshara-m2", 0); // 3 Power, like the fox
    act(match, 0, { type: "move", monster: fox, to: 0 });
    act(match, 0, { type: "play", card: give(match, 0, "cindra-t2"), monster: snail });
    assert.strictEqual(find(match, snail).damage, 0, "it waits on the chain");
    assert.strictEqual(activeSeat(match), 1);
    act(match, 1, { type: "play", card: give(match, 1, "mosshara-t2"), monster: snail });
    assert.ok(whyNot(match, 0, { type: "move", monster: late, to: 0 }), "too late to join");
    act(match, 0, { type: "pass" });
    assert.strictEqual(powerOf(match, find(match, snail)), 5, "the response resolves first");
    assert.strictEqual(match.showdown.chain.length, 1);
    act(match, 0, { type: "pass" });
    act(match, 1, { type: "pass" });
    assert.strictEqual(find(match, snail).damage, 3);
    assert.deepStrictEqual([match.showdown.focus, match.showdown.priority], [1, 1]);
    passThrough(match);
    assert.ok(!find(match, fox) && !find(match, snail), "3 Power finishes off the damaged snail, and 5 the fox");
  });

  it("fizzles a Trick whose target left, and calls off the showdown", () => {
    const match = table();
    const fox = put(match, 0, "cindra-m2", DOCK);
    const owl = put(match, 1, "nocthra-m4", 0);
    act(match, 0, { type: "move", monster: fox, to: 0 });
    act(match, 0, { type: "play", card: give(match, 0, "vitrix-t2"), monster: owl });
    act(match, 1, { type: "pass" });
    assert.strictEqual(find(match, owl).zone, DOCK);
    assert.strictEqual(match.showdown, null, "nobody left to fight");

    const enemy = put(match, 1, "nocthra-m1", 1);
    const bean = put(match, 0, "cindra-m1", DOCK);
    act(match, 0, { type: "move", monster: bean, to: 1 });
    act(match, 0, { type: "play", card: give(match, 0, "cindra-t2"), monster: enemy });
    act(match, 1, { type: "play", card: give(match, 1, "cindra-t2"), monster: enemy });
    act(match, 0, { type: "pass" });
    assert.strictEqual(find(match, enemy), undefined);
    act(match, 0, { type: "pass" });
    const events = act(match, 1, { type: "pass" });
    assert.ok(events.some((e) => e.type === "resolve" && e.fizzled));
    assert.strictEqual(match.showdown, null);
  });

  it("fires capturing on a new moon, not on one that's kept", () => {
    const match = table();
    match.sides[0].deck = ["cindra-m1", "cindra-m1", "cindra-m1"];
    put(match, 0, "vitrix-m4", 0);
    const stag = put(match, 0, "mosshara-m4", 0);
    finishTurn(match);
    assert.strictEqual(match.sides[0].hand.length, 1);
    assert.strictEqual(powerOf(match, find(match, stag)), 6);
    match.turn = 0;
    startTurn(match);
    finishTurn(match);
    assert.strictEqual(match.sides[0].hand.length, 2, "only the turn's own draw");
    assert.strictEqual(powerOf(match, find(match, stag)), 6);
  });

  it("fires moving on every move, attacks and returns too, but not when sent away", () => {
    const match = table();
    match.sides[0].deck = ["cindra-m1", "cindra-m1", "cindra-m1"];
    const hand = match.sides[0].hand;
    const unicorn = put(match, 0, "mosshara-m4b", DOCK, { gear: "vitrix-g" }); // Drift: two moves
    const events = act(match, 0, { type: "move", monster: unicorn, to: 0 });
    assert.deepStrictEqual(events, [{ type: "trigger", monster: unicorn, seat: 0, card: "mosshara-m4b", look: "", trigger: "moving", gains: [{ seat: 0, what: "cards", amount: 1 }] }]);
    assert.strictEqual(hand.length, 1);
    act(match, 0, { type: "move", monster: unicorn, to: DOCK });
    assert.strictEqual(hand.length, 2);
    find(match, unicorn).used = 0;
    put(match, 1, "nocthra-m1", 1);
    act(match, 0, { type: "move", monster: unicorn, to: 1 });
    assert.ok(match.showdown);
    assert.strictEqual(hand.length, 3);
    match.sides[0].deck = ["cindra-m1"];
    act(match, 0, { type: "pass" });
    act(match, 1, { type: "play", card: give(match, 1, "vitrix-t2"), monster: unicorn });
    act(match, 0, { type: "pass" });
    assert.strictEqual(find(match, unicorn).zone, DOCK);
    assert.strictEqual(hand.length, 3, "Cold Gust isn't a move");
  });

  it("fires destroyed for its owner on either turn", () => {
    const match = table();
    match.sides[1].deck = ["nocthra-m1"];
    put(match, 0, "cindra-m6", 0);
    const owl = put(match, 1, "nocthra-m4", 0);
    const events = clash(match, 0);
    assert.strictEqual(match.sides[1].hand.length, 1);
    assert.ok(events.some((e) => e.type === "trigger" && e.monster === owl && e.trigger === "destroyed"));
  });

  it("lets Stacked Coffee keep one of the top three cards", () => {
    const match = table();
    const side = match.sides[0];
    side.deck = ["cindra-m1", "cindra-m2", "cindra-m4", "cindra-m6"]; // the last is the top
    act(match, 0, { type: "play", card: give(match, 0, "cafe-t1") });
    assert.strictEqual(side.energy, 20 - CARDS["cafe-t1"].cost);
    assert.deepStrictEqual(side.looking.map((c) => c.card), ["cindra-m6", "cindra-m4", "cindra-m2"]);
    const monster = put(match, 0, "cindra-m1", DOCK);
    assert.match(whyNot(match, 0, { type: "move", monster, to: 0 }), /Pick/);
    assert.ok(whyNot(match, 0, { type: "pick", card: 999 }));
    const pick = { type: "pick" as const, card: side.looking[1].id };
    assert.strictEqual(whyNot(match, 0, pick), null);
    act(match, 0, pick);
    assert.deepStrictEqual(side.hand.map((c) => c.card), ["cindra-m4"]);
    assert.deepStrictEqual(side.deck, ["cindra-m2", "cindra-m6", "cindra-m1"]);
    assert.strictEqual(whyNot(match, 0, { type: "move", monster, to: 0 }), null);
  });

  it("keeps the top card when the turn ends before a pick, and needs a deck", () => {
    const match = table();
    const side = match.sides[0];
    side.deck = ["cindra-m1", "cindra-m2"];
    act(match, 0, { type: "play", card: give(match, 0, "cafe-t1") });
    finishTurn(match);
    assert.deepStrictEqual(side.hand.map((c) => c.card), ["cindra-m2"]);
    assert.deepStrictEqual(side.deck, ["cindra-m1"]);
    match.turn = 0;
    side.deck = [];
    assert.match(whyNot(match, 0, { type: "play", card: give(match, 0, "cafe-t1") }), /empty/);
  });

  it("flips a planet with Dark Space Lotus, for energy from the next turn", () => {
    const match = table();
    const side = match.sides[0];
    const flipped = flippedOf(side).length;
    side.energy = CARDS["cafe-lotus"].cost;
    act(match, 0, { type: "play", card: give(match, 0, "cafe-lotus") });
    assert.strictEqual(side.energy, 0);
    assert.strictEqual(flippedOf(side).length, flipped + 2);
    for (let i = 0; i < 2; i++) { finishTurn(match); startTurn(match); }
    assert.strictEqual(side.energy, flipped + 4);
    flipTo(side, PLANET_PILE);
    assert.match(whyNot(match, 0, { type: "play", card: give(match, 0, "cafe-lotus") }), /on the table/);
  });

  it("drives a monster mad with Dose of Insanity, and leaves it weaker", () => {
    const match = table();
    const side = match.sides[0];
    const golem = put(match, 0, "cindra-m4", DOCK, { tired: true }), small = put(match, 0, "cindra-match", DOCK);
    const dose = (monster: number) => {
      side.deck = ["cindra-m1"];
      side.energy = CARDS["cafe-dose"].cost;
      const held = side.hand.length;
      act(match, 0, { type: "play", card: give(match, 0, "cafe-dose"), monster });
      assert.deepStrictEqual([side.energy, side.hand.length], [0, held + 1], "paid, and drew a card");
    };
    dose(golem);
    dose(small);
    assert.deepStrictEqual([power(match, golem), power(match, small)], [8, 4]);
    act(match, 0, { type: "move", monster: golem, to: 0 });
    finishTurn(match);
    assert.strictEqual(power(match, golem), 4);
    assert.strictEqual(find(match, small), undefined, "1 Power doesn't survive the day after");
  });

  it("clears both moons with Dying Starlight, but not the docks", () => {
    const match = table();
    fund(match.sides[0], "vitrix");
    const star = { type: "play" as const, card: give(match, 0, "vitrix-star") };
    const mine = put(match, 0, "cindra-m1", DOCK), theirs = put(match, 1, "nocthra-m6", DOCK);
    assert.match(whyNot(match, 0, star), /no monsters/);
    put(match, 0, "cindra-m6", 0);
    put(match, 1, "nocthra-m2", 1, { gear: "mosshara-g", bonus: 2 }); // Shell counts too
    put(match, 1, "nocthra-m4", 1, { damage: 2 });
    match.moons[0].holder = 0;
    match.moons[1].holder = 1;
    match.sides[1].deck = ["nocthra-m1"];
    const events = act(match, 0, star);
    assert.deepStrictEqual(match.monsters.map((m) => m.id), [mine, theirs]);
    assert.deepStrictEqual(match.moons.map((moon) => moon.holder), [-1, -1]);
    assert.strictEqual(events.filter((e) => e.type === "damage").length, 3);
    assert.strictEqual(match.sides[1].hand.length, 1, "Night Owl still draws");
    assert.strictEqual(match.sides[0].energy, 20 - CARDS["vitrix-star"].cost);
  });

  it("explains what isn't allowed", () => {
    const match = table();
    const mine = put(match, 0, "cindra-m1", DOCK);
    const enemy = put(match, 1, "nocthra-m1", DOCK);
    const flare = give(match, 0, "cindra-t2");
    const gust = give(match, 0, "vitrix-t2");
    assert.ok(whyNot(match, 0, { type: "play", card: flare, monster: mine }));
    assert.strictEqual(whyNot(match, 0, { type: "play", card: flare, monster: enemy }), null);
    assert.ok(whyNot(match, 0, { type: "play", card: gust, monster: enemy }), "it's in its dock already");
    assert.ok(whyNot(match, 1, { type: "move", monster: enemy, to: 0 }), "not their turn");
    assert.ok(whyNot(match, 0, { type: "move", monster: mine, to: 5 }));
    match.sides[0].energy = 0;
    assert.match(whyNot(match, 0, { type: "play", card: flare, monster: enemy }), /energy/);
  });

  it("breaks a tie after round 15 by Power on the moons", () => {
    const match = table();
    match.round = 15;
    match.turn = 1;
    match.sides[0].score = match.sides[1].score = 7;
    put(match, 0, "cindra-m6", 0);
    put(match, 1, "nocthra-m1", 1);
    match.moons[0].holder = match.moons[0].heldAtStart = 0;
    match.moons[1].holder = match.moons[1].heldAtStart = 1;
    finishTurn(match);
    assert.strictEqual(match.winner, 0);
  });

  const play = (match: Match, card: string, target: { monster?: number; moon?: number } = {}) => {
    const action = { type: "play" as const, card: give(match, match.turn, card), ...target };
    // what a card costs has tests of its own
    const side = match.sides[match.turn], { planet } = CARDS[card];
    if (whyNotPay(side, CARDS[card])) { fund(side, planet); side.energy = 20; }
    assert.strictEqual(whyNot(match, match.turn, action), null, card);
    return act(match, match.turn, action);
  };
  const refused = (match: Match, card: string, target: { monster?: number } = {}) =>
    whyNot(match, 0, { type: "play", card: give(match, 0, card), ...target });
  const power = (match: Match, id: number) => powerOf(match, find(match, id));
  /** Attacks with it, and has nobody respond. */
  const attack = (match: Match, id: number, to = 0) => { act(match, match.turn, { type: "move", monster: id, to }); passThrough(match); };

  it("Cindra: Surges until the end of the turn, and rewards kills", () => {
    let match = table();
    const gremlin = put(match, 0, "cindra-match", DOCK), rooster = put(match, 0, "cindra-rooster", DOCK);
    put(match, 1, "nocthra-m6", 0);
    act(match, 0, { type: "move", monster: gremlin, to: 0 });
    act(match, 0, { type: "move", monster: rooster, to: 0 });
    assert.deepStrictEqual([power(match, gremlin), power(match, rooster)], [4, 4]);
    match = table();
    const mine = put(match, 0, "cindra-m1", DOCK);
    play(match, "cindra-heat", { monster: mine });
    assert.strictEqual(power(match, mine), 7);
    finishTurn(match);
    assert.strictEqual(power(match, mine), 2);

    match = table();
    const boar = put(match, 0, "cindra-boar", DOCK, { bonus: 5 }), rhino = put(match, 0, "cindra-rhino", DOCK), bull = put(match, 0, "cindra-bull", DOCK, { bonus: 5 });
    const docked = put(match, 1, "nocthra-m2", DOCK);
    put(match, 1, "nocthra-m1", 0);
    put(match, 1, "nocthra-m1", 1);
    attack(match, boar);
    assert.strictEqual(match.sides[0].energy, 23);
    attack(match, rhino, 1);
    assert.strictEqual(movesLeft(match, find(match, boar)), 1, "ready again");
    put(match, 1, "nocthra-m1", 0);
    act(match, 0, { type: "move", monster: boar, to: DOCK });
    attack(match, bull);
    assert.strictEqual(find(match, docked), undefined, "3 damage in the dock");
  });

  it("Cindra: burns everyone, finishes the damaged and brings the phoenix back", () => {
    const match = table();
    const crab = put(match, 1, "nocthra-m6", DOCK), other = put(match, 1, "nocthra-m1", 0), toad = put(match, 1, "cindra-toad", 1);
    assert.match(refused(match, "cindra-bite", { monster: crab }), /damaged/);
    play(match, "cindra-rain");
    assert.deepStrictEqual([crab, other, toad].map((id) => find(match, id).damage), [1, 1, 1]);
    play(match, "cindra-bite", { monster: crab });
    assert.strictEqual(find(match, crab), undefined);
    const phoenix = put(match, 0, "cindra-phoenix", DOCK, { bonus: -3 });
    attack(match, phoenix, 1);
    assert.ok(!find(match, phoenix) && !find(match, toad));
    assert.ok(match.sides[0].hand.some(({ card }) => card === "cindra-phoenix"));
    assert.strictEqual(match.sides[0].lost, "");
  });

  it("Vitrix: a Shield takes one blow, and attackers go home when both sides stand", () => {
    const match = table();
    play(match, "vitrix-seal");
    const seal = match.monsters[0].id;
    assert.ok(find(match, seal).shielded);
    ready(find(match, seal));
    const tortoise = put(match, 1, "nocthra-m6", 0);
    match.moons[0].holder = match.moons[0].heldAtStart = 1;
    attack(match, seal);
    assert.deepStrictEqual([find(match, seal).zone, find(match, seal).shielded, find(match, tortoise).damage], [DOCK, false, 2]);
    assert.strictEqual(match.showdown, null);
    assert.strictEqual(match.moons[0].holder, 1);
    play(match, "vitrix-helm", { monster: seal });
    assert.ok(find(match, seal).shielded);
    assert.strictEqual(power(match, seal), 3);
    play(match, "vitrix-star");
    match.sides[0].deck = ["cindra-m1"];
    const bean = put(match, 0, "cindra-m1", 0, { shielded: true });
    match.sides[1].hand = [];
    play(match, "vitrix-wrap", { monster: bean });
    assert.ok(match.sides[0].hand.some(({ card }) => card === "cindra-m1"));
    play(match, "vitrix-star");
    assert.strictEqual(find(match, bean), undefined, "Destroy goes through");
  });

  it("Vitrix: repositions, looks ahead and answers Tricks", () => {
    const match = table();
    match.sides[0].deck = ["cindra-m1", "cindra-m2", "cindra-m4", "cindra-m6"];
    play(match, "vitrix-heron");
    assert.strictEqual(match.sides[0].looking.length, 2);
    act(match, 0, { type: "pick", card: match.sides[0].looking[1].id });
    assert.strictEqual(match.sides[0].deck.length, 3);
    const shrimp = put(match, 0, "vitrix-shrimp", 0, { used: 1 });
    put(match, 0, "vitrix-kraken", DOCK);
    const cards = match.sides[0].hand.length;
    play(match, "vitrix-slip", { monster: shrimp });
    assert.deepStrictEqual([find(match, shrimp).zone, movesLeft(match, find(match, shrimp)), power(match, shrimp)], [DOCK, 1, 2]);
    assert.strictEqual(match.sides[0].hand.length, cards + 1, "the kraken draws");
    const weak = put(match, 1, "nocthra-m1", 0);
    put(match, 0, "vitrix-m1", 1);
    match.moons[1].holder = match.moons[1].heldAtStart = 0;
    match.moons[0].holder = match.moons[0].heldAtStart = 1;
    play(match, "vitrix-swap");
    assert.strictEqual(find(match, weak).zone, 1);
    const eel = put(match, 0, "vitrix-eel", DOCK);
    act(match, 0, { type: "move", monster: eel, to: 1 });
    assert.strictEqual(find(match, weak).zone, DOCK);
    assert.strictEqual(match.showdown, null);
    play(match, "vitrix-zero");
    assert.ok(find(match, weak).pinned);
    match.sides[0].energy = 20;
    assert.match(refused(match, "vitrix-zero"), /nobody/);
    finishTurn(match);
    assert.strictEqual(match.sides[0].score, 1, "their moon is new, the other was held as the turn began");
  });

  it("Mosshara: grows wide, and gets stronger together", () => {
    const match = table();
    const cub = put(match, 0, "mosshara-cub", 0);
    assert.strictEqual(power(match, cub), 1);
    const marshal = put(match, 0, "mosshara-marshal", 0);
    assert.deepStrictEqual([power(match, cub), power(match, marshal)], [4, 4]);
    play(match, "mosshara-seeds");
    play(match, "mosshara-squirrel");
    assert.deepStrictEqual(match.monsters.filter((m) => m.card === "mosshara-m1").map(({ bonus }) => bonus), [0, 0, 1], "the squirrel's gets Boost 1");
    const bear = put(match, 0, "mosshara-bear", 1);
    assert.strictEqual(match.monsters.filter((m) => m.card === "mosshara-m1").length, 3);
    assert.strictEqual(power(match, bear), 4 + 6);
    play(match, "mosshara-party");
    assert.strictEqual(power(match, bear), 11);
    const queen = put(match, 0, "mosshara-queen", 1);
    finishTurn(match);
    assert.strictEqual(match.monsters.filter((m) => m.card === "mosshara-m1").length, 4);
    match.turn = 0;
    put(match, 0, "mosshara-ladybug", DOCK);
    const newt = put(match, 0, "mosshara-newt", DOCK), weak = put(match, 0, "mosshara-cub", DOCK), slug = put(match, 0, "mosshara-slug", DOCK);
    startTurn(match);
    assert.strictEqual(match.sides[0].energy, flippedOf(match.sides[0]).length + 2);
    match.sides[0].energy = 20;
    play(match, "nocthra-roast", { monster: slug });
    assert.strictEqual(find(match, bear).bonus, 3, "the slug feeds the strongest");
    find(match, queen).zone = DOCK;
    finishTurn(match);
    assert.strictEqual(find(match, weak).bonus, 1, "the newt waters the weakest");
    assert.ok(find(match, newt));
  });

  it("Nocthra: weakens, and makes losses pay", () => {
    let match = table();
    fund(match.sides[0], "nocthra");
    match.sides[0].deck = ["cindra-m1", "cindra-m1", "cindra-m1"];
    const cat = put(match, 0, "nocthra-cat", DOCK), moth = put(match, 0, "nocthra-moth", DOCK);
    put(match, 0, "nocthra-raccoon", DOCK);
    const strong = put(match, 1, "cindra-m4", DOCK), bean = put(match, 1, "cindra-m1", DOCK);
    assert.match(refused(match, "nocthra-echo"), /lost/);
    assert.match(refused(match, "nocthra-invite", { monster: strong }), /4 Power/);
    match.sides[0].hand = [];
    play(match, "nocthra-roast", { monster: moth });
    assert.deepStrictEqual([power(match, strong), power(match, cat), match.sides[0].hand.length], [3, 3, 3]);
    assert.strictEqual(match.sides[0].energy, 20 - CARDS["nocthra-roast"].cost + 2);
    play(match, "nocthra-dim", { monster: bean });
    assert.strictEqual(find(match, bean), undefined, "no Power left");
    play(match, "nocthra-invite", { monster: strong });
    assert.strictEqual(find(match, strong).owner, 0);
    assert.strictEqual(match.sides[0].lost, "nocthra-moth");
    match.sides[0].deck = ["cindra-m2"];
    play(match, "nocthra-echo");
    assert.deepStrictEqual(match.sides[0].hand.slice(-2).map(({ card }) => card), ["nocthra-moth", "cindra-m2"], "and one from the deck");

    match = rich("nocthra");
    const owl = put(match, 0, "nocthra-m1", DOCK), big = put(match, 1, "cindra-m4", DOCK), small = put(match, 1, "cindra-m1", DOCK);
    play(match, "nocthra-angler");
    assert.deepStrictEqual([!!find(match, owl), find(match, small), find(match, big).bonus], [true, undefined, 0], "it takes the weakest enemy, not your own");
    match.sides[0].deck = Array(3).fill("cindra-m1");
    play(match, "nocthra-t2", { monster: big });
    assert.deepStrictEqual([find(match, big).pinned, match.sides[0].deck.length], [true, 2]);
    play(match, "nocthra-roast", { monster: owl });
    match.monsters = match.monsters.filter((m) => m.owner === 0);
    play(match, "nocthra-ferry");
    assert.ok(match.monsters.some((m) => m.owner === 0 && m.card === "nocthra-m1"));
    const bat = put(match, 0, "nocthra-bat", DOCK);
    put(match, 1, "nocthra-m1", 0, { bonus: -1 });
    const other = put(match, 1, "nocthra-m1", 0);
    act(match, 0, { type: "move", monster: bat, to: 0 });
    assert.deepStrictEqual(match.monsters.filter((m) => m.owner === 1).map((m) => m.id), [other]);
    assert.strictEqual(power(match, other), 1);
  });

  /** Seat 0 with all energy cards on the table, of one color or of two. */
  const rich = (...planets: PlanetId[]) => {
    const match = table();
    fund(match.sides[0], ...planets);
    return match;
  };

  it("pays energy with any planet, then destroys planets of the card's color for its Power", () => {
    const match = rich("cindra", "vitrix");
    const side = match.sides[0];
    flipTo(side, 2); // one of each
    side.energy = CARDS["cindra-mole"].cost;
    play(match, "cindra-mole"); // energy and 1 Cindra Power
    assert.deepStrictEqual([side.energy, flippedOf(side), side.pile.at(-1)], [0, [6], 0], "the same planet pays both, and goes under the energy deck");
    for (let i = 0; i < 2; i++) { finishTurn(match); startTurn(match); }
    assert.deepStrictEqual([side.energy, flippedOf(side)], [3, [1, 6, 7]], "it's gone, and the next two flipped");
    assert.match(refused(match, "cindra-hyena"), /2 Cindra energy cards/);
    assert.match(refused(match, "nocthra-slime"), /1 Nocthra energy card:/);
    side.energy = 1;
    assert.match(refused(match, "cindra-mole"), /Not enough energy: it costs/);
    const both = { ...CARDS["cindra-m1"], cost: 1, recycle: { cindra: 1, vitrix: 1 } };
    assert.strictEqual(whyNotPay(side, both), null, "one of each color");

    flipTo(side, 4);
    side.energy = CARDS["cindra-lynx"].cost + 3;
    play(match, "cindra-lynx");
    assert.deepStrictEqual([side.energy, flippedOf(side), glowing(side).length], [3, [0, 6, 7], 3], "Power takes no energy");
  });

  it("flips recycled energy cards again once the rest of the energy deck is on the table", () => {
    const match = rich("cindra", "vitrix");
    const side = match.sides[0];
    play(match, "cindra-hyena");
    assert.deepStrictEqual([flippedOf(side).length, side.pile.length], [10, 2]);
    for (let i = 0; i < 2; i++) { finishTurn(match); startTurn(match); }
    assert.deepStrictEqual([side.energy, flippedOf(side, "cindra").length, side.pile], [12, 6, []]);
  });

  it("3rd century Cindra: burns on every side", () => {
    let match = rich("cindra");
    const mole = put(match, 0, "cindra-mole", DOCK);
    put(match, 0, "cindra-hyena", DOCK);
    const [a, b, c] = [put(match, 1, "nocthra-m1", 0), put(match, 1, "mosshara-m4", 0), put(match, 1, "nocthra-m6", DOCK)];
    play(match, "cindra-sauce", { monster: b });
    assert.deepStrictEqual([find(match, a), find(match, b).damage, power(match, mole)], [undefined, 2, 6], "recycling fires before the card");
    find(match, b).damage = 0;
    play(match, "cindra-meteor", { monster: b });
    assert.deepStrictEqual([find(match, b).damage, power(match, mole)], [4, 6], "nothing recycled for a card without a Power cost");
    match.monsters = match.monsters.filter((m) => m.owner === 1);
    flipTo(match.sides[0], PLANET_PILE);
    put(match, 1, "nocthra-m1", 1);
    const events = play(match, "cindra-chain", { monster: b });
    assert.deepStrictEqual(match.monsters.map((m) => [m.id, m.damage]).slice(0, 1), [[c, 4]], "it stops at who survives");
    assert.strictEqual(events.filter((e) => e.type === "damage").length, 2);

    match = rich("cindra");
    const newt = put(match, 0, "cindra-newt", 0), ferret = put(match, 0, "cindra-ferret", 0);
    const far = put(match, 1, "mosshara-m2", 1);
    play(match, "cindra-flash", { moon: 0 });
    assert.deepStrictEqual([power(match, newt), power(match, ferret)], [9, 5]);
    finishTurn(match);
    assert.strictEqual(find(match, far), undefined, "3 damage from the other moon, before survivors heal");
    match = rich("cindra");
    const lynx = put(match, 0, "cindra-lynx", DOCK, { bonus: 9 }), wyvern = put(match, 0, "cindra-wyvern", DOCK);
    put(match, 1, "nocthra-m1", 0);
    const tough = put(match, 1, "nocthra-m6", 0);
    attack(match, lynx);
    assert.strictEqual(find(match, lynx).bonus, 11);
    put(match, 1, "nocthra-m1", 1);
    const slow = put(match, 1, "nocthra-m6", 1);
    act(match, 0, { type: "move", monster: wyvern, to: 1 });
    assert.deepStrictEqual([find(match, tough), find(match, slow).damage], [undefined, 2]);
    play(match, "cindra-back", { moon: 1 });
    act(match, 1, { type: "pass" });
    assert.deepStrictEqual([find(match, slow).damage, find(match, wyvern).damage], [6, 4]);
  });

  it("sends a swarm at every enemy with Deathskull in Space Wood, and attacks at once", () => {
    const match = rich("cindra");
    const small = put(match, 1, "mosshara-m1", 0, { damage: 1 }), docked = put(match, 1, "nocthra-m6", DOCK), shielded = put(match, 1, "mosshara-m4", 1, { shielded: true });
    const mine = put(match, 0, "cindra-m4", DOCK);
    play(match, "cindra-skull");
    const skull = match.monsters.find((m) => m.card === "cindra-skull");
    assert.strictEqual(find(match, small), undefined);
    assert.deepStrictEqual([find(match, docked).damage, find(match, shielded).damage, find(match, shielded).shielded, find(match, mine).damage], [1, 0, false, 0]);
    assert.strictEqual(power(match, skull.id), CARDS["cindra-skull"].power + 3, "Surge 1 for each enemy, blocked or destroyed too");
    assert.strictEqual(whyNot(match, 0, { type: "move", monster: skull.id, to: 1 }), null);
    finishTurn(match);
    assert.strictEqual(power(match, skull.id), CARDS["cindra-skull"].power);
  });

  it("destroys an enemy with Deny, but only after their Showdown Trick", () => {
    const match = rich("mosshara");
    const mine = put(match, 0, "cindra-m4", DOCK), guard = put(match, 1, "nocthra-m6", 0), docked = put(match, 1, "mosshara-m6", DOCK, { shielded: true });
    const deny = give(match, 0, "mosshara-deny"), another = give(match, 0, "mosshara-deny");
    const at = (monster: number, card = deny) => ({ type: "play" as const, card, monster });
    assert.match(whyNot(match, 0, at(docked)), /hasn't played/);
    play(match, "mosshara-t2", { monster: mine });
    assert.match(whyNot(match, 0, at(docked)), /hasn't played/, "your own doesn't count");
    match.sides[0].energy = 20;
    flipTo(match.sides[0], PLANET_PILE);
    act(match, 0, { type: "move", monster: mine, to: 0 });
    act(match, 0, { type: "pass" });
    act(match, 1, { type: "play", card: give(match, 1, "mosshara-t2"), monster: guard });
    assert.match(whyNot(match, 0, at(mine)), /enemy/);
    act(match, 0, at(docked));
    assert.deepStrictEqual([match.sides[0].energy, match.sides[0].pile.length], [19, 3], "1 energy and 3 Power");
    assert.ok(find(match, docked), "it waits on the chain");
    act(match, 1, { type: "pass" });
    assert.strictEqual(find(match, docked), undefined, "in the dock too, and a Shield doesn't help");
    passThrough(match);
    flipTo(match.sides[0], PLANET_PILE);
    assert.strictEqual(whyNot(match, 0, at(guard, another)), null, "for the rest of the turn");
    finishTurn(match);
    startTurn(match);
    finishTurn(match);
    startTurn(match);
    match.sides[0].energy = 20;
    flipTo(match.sides[0], PLANET_PILE);
    assert.match(whyNot(match, 0, at(guard, another)), /hasn't played/, "a new turn starts over");
  });

  it("3rd century Mosshara: spreads over the moons", () => {
    const match = rich("mosshara");
    const ram = put(match, 0, "mosshara-ram", 0, { damage: 2 }), bee = put(match, 0, "mosshara-bee", DOCK), keeper = put(match, 0, "mosshara-keeper", DOCK);
    const sprouts = () => match.monsters.filter((m) => m.card === "mosshara-m1").map((m) => m.zone);
    act(match, 0, { type: "move", monster: bee, to: 1 });
    assert.deepStrictEqual([ram, bee, keeper].map((id) => find(match, id).bonus).sort(), [0, 0, 1]);
    play(match, "mosshara-regrow", { moon: 0 });
    assert.strictEqual(find(match, ram).damage, 0);
    play(match, "mosshara-path");
    assert.deepStrictEqual(sprouts().sort(), [DOCK, 0, 1], "one from the keeper, for the Power of the first");
    flipTo(match.sides[0], PLANET_PILE);
    const before = power(match, ram);
    play(match, "mosshara-bloom", { monster: ram });
    assert.strictEqual(power(match, ram), before * 2);
    play(match, "mosshara-crown", { monster: bee });
    assert.strictEqual(power(match, bee), 3 + 1 + 3);
    flipTo(match.sides[0], PLANET_PILE);
    play(match, "mosshara-oak");
    const copy = match.monsters.filter((m) => m.card === "mosshara-ram")[1];
    assert.deepStrictEqual([copy.zone, copy.bonus], [DOCK, 0]);
    match.monsters = match.monsters.filter((m) => m.card !== "mosshara-m1" || m.zone !== DOCK); // room in the dock
    put(match, 0, "mosshara-elk", DOCK);
    put(match, 0, "mosshara-badger", 1);
    const count = sprouts().length, { bonus } = find(match, ram);
    finishTurn(match);
    assert.strictEqual(sprouts().length, count + 1);
    match.turn = 0;
    startTurn(match);
    assert.deepStrictEqual([find(match, ram).bonus - bonus, copy.bonus], [1, 0], "only on moons");
  });

  it("3rd century Vitrix: warps, sends away and takes Tricks out of the air", () => {
    let match = rich("vitrix");
    const minnow = put(match, 0, "vitrix-minnow", 0), turtle = put(match, 0, "vitrix-turtle", 0), plain = put(match, 0, "vitrix-m1", 0);
    assert.strictEqual(whyNot(match, 0, { type: "move", monster: minnow, to: 1 }), null);
    assert.match(whyNot(match, 0, { type: "move", monster: plain, to: 1 }), /dock/);
    const [giant, runt] = [put(match, 1, "nocthra-m6", 1), put(match, 1, "nocthra-m1", 1)], flashed = structuredClone(match);
    act(flashed, 0, { type: "move", monster: minnow, to: 1 });
    assert.deepStrictEqual([find(flashed, giant).dazed, find(flashed, runt).dazed], [false, true], "Snapshot Minnow");
    match.monsters = match.monsters.filter(({ owner }) => owner === 0);
    play(match, "vitrix-belt", { monster: plain });
    assert.strictEqual(whyNot(match, 0, { type: "move", monster: plain, to: 1 }), null);
    assert.ok(find(match, turtle).shielded);
    const [weak, strong] = [put(match, 1, "nocthra-m1", 1), put(match, 1, "nocthra-m6", 1)];
    play(match, "vitrix-squid");
    assert.deepStrictEqual([find(match, weak).zone, find(match, strong).zone], [DOCK, 1]);
    find(match, weak).zone = 1;
    play(match, "vitrix-tide", { moon: 1 });
    assert.strictEqual(find(match, strong).zone, DOCK);

    match = rich("vitrix");
    match.sides[0].deck = ["cindra-m1", "cindra-m1"];
    play(match, "vitrix-charts");
    assert.strictEqual(match.sides[0].hand.length, 2);
    assert.match(refused(match, "vitrix-check"), /showdown/);
    const manta = put(match, 0, "vitrix-manta", DOCK), ray = put(match, 0, "vitrix-ray", DOCK);
    const big = put(match, 1, "nocthra-m6", 0), small = put(match, 1, "nocthra-m1", 0);
    act(match, 0, { type: "move", monster: manta, to: 0 });
    assert.deepStrictEqual([find(match, big).zone, find(match, big).pinned], [DOCK, true]);
    act(match, 0, { type: "move", monster: ray, to: 0 });
    assert.ok(find(match, manta).shielded && find(match, ray).shielded);
    assert.match(refused(match, "vitrix-null"), /answer/);
    act(match, 0, { type: "pass" });
    act(match, 1, { type: "play", card: give(match, 1, "nocthra-dim"), monster: manta });
    const signal = give(match, 0, "vitrix-null");
    act(match, 0, { type: "play", card: signal });
    act(match, 1, { type: "pass" });
    assert.strictEqual(match.showdown.chain.length, 0);
    assert.strictEqual(match.sides[0].hand.at(-1).card, "nocthra-dim");
    assert.strictEqual(find(match, manta).bonus, 0);
    act(match, activeSeat(match), { type: "pass" });
    if (activeSeat(match) === 0) { act(match, 0, { type: "pass" }); }
    fund(match.sides[1], "vitrix");
    if (match.showdown && !match.showdown.done && activeSeat(match) === 1) {
      act(match, 1, { type: "play", card: give(match, 1, "vitrix-check") });
      act(match, 0, { type: "pass" });
      assert.deepStrictEqual([find(match, manta).zone, find(match, small).zone, match.showdown], [DOCK, 0, null]);
    }
  });

  it("3rd century Nocthra: turns losses into more", () => {
    let match = rich("nocthra");
    const slime = put(match, 0, "nocthra-slime", DOCK), hedgehog = put(match, 0, "nocthra-hedgehog", DOCK);
    const strong = put(match, 1, "nocthra-m6", 0), weak = put(match, 1, "nocthra-m1", DOCK);
    play(match, "nocthra-bargain", { monster: strong });
    assert.deepStrictEqual([strong, slime, hedgehog].map((id) => find(match, id).bonus), [-3, 2, 0], "Weaken 2 and the hedgehog's 1, and Boost 2 for the weakest");
    play(match, "nocthra-roast", { monster: slime });
    assert.strictEqual(match.monsters.filter((m) => m.card === "nocthra-m1" && m.owner === 0).length, 1);
    play(match, "nocthra-spider");
    assert.strictEqual(find(match, weak).owner, 0);
    assert.strictEqual(find(match, strong).bonus, -4, "the hedgehog again, for the Power of the spider");
    match = rich("nocthra");
    const inkling = put(match, 0, "nocthra-m1", DOCK), moose = put(match, 0, "nocthra-moose", DOCK), empress = put(match, 0, "nocthra-empress", 1);
    const enemy = put(match, 1, "nocthra-m6", 0), docked = put(match, 1, "nocthra-m1", DOCK), beside = put(match, 1, "nocthra-m2", 0);
    match.sides[0].deck = Array(3).fill("cindra-m1");
    const energy = match.sides[0].energy;
    play(match, "nocthra-pact", { monster: inkling });
    assert.deepStrictEqual([match.sides[0].energy, match.sides[0].deck.length], [energy - 1 + 2, 1], "its Power as energy, and 2 cards");
    assert.strictEqual(find(match, enemy).bonus, -2);
    assert.strictEqual(match.monsters.filter((m) => m.card === "nocthra-m1" && m.owner === 0).length, 1);
    play(match, "nocthra-creep", { moon: 0 });
    assert.deepStrictEqual([enemy, beside, docked].map((id) => find(match, id).bonus), [-4, -2, 0]);
    play(match, "nocthra-eclipse");
    assert.deepStrictEqual(match.monsters.filter((m) => m.owner === 1).length, 1);
    assert.ok(find(match, empress) && find(match, moose), "only enemies");
    assert.match(refused(match, "nocthra-eclipse"), /more than one/);
  });

  const use = (match: Match, monster: number, target?: number, gear = false) => {
    const g = gear ? gearsOn(match, find(match, monster))[0] : undefined;
    const action = gear ? { type: "activate" as const, gear: g?.id, target } : { type: "activate" as const, monster, target };
    assert.strictEqual(whyNot(match, activeSeat(match), action), null, CARDS[gear ? g?.card : find(match, monster).card].name);
    return act(match, activeSeat(match), action);
  };
  const cannot = (match: Match, monster: number, target?: number, gear = false) => {
    const g = gear ? gearsOn(match, find(match, monster))[0] : undefined;
    return whyNot(match, activeSeat(match), gear ? { type: "activate", gear: g?.id, target } : { type: "activate", monster, target });
  };

  it("gives every 4th and 6th century monster and Gear an Action with a price, that does something", () => {
    for (const card of Object.values(CARDS)) {
      if ([4, 6].includes(card.century) && ["monster", "gear"].includes(card.type)) { assert.ok(card.action, card.name); }
      if (!card.action) { continue; }
      const { cost, recycle, exhaust, sacrifice, aim, showdown } = card.action;
      assert.ok(cost || recycle || exhaust || sacrifice, `${card.name} is free`);
      assert.strictEqual(sacrifice === "other", sacrifice !== undefined && aim === "other", card.name);
      if (recycle) { assert.deepStrictEqual(Object.keys(recycle), [card.planet], card.name); }
      // somewhere on a table like this it can be used
      const match = rich(card.planet ?? "cindra");
      const tired = ["cindra-goat", "vitrix-octopus", "cindra-mustang"].includes(card.id);
      const dockedGear = isDockGear(card);
      const self = put(match, 0, card.type === "gear" ? "cindra-m2" : card.id, card.id === "vitrix-leon" ? DOCK : 0, { gear: isEquipment(card) ? card.id : "", bonus: 1, surge: 1, tired: card.id === "cindra-goat" });
      if (dockedGear) { match.gears.push({ id: match.nextId++, owner: 0, card: card.id, on: DOCK, acts: 0, look: "" }); }
      put(match, 0, card.id === "cafe-herder" ? "cindra-mofu" : "cindra-m1", card.id === "vitrix-nyxara" ? DOCK : 0, { tired });
      put(match, 1, "nocthra-m1", showdown ? 0 : 1);
      if (card.id === "vitrix-lasso") { put(match, 1, "nocthra-m1", DOCK); } // to pull into the showdown
      match.sides[0].deck = ["cindra-m1", "cindra-m1"];
      Object.assign(match.sides[0], { lost: "cindra-m1", spent: "nocthra-goat", tricks: 1 });
      if (card.id === "nocthra-hat") { flipTo(match.sides[0], PLANET_PILE - 1); } // it flips the last one
      if (showdown) { match.showdown = { moon: 0, focus: 0, priority: 0, passes: 0, opening: true, done: false, passed: 0, chain: card.id === "vitrix-narwhal" ? [{ id: 0, seat: 1, card: "nocthra-dim", monster: self, source: -1 }] : [] }; }
      const uses = card.type === "gear" ? gearUsesOf(match, 0, match.gears[0]) : usesOf(match, 0, find(match, self));
      assert.ok(uses.length > 0, `${card.name} can't be used`);
      const before = JSON.stringify({ ...match, showdown: null });
      act(match, 0, uses[0]);
      if (showdown) { act(match, 1, { type: "pass" }); assert.strictEqual(match.showdown?.chain.length ?? 0, 0); }
      assert.notStrictEqual(JSON.stringify({ ...match, showdown: null }), before, card.name);
      const gain = ["nocthra-possum", "nocthra-censer"].includes(card.id) ? 3 : card.id === "cafe-caravan" ? 2 : 0;
      assert.ok(match.sides[0].energy === 20 - cost + gain, card.name);
      assert.strictEqual(match.sides[0].pile.length, recycle?.[card.planet] ?? 0, card.name);
    }
  });

  it("has Actions worth their price: Exhaust is a price itself, and only the strongest ask for Power", () => {
    const actions = Object.values(CARDS).filter(({ action, altOf }) => action && !altOf);
    const withPower = actions.filter(({ action }) => action.recycle);
    for (const { name, action } of actions) {
      assert.ok(action.cost <= (action.exhaust ? 1 : 2) || action.recycle || name === "Magpie Baron", name); // it takes a monster for good
      if (/\{ready\}/.test(action.effect)) { assert.ok(action.cost > 0 || action.recycle, `${name} could go on forever`); }
    }
    for (const planet of PLANET_IDS) { assert.ok(withPower.filter((card) => card.planet === planet).length <= 2, planet); }
  });

  it("5th century: travellers that look ahead, warp in, leave something behind, and Dock Gears", () => {
    const fresh = Object.values(CARDS).filter(({ century }) => century === 5);
    assert.strictEqual(fresh.filter(({ type }) => type === "monster").length, 7);
    assert.strictEqual(fresh.filter(({ type }) => type === "gear").length, 12);
    assert.ok(fresh.filter(({ type }) => type === "gear").every((c) => isDockGear(c)), "all 5th century Gears are standalone Dock Gears");
    assert.ok(fresh.every(({ planet, rarity }) => planet || rarity !== "common"), "the free cards stay as they are");

    let match = rich("cindra", "vitrix");
    const crystal = put(match, 0, "cindra-drone", 0), slime = put(match, 0, "vitrix-slime", 0);
    const weak = put(match, 1, "nocthra-m2", 1), strong = put(match, 1, "nocthra-m6", 1);
    match.sides[0].deck = ["cindra-m1"];
    const cards = match.sides[0].hand.length;
    play(match, "vitrix-star");
    assert.deepStrictEqual([crystal, slime, weak, strong].map((id) => find(match, id)), [undefined, undefined, undefined, undefined]);
    assert.strictEqual(match.sides[0].hand.length, cards + 1, "the slime draws");

    match = rich("cindra", "vitrix");
    const lone = put(match, 0, "cindra-drone", DOCK), small = put(match, 1, "nocthra-m2", 1), big = put(match, 1, "nocthra-m6", 1);
    play(match, "nocthra-roast", { monster: lone });
    assert.deepStrictEqual([find(match, small).damage, find(match, big).damage], [2, 0], "it bursts at the weakest enemy");

    const drone = put(match, 0, "vitrix-drone", 0);
    use(match, drone, big);
    assert.deepStrictEqual([find(match, big).damage, movesLeft(match, find(match, drone))], [1, 0]);

    match = rich("cindra");
    match.sides[0].deck = ["cindra-m1", "cindra-m2"];
    play(match, "cafe-scout");
    const scout = match.monsters.at(-1);
    assert.strictEqual(match.sides[0].deck.length, 2, "it has to get there first");
    scout.tired = false;
    act(match, 0, { type: "move", monster: scout.id, to: 0 });
    finishTurn(match);
    assert.strictEqual(match.sides[0].deck.length, 1, "it draws as it captures the moon");

    match = rich("cindra");
    const turret = put(match, 0, "cafe-turret", 0), near = put(match, 1, "nocthra-m6", 0), far = put(match, 1, "nocthra-m6", 1);
    assert.match(cannot(match, turret, far), /on its moon/);
    use(match, turret, near);
    assert.strictEqual(find(match, near).damage, 1);
    const golem = put(match, 0, "cafe-golem", DOCK);
    use(match, golem);
    assert.strictEqual(find(match, golem).shielded, true);
    find(match, golem).acts = 0;
    assert.match(cannot(match, golem), /already|Already/);
    const wraith = put(match, 0, "cafe-wraith", 1), before = power(match, near);
    act(match, 0, { type: "move", monster: wraith, to: 0 });
    assert.strictEqual(find(match, wraith).zone, 0, "it warps from moon to moon");
    assert.strictEqual(power(match, near), before - 1);
  });

  it("takes an Action's whole price, once per turn, from the turn it's played", () => {
    const match = rich("cindra");
    play(match, "cindra-gecko");
    const gecko = match.monsters.at(-1).id, enemy = put(match, 1, "nocthra-m6", 0);
    assert.match(cannot(match, enemy, gecko), /isn't your/);
    assert.match(cannot(match, gecko), /enemy/);
    assert.match(cannot(match, gecko, gecko), /enemy/);
    use(match, gecko, enemy);
    assert.strictEqual(find(match, enemy).damage, 1);
    assert.match(cannot(match, gecko, enemy), /Already used/);
    finishTurn(match); startTurn(match); finishTurn(match); startTurn(match);
    match.sides[0].energy = 0;
    assert.match(cannot(match, gecko, enemy), /Not enough energy/);
    match.sides[0].energy = 20;
    const mole = put(match, 0, "cindra-mole", DOCK), hydra = put(match, 0, "cindra-hydra", DOCK);
    for (let i = 0; i < 3; i++) { use(match, hydra, enemy); }
    assert.match(cannot(match, hydra, enemy), /Already used/);
    assert.deepStrictEqual([find(match, enemy).damage, power(match, mole), match.sides[0].pile.length], [6, 10, 3], "On Recycle works with Actions");
    play(match, "cindra-double", { monster: hydra });
    use(match, hydra, enemy);
    assert.strictEqual(find(match, enemy).damage, 8);

    put(match, 1, "nocthra-m1", 0);
    fund(match.sides[0], "vitrix");
    match.sides[0].pile = [...Array(PLANET_PILE).keys()];
    const octopus = put(match, 0, "vitrix-octopus", DOCK);
    find(match, mole).used = 1;
    assert.match(cannot(match, octopus), /1 Vitrix/);
  });

  it("exhausts who could still move, and only them", () => {
    const match = rich("nocthra");
    play(match, "nocthra-hen");
    const hen = match.monsters.at(-1).id, enemy = put(match, 1, "nocthra-m6", 0);
    assert.match(cannot(match, hen, enemy), /able to move/, "it just arrived");
    ready(find(match, hen));
    use(match, hen, enemy);
    assert.deepStrictEqual([movesLeft(match, find(match, hen)), find(match, enemy).bonus], [0, -1]);
    const barista = put(match, 0, "cafe-barista", DOCK);
    use(match, barista, hen);
    assert.strictEqual(movesLeft(match, find(match, hen)), 1);
    use(match, hen, enemy);
    assert.strictEqual(find(match, enemy).bonus, -2);
    const wearer = put(match, 0, "nocthra-m2", DOCK, { gear: "cafe-mug", pinned: true });
    match.sides[0].deck = ["cindra-m1"];
    assert.match(cannot(match, wearer, undefined, true), /able to move/);
    find(match, wearer).pinned = false;
    use(match, wearer, undefined, true);
    assert.strictEqual(match.sides[0].hand.length, 1);
    assert.match(cannot(match, wearer), /no Action/);
  });

  it("sacrifices first, and then does what was paid for", () => {
    const match = rich("nocthra");
    const vole = put(match, 0, "nocthra-vole", DOCK), slime = put(match, 0, "nocthra-slime", DOCK, { bonus: 3 }), cat = put(match, 0, "nocthra-cat", DOCK);
    match.sides[0].deck = ["cindra-m1"];
    assert.match(cannot(match, vole, vole), /another/);
    use(match, vole, slime);
    assert.deepStrictEqual([find(match, vole).bonus, find(match, slime), find(match, cat).bonus], [5, undefined, 1]);
    assert.ok(match.monsters.some((m) => m.card === "nocthra-m1"), "On Death works");
    assert.strictEqual(match.sides[0].hand.at(-1).card, "cindra-m1", "and a card");
    const crab = put(match, 0, "cindra-crab", DOCK), front = put(match, 1, "nocthra-m1", 0);
    use(match, crab, front);
    assert.deepStrictEqual([find(match, crab), find(match, front)], [undefined, undefined]);
  });

  it("trades your weakest other monster with Magpie Baron, keeping the Baron", () => {
    const match = rich("nocthra");
    const magpie = put(match, 0, "nocthra-magpie", 0), titan = put(match, 1, "mosshara-m6", 1);
    assert.match(cannot(match, magpie, titan), /no other monsters/);
    const older = put(match, 0, "nocthra-m1", DOCK), newer = put(match, 0, "nocthra-m1", 0), guard = put(match, 0, "nocthra-m6", DOCK);
    find(match, magpie).tired = true;
    assert.match(cannot(match, magpie, titan), /able to move/);
    ready(find(match, magpie));
    use(match, magpie, titan);
    assert.deepStrictEqual(
      [find(match, magpie), find(match, titan), find(match, newer), find(match, older), find(match, guard)].map((m) => [m.owner, m.zone]),
      [[0, 0], [0, DOCK], [1, DOCK], [0, DOCK], [0, DOCK]],
    );
    assert.strictEqual(movesLeft(match, find(match, magpie)), 0, "exhausted");
  });

  it("puts Actions on the chain in a showdown, where they can be answered", () => {
    const match = rich("cindra");
    fund(match.sides[1], "vitrix");
    const attacker = put(match, 0, "cindra-wombat", DOCK), pinger = put(match, 0, "cindra-gecko", DOCK, { gear: "cindra-skillet" });
    const hermit = put(match, 1, "vitrix-hermit", 0), narwhal = put(match, 1, "vitrix-narwhal", DOCK);
    act(match, 0, { type: "move", monster: attacker, to: 0 });
    assert.match(cannot(match, pinger, hermit), /Showdown Actions/);
    assert.match(cannot(match, pinger, hermit, true), /on its moon/);
    use(match, attacker);
    assert.deepStrictEqual([match.showdown.chain.length, power(match, attacker), activeSeat(match)], [1, 3, 1]);
    assert.match(whyNot(match, 1, { type: "play", card: give(match, 1, "vitrix-null") }), /answer an enemy Trick/);
    use(match, narwhal);
    act(match, 0, { type: "pass" });
    assert.deepStrictEqual([match.showdown.chain.length, power(match, attacker), match.sides[0].energy], [0, 3, 19], "stopped, but paid for");
    use(match, hermit, attacker);
    act(match, 0, { type: "pass" });
    assert.deepStrictEqual([find(match, attacker).zone, match.showdown], [DOCK, null]);
  });

  it("moves with Actions: across the moons into an attack, and home again", () => {
    const match = rich("vitrix");
    const penguin = put(match, 0, "vitrix-penguin", DOCK), minnow = put(match, 0, "vitrix-m2", 0, { used: 1, gear: "vitrix-skates" });
    const enemy = put(match, 1, "nocthra-m1", 1);
    assert.match(cannot(match, penguin, penguin), /on a moon/);
    use(match, penguin, minnow);
    assert.strictEqual(match.showdown.moon, 1);
    passThrough(match);
    assert.deepStrictEqual([find(match, enemy), find(match, minnow).zone], [undefined, 1]);
    use(match, minnow, undefined, true);
    assert.deepStrictEqual([find(match, minnow).zone, movesLeft(match, find(match, minnow))], [DOCK, 2]);
  });

  it("gives the 1-cost monsters small effects of their planet", () => {
    const match = table();
    const tortoise = put(match, 1, "nocthra-m6", DOCK), crab = put(match, 1, "nocthra-m2", 0);
    play(match, "cindra-m1");
    assert.deepStrictEqual([tortoise, crab].map((id) => find(match, id).damage), [1, 0], "Cinder Chick hits the strongest");

    play(match, "vitrix-m1");
    const dewdrop = match.monsters.at(-1).id;
    assert.strictEqual(movesLeft(match, find(match, dewdrop)), 0);
    play(match, "mosshara-seeds");
    assert.strictEqual(movesLeft(match, find(match, dewdrop)), 1, "a Trick readies it");
    act(match, 0, { type: "move", monster: dewdrop, to: 1 });
    play(match, "cindra-rain");
    assert.strictEqual(movesLeft(match, find(match, dewdrop)), 1, "and again after a move");

    const inkling = put(match, 0, "nocthra-m1", DOCK);
    play(match, "nocthra-roast", { monster: inkling });
    assert.deepStrictEqual([tortoise, crab].map((id) => find(match, id).pinned), [true, false], "Shadeling pins in the dock");

    const cub = put(match, 0, "mosshara-cub", DOCK);
    play(match, "nocthra-roast", { monster: match.monsters.find((m) => m.card === "mosshara-m1").id });
    assert.strictEqual(power(match, cub), 2, "a Thornling feeds the weakest");
  });

  it("lets the café's own monsters help the others", () => {
    const match = table();
    const cub = put(match, 0, "mosshara-cub", DOCK), golem = put(match, 0, "cindra-m4", DOCK);
    play(match, "cafe-m2");
    assert.deepStrictEqual([power(match, cub), power(match, golem)], [1, 7], "Espresso Cat surges the strongest");
    play(match, "cafe-m3");
    assert.deepStrictEqual([power(match, cub), power(match, golem)], [2, 7], "Kettle Hound boosts the weakest");
    const ram = put(match, 0, "cafe-m5", DOCK), cake = put(match, 0, "cafe-m6", DOCK);
    put(match, 1, "nocthra-m6", 0);
    act(match, 0, { type: "move", monster: ram, to: 0 });
    assert.strictEqual(power(match, ram), 8);
    passThrough(match);
    play(match, "nocthra-roast", { monster: cake });
    assert.deepStrictEqual([power(match, cub), power(match, golem)], [3, 8], "a slice of Torte Colossus for everyone");
  });

  it("lets a weakened monster go when its Surge or Shell ends", () => {
    const match = table();
    const crab = put(match, 0, "nocthra-m2", 0, { bonus: -4, surge: 2 });
    finishTurn(match);
    assert.strictEqual(find(match, crab), undefined);
    const shell = put(match, 0, "nocthra-m2", 0, { bonus: -4 });
    assert.strictEqual(power(match, shell), 1);
    startTurn(match);
    finishTurn(match);
    startTurn(match);
    assert.strictEqual(find(match, shell), undefined);
  });

  it("Equipment: stacks multiple Gears, plays to ally or dock, detaches on death/return, and re-equips", () => {
    const match = rich("cindra", "vitrix");
    const ally = put(match, 0, "cindra-m1", DOCK);
    // Play Equipment directly onto ally, then stack a second Equipment on the same monster
    play(match, "cindra-g", { monster: ally });
    play(match, "vitrix-helm", { monster: ally });
    assert.strictEqual(gearsOn(match, find(match, ally)).length, 2);
    assert.strictEqual(power(match, ally), CARDS["cindra-m1"].power + CARDS["cindra-g"].power + CARDS["vitrix-helm"].power);
    assert.strictEqual(find(match, ally).shielded, true);

    // Play a third Equipment unattached into the dock: inactive until equipped
    play(match, "vitrix-glass");
    const dockedGlass = dockGears(match, 0).find((g) => g.card === "vitrix-glass");
    assert.ok(dockedGlass && dockedGlass.on === DOCK);
    assert.strictEqual(costOf(match, 0, CARDS["cindra-t2"]), CARDS["cindra-t2"].cost, "unattached Equipment is inactive");

    // Equip from dock onto ally
    const energyBefore = match.sides[0].energy;
    act(match, 0, { type: "equip", gear: dockedGlass.id, monster: ally });
    assert.strictEqual(dockedGlass.on, ally);
    assert.strictEqual(match.sides[0].energy, energyBefore - CARDS["vitrix-glass"].equip.cost);
    assert.strictEqual(costOf(match, 0, CARDS["cindra-t2"]), CARDS["cindra-t2"].cost - 1, "active once equipped");
    // Cannot re-equip already attached Equipment
    assert.match(whyNot(match, 0, { type: "equip", gear: dockedGlass.id, monster: ally }), /already attached/);

    // When wearer dies, all 3 attached Gears detach into their owner's dock
    play(match, "nocthra-roast", { monster: ally });
    assert.strictEqual(find(match, ally), undefined);
    assert.strictEqual(dockGears(match, 0).length, 3);
    assert.strictEqual(costOf(match, 0, CARDS["cindra-t2"]), CARDS["cindra-t2"].cost, "inactive again after detaching");

    // Safety Net keeps Equipment attached when returning to dock; Return Ticket detaches Equipment
    const survivor = put(match, 0, "cindra-m1", 0);
    act(match, 0, { type: "equip", gear: dockedGlass.id, monster: survivor });
    play(match, "mosshara-net", { moon: 0 });
    play(match, "nocthra-roast", { monster: survivor });
    assert.strictEqual(find(match, survivor).zone, DOCK);
    assert.strictEqual(dockedGlass.on, survivor, "Safety Net preserves attached Equipment");
    play(match, "nocthra-ticket", { monster: survivor });
    play(match, "nocthra-roast", { monster: survivor });
    assert.strictEqual(find(match, survivor), undefined);
    assert.strictEqual(dockedGlass.on, DOCK, "Return Ticket detaches Equipment to dock");

    // Stolen monster returns Equipment to original owner's dock on death
    const stolen = put(match, 0, "cindra-m1", DOCK);
    act(match, 0, { type: "equip", gear: dockedGlass.id, monster: stolen });
    assert.strictEqual(dockedGlass.owner, 0);
    finishTurn(match);
    startTurn(match);
    match.sides[1].energy = 20;
    fund(match.sides[1], "nocthra");
    act(match, 1, { type: "play", card: give(match, 1, "nocthra-spider") });
    assert.strictEqual(find(match, stolen).owner, 1);
    act(match, 1, { type: "play", card: give(match, 1, "nocthra-roast"), monster: stolen });
    assert.strictEqual(dockedGlass.on, DOCK);
    assert.strictEqual(dockedGlass.owner, 0, "Equipment returns to its original owner's dock");

    // Equip is forbidden during a showdown
    finishTurn(match);
    startTurn(match);
    match.sides[0].energy = 20;
    const fighter = put(match, 0, "cindra-m2", DOCK);
    put(match, 1, "nocthra-m6", 0);
    act(match, 0, { type: "move", monster: fighter, to: 0 });
    assert.ok(match.showdown);
    assert.strictEqual(equipUsesOf(match, 0, dockedGlass).length, 0);
    assert.match(whyNot(match, 0, { type: "equip", gear: dockedGlass.id, monster: fighter }), /showdown/);
  });

  it("5th century Dock Gears: all 12 standalone Dock Gears work from the dock", () => {
    // Cindra: Ember Brazier, Starlight Mortar, Nova Furnace
    let match = rich("cindra");
    play(match, "cindra-brazier");
    play(match, "cindra-cannon");
    play(match, "cindra-furnace");
    const attacker = put(match, 0, "cindra-m2", DOCK), enemy = put(match, 1, "nocthra-m6", 0);
    const mortar = dockGears(match, 0).find((g) => g.card === "cindra-cannon");
    act(match, 0, { type: "activate", gear: mortar.id, target: enemy });
    assert.strictEqual(find(match, enemy).damage, 1, "Starlight Mortar pings an enemy on a moon");
    act(match, 0, { type: "move", monster: attacker, to: 0 });
    assert.strictEqual(find(match, attacker).surge, 1, "Ember Brazier gives attacking monster Surge 1");
    passThrough(match);
    // Nova Furnace triggers on recycling Power
    match.monsters = match.monsters.filter((m) => m.owner === 0);
    const enemy2 = put(match, 1, "nocthra-m6", 1), onMoon = put(match, 0, "cindra-m1", 0);
    play(match, "cindra-cannon"); // recycles 1 Cindra Power -> fires Nova Furnace
    assert.strictEqual(find(match, enemy2).damage, 1, "Nova Furnace damages strongest enemy");
    assert.strictEqual(find(match, onMoon).surge, 1, "Nova Furnace gives monsters on moons Surge 1");

    // Vitrix: Pocket Astrolabe, Tide Beacon, Lunar Orrery
    match = rich("vitrix");
    play(match, "vitrix-astrolabe");
    play(match, "vitrix-beacon");
    play(match, "vitrix-orrery");
    const astrolabe = dockGears(match, 0).find((g) => g.card === "vitrix-astrolabe");
    match.sides[0].deck = ["cindra-m1", "cindra-m2", "cindra-m4"];
    act(match, 0, { type: "activate", gear: astrolabe.id });
    assert.strictEqual(match.sides[0].looking.length, 2, "Pocket Astrolabe looks at top 2");
    act(match, 0, { type: "pick", card: match.sides[0].looking[0].id });
    assert.strictEqual(costOf(match, 0, CARDS["vitrix-slip"]), CARDS["vitrix-slip"].cost - 1, "Tide Beacon discounts first Trick");
    assert.strictEqual(costOf(match, 0, CARDS["vitrix-t2"]), 1, "Tide Beacon minimum cost is 1");
    const allyMoon = put(match, 0, "vitrix-m1", 0);
    put(match, 1, "nocthra-m6", 0);
    match.showdown = { moon: 0, focus: 0, priority: 0, passes: 0, opening: false, done: false, passed: 0, chain: [] };
    const handBefore = match.sides[0].hand.length;
    play(match, "vitrix-slip", { monster: allyMoon });
    assert.strictEqual(find(match, allyMoon).shielded, true, "Lunar Orrery shields weakest ally on that moon");
    assert.strictEqual(match.sides[0].hand.length, handBefore + 1, "Lunar Orrery draws 1 on showdown Trick");

    // Mosshara: Starlight Sprinkler, Moonvine Trellis, Orbital Greenhouse
    match = rich("mosshara");
    play(match, "mosshara-watering");
    play(match, "mosshara-trellis");
    play(match, "mosshara-greenhouse");
    const weak = put(match, 0, "mosshara-m1", 0), strong = put(match, 0, "mosshara-m4", 0);
    assert.strictEqual(power(match, weak), CARDS["mosshara-m1"].power + 1, "Moonvine Trellis gives +1 when 2+ allies on moons");
    assert.strictEqual(power(match, strong), CARDS["mosshara-m4"].power + 1);
    finishTurn(match);
    const thorn = match.monsters.find((m) => m.card === "mosshara-m1" && m.zone === DOCK);
    assert.ok(thorn && thorn.armor === 1, "Orbital Greenhouse summons Thornling with Armor 1 at turn end");
    startTurn(match);
    finishTurn(match);
    startTurn(match);
    assert.strictEqual(find(match, weak).bonus + thorn.bonus, 1, "Starlight Sprinkler boosts weakest monster at turn start");

    // Nocthra: Shadow Chime, Eclipse Censer, Hollow Reliquary
    match = rich("nocthra");
    play(match, "nocthra-chime");
    play(match, "nocthra-censer");
    play(match, "nocthra-shrine");
    const foeMoon = put(match, 1, "cindra-m4", 0), foeTiny = put(match, 1, "cindra-m1", 0), foeDock = put(match, 1, "cindra-m4", DOCK);
    assert.strictEqual(power(match, foeMoon), CARDS["cindra-m4"].power - 1, "Hollow Reliquary gives -1 Power to enemies on moons");
    assert.strictEqual(power(match, foeTiny), 1, "Hollow Reliquary minimum Power is 1");
    assert.strictEqual(power(match, foeDock), CARDS["cindra-m4"].power, "Hollow Reliquary does not affect docked enemies");
    const sacrifice = put(match, 0, "nocthra-m1", DOCK);
    const censer = dockGears(match, 0).find((g) => g.card === "nocthra-censer");
    match.sides[0].deck = ["nocthra-m2", "nocthra-m2"];
    const eBefore = match.sides[0].energy, hBefore = match.sides[0].hand.length;
    act(match, 0, { type: "activate", gear: censer.id, target: sacrifice });
    assert.strictEqual(find(match, sacrifice), undefined, "Eclipse Censer destroys the chosen ally");
    assert.strictEqual(match.sides[0].energy, eBefore - 1 + 3, "Eclipse Censer nets +2 energy (costs 1, gains 3)");
    assert.strictEqual(match.sides[0].hand.length, hBefore + 2, "Eclipse Censer draws 2");
    assert.strictEqual(find(match, foeDock).bonus, -2, "Shadow Chime weakens strongest enemy when an ally falls");
  });

  it("lets both co-op players share focus and priority in showdowns, requiring both to pass", () => {
    const base = createMatch([["cindra", "vitrix"], ["mosshara", "nocthra"]], [["cindra-m1", "cindra-m2"], ["mosshara-m1", "mosshara-m2"]], 0);
    const partnerDeal = createMatch([["vitrix", "cindra"], ["mosshara", "nocthra"]], [["vitrix-m1", "vitrix-m2"], []], 0);
    base.partner = partnerDeal.sides[0];
    base.partner.hand = [];
    base.partner.deck = ["vitrix-m1", "vitrix-m2"];
    base.partner.pile = base.partner.pile.slice(6); // 6 flipped planets
    base.partner.energy = 10;
    base.sides[0].hand = [];
    base.sides[0].deck = ["cindra-m1", "cindra-m2"];
    base.sides[0].pile = base.sides[0].pile.slice(6);
    base.sides[0].energy = 10;
    base.sides[1].energy = 10;
    base.sides[0].charms = ["spring"];
    base.partner.charms = ["spring"];

    const a1 = put(base, 0, "cindra-m2", DOCK);
    const a2 = put(base, 0, "cindra-m1", DOCK);
    const e1 = put(base, 1, "mosshara-m4", 0);
    const leadWrap = base.nextId++;
    base.sides[0].hand.push({ id: leadWrap, card: "vitrix-wrap" });
    const partnerWrap = base.nextId++;
    base.partner.hand.push({ id: partnerWrap, card: "vitrix-wrap" });
    const partnerTank = base.nextId++;
    base.partner.hand.push({ id: partnerTank, card: "cindra-tank" });

    // Outside a showdown, partner (crew 1) cannot act while lead (crew 0) plays
    assert.ok(whyNot(base, 0, { type: "play", card: partnerWrap, monster: a1 }, 1));

    // Lead attacks -> starts showdown with shared focus/priority on seat 0
    act(base, 0, { type: "move", monster: a1, to: 0 }, 0);
    assert.ok(base.showdown && base.showdown.passed === 0 && base.showdown.opening);

    // Partner cannot drag in extra attackers during opening, but lead can
    assert.ok(whyNot(base, 0, { type: "move", monster: a2, to: 0 }, 1));
    assert.strictEqual(whyNot(base, 0, { type: "move", monster: a2, to: 0 }, 0), null);

    // Partner passes first: showdown stays on seat 0, opening stays true, partner cannot pass twice
    act(base, 0, { type: "pass" }, 1);
    assert.deepStrictEqual([base.showdown.priority, base.showdown.passed, base.showdown.opening], [0, 2, true]);
    assert.strictEqual(whyNot(base, 0, { type: "pass" }, 1), "You already passed");

    // Lead drags in another monster during opening -> resets passed so partner gets another look
    act(base, 0, { type: "move", monster: a2, to: 0 }, 0);
    assert.strictEqual(base.showdown.passed, 0);
    assert.strictEqual(whyNot(base, 0, { type: "play", card: partnerWrap, monster: a1 }, 1), null);

    // Partner plays Bubble Wrap from their own hand & energy; crew 1 is tagged on chain & event
    const leadEnergyBefore = base.sides[0].energy, partnerEnergyBefore = base.partner.energy;
    const partnerDeckBefore = base.partner.deck.length, leadHandBefore = base.sides[0].hand.length;
    const playEvents = act(base, 0, { type: "play", card: partnerWrap, monster: a1 }, 1);
    assert.strictEqual(playEvents.find((e) => e.type === "play")?.crew, 1);
    assert.strictEqual(base.lead, 0, "lead does not change during showdown");
    assert.strictEqual(base.sides[0].energy, leadEnergyBefore, "lead energy untouched");
    assert.strictEqual(base.partner.energy, partnerEnergyBefore - CARDS["vitrix-wrap"].cost, "partner paid");
    assert.strictEqual(base.showdown.chain.at(-1)?.crew, 1);
    assert.strictEqual(base.showdown.priority, 1);
    assert.strictEqual(base.showdown.passed, 0);
    // Once-per-turn Clock Spring charm fired and synced back to lead via SHARED
    assert.ok(base.sides[0].fired.includes("spring"));

    // Bot simulating nextAction during co-op showdown must not loop or mutate live partner
    const partnerSnapshot = JSON.stringify(base.partner);
    nextAction(base, 1);
    assert.strictEqual(JSON.stringify(base.partner), partnerSnapshot, "bot simulation does not mutate live partner");

    // Enemy passes -> partner's Bubble Wrap resolves and draws into PARTNER's hand, not lead's
    const resolveEvents = act(base, 1, { type: "pass" });
    assert.strictEqual(resolveEvents.find((e) => e.type === "resolve")?.crew, 1);
    assert.strictEqual(find(base, a1).shielded, true);
    assert.strictEqual(base.sides[0].hand.length, leadHandBefore, "lead did not draw");
    assert.strictEqual(base.partner.deck.length, partnerDeckBefore - 1, "partner drew from partner deck");
    assert.strictEqual(base.showdown.priority, 1, "focus moved to enemy after chain emptied");

    // Enemy passes focus back to seat 0 -> now BOTH must pass to clash, or either can play
    act(base, 1, { type: "pass" });
    assert.deepStrictEqual([base.showdown.priority, base.showdown.passes, base.showdown.passed], [0, 1, 0]);

    // Partner plays Empty the Tank -> spends partner's remaining energy (up to 5) on resolution
    const partnerEnergyPreTank = base.partner.energy;
    act(base, 0, { type: "play", card: partnerTank, monster: e1 }, 1);
    act(base, 1, { type: "pass" }); // resolves partner's Empty the Tank
    assert.strictEqual(base.partner.energy, Math.max(0, partnerEnergyPreTank - 1 - 5), "partner paid Empty the Tank");
    assert.strictEqual(base.sides[0].energy, leadEnergyBefore, "lead energy still untouched");
    // If enemy died, showdown ended cleanly; otherwise verify both-pass clash and leavePartner reset
    if (base.showdown) {
      act(base, 1, { type: "pass" });
      act(base, 0, { type: "pass" }, 0);
      assert.strictEqual(base.showdown.passed, 1);
      // Partner leaves mid-showdown -> passed resets so remaining solo player isn't stuck
      leavePartner(base, 1);
      assert.strictEqual(base.partner, null);
      assert.strictEqual(base.showdown.passed, 0);
      act(base, 0, { type: "pass" });
      assert.strictEqual(base.showdown.done, true);
      clash(base, 0);
    }

    // Start next turn resets partner.tricks/echo/fired as well
    const coop2 = createMatch([["cindra", "vitrix"], ["mosshara", "nocthra"]], [[], []], 0);
    coop2.partner = createMatch([["vitrix", "cindra"], ["mosshara", "nocthra"]], [[], []], 0).sides[0];
    coop2.partner.tricks = 3;
    coop2.partner.echo = true;
    coop2.partner.fired = ["spring"];
    startTurn(coop2);
    assert.deepStrictEqual([coop2.partner.tricks, coop2.partner.echo, coop2.partner.fired], [0, false, []]);
  });

  it("knows who really can't do more than pass in a showdown, and who only looks like they could", () => {
    const attack = () => {
      const match = table();
      fund(match.sides[0], "cindra", "vitrix");
      const mine = put(match, 0, "cindra-m2", DOCK), theirs = put(match, 1, "mosshara-m4", 0);
      act(match, 0, { type: "move", monster: mine, to: 0 });
      return { match, mine, theirs };
    };
    const { match, theirs } = attack();
    assert.ok(!canRespond(match) && !mayRespond(match), "no cards");
    give(match, 0, "cindra-m1");
    give(match, 0, "cafe-t1");
    assert.ok(!canRespond(match) && mayRespond(match), "no Showdown Tricks, but nobody else knows");
    give(match, 0, "cindra-bite");
    assert.ok(!canRespond(match), "nobody is damaged");
    find(match, theirs).damage = 1;
    assert.ok(canRespond(match));
    match.sides[0].energy = CARDS["cindra-bite"].cost - 1;
    assert.ok(!canRespond(match), "too expensive");

    const crab = attack();
    put(crab.match, 0, "cindra-crab", DOCK, { tired: true });
    assert.ok(canRespond(crab.match), "a Showdown Action");

    const pair = attack();
    pair.match.partner = createMatch([["vitrix", "cindra"], ["mosshara", "nocthra"]], [[], []], 0).sides[0];
    pair.match.partner.energy = 20;
    assert.ok(!canRespond(pair.match, 0) && !canRespond(pair.match, 1));
    const late = put(pair.match, 0, "cindra-m1", DOCK);
    assert.ok(canRespond(pair.match, 0) && !canRespond(pair.match, 1), "only the attacker can add monsters");
    find(pair.match, late).tired = true;
    pair.match.partner.hand.push({ id: pair.match.nextId++, card: "vitrix-wrap" });
    assert.ok(!canRespond(pair.match, 0) && canRespond(pair.match, 1), "each has their own hand");
  });

  it("always ends when two bots play", () => {
    for (let n = 0; n < 20; n++) {
      const pairs = [[PLANET_IDS[n % 4], PLANET_IDS[(n + 1) % 4]], [PLANET_IDS[(n + 2) % 4], PLANET_IDS[(n + 3) % 4]]];
      const match = createMatch(pairs, pairs.map((pair) => n % 3 ? buildDeck(pair, Math.random) : starterDeck(pair)), n % 2, pairs.map((pair) => autoEnergy(starterDeck(pair), {})));
      while (match.winner === -1) {
        assert.ok(match.round < 25);
        startTurn(match);
        if (match.winner !== -1) { break; }
        for (let action; (action = nextAction(match, activeSeat(match)));) {
          assert.strictEqual(whyNot(match, activeSeat(match), action), null);
          act(match, activeSeat(match), action);
          if (match.showdown?.done) { clash(match, match.showdown.moon); }
        }
        assert.strictEqual(match.showdown, null);
        for (const m of match.monsters) { assert.ok(CARDS[m.card]); }
        finishTurn(match);
      }
    }
  });
});
