import assert from "assert";
import { nextAction } from "../src/shared/bot.js";
import { CARDS, PLANET_IDS, baseOf, explain, isMofu, totalCost, type PlanetId } from "../src/shared/cards.js";
import { DECK_MIN, autoDeck, boosterPool, buildDeck, copiesIn, copiesOf, whyNotAdd, whyNotDeck } from "../src/shared/collection.js";
import {
  DOCK, act, activeSeat, clash, createMatch, finishTurn, gearsOn, hidden, movesLeft, passThrough, powerOf, startTurn, whyNot, type Match,
} from "../src/shared/rules.js";

/** The 7th century: space ninjas and samurai, with Stealth and alternate pictures. */
describe("7th century", () => {
  const SET = Object.values(CARDS).filter(({ century, type }) => century === 7 && type !== "energy");
  let match: Match;

  /** Seat 0's turn. Both sides have one color, all its planets and lots of energy. */
  function table(mine: PlanetId = "cindra", theirs: PlanetId = "nocthra") {
    match = createMatch([[mine, mine], [theirs, theirs]], [Array(12).fill("cindra-m1"), Array(12).fill("nocthra-m1")], 0);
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
    if (gear) { match.gears.push({ id: match.nextId++, owner, card: gear, on: id, acts: 0, look: "" }); }
    return id;
  };
  const find = (id: number) => match.monsters.find((m) => m.id === id);
  const power = (id: number) => powerOf(match, find(id));
  type Target = { monster?: number; moon?: number };
  const hold = (seat: number, card: string) => {
    const id = match.nextId++;
    match.sides[seat].hand.push({ id, card });
    return id;
  };
  /** Whoever's move it is plays it. Returns the new monster's id, if it is one. */
  const play = (card: string, target: Target = {}) => {
    const seat = activeSeat(match), action = { type: "play" as const, card: hold(seat, card), ...target };
    assert.strictEqual(whyNot(match, seat, action), null, card);
    const events = act(match, seat, action);
    return events.find((e) => e.type === "play")?.monster;
  };
  const refused = (card: string, target: Target = {}) => {
    const seat = activeSeat(match), id = hold(seat, card), reason = whyNot(match, seat, { type: "play", card: id, ...target });
    match.sides[seat].hand = match.sides[seat].hand.filter((c) => c.id !== id);
    return reason ?? "";
  };
  const use = (monster: number, target?: number, gear = false) => {
    const gearId = gear ? gearsOn(match, find(monster))[0]?.id : undefined;
    const action = gear ? { type: "activate" as const, gear: gearId, target } : { type: "activate" as const, monster, target };
    assert.strictEqual(whyNot(match, activeSeat(match), action), null);
    return act(match, activeSeat(match), action);
  };
  const pass = () => act(match, activeSeat(match), { type: "pass" });
  const attack = (id: number, to = 0) => act(match, match.turn, { type: "move", monster: id, to });
  const hand = (seat = 0) => match.sides[seat].hand.map(({ card }) => card);
  const docked = (seat = 0) => match.monsters.filter((m) => m.owner === seat && m.zone === DOCK).map(({ card }) => card);
  /** Ends the turn, and starts the other player's, who then has lots of everything too. */
  const next = () => {
    finishTurn(match);
    startTurn(match);
    rich();
  };

  it("is 52 cards: 40 with a planet, a second picture of each planet's flagship, a Mofu for each, their herder and the doctor, and a sword and a bolt for everyone", () => {
    assert.strictEqual(SET.length, 52);
    assert.deepStrictEqual(SET.filter(({ planet }) => !planet).map(({ id, type, rarity }) => [id, type, rarity]), [["cafe-sword", "gear", "super"], ["cafe-thunder", "trick", "super"], ["cafe-herder", "monster", "super"]]);
    for (const planet of PLANET_IDS) {
      const cards = SET.filter((card) => card.planet === planet && !card.altOf && card.rarity !== "super");
      assert.strictEqual(cards.length, 10);
      assert.ok(cards.filter(({ type }) => type === "monster").length >= 5, planet);
      // one is big, and it's a rare
      const big = cards.filter((card) => card.type === "monster" && totalCost(card) > 8);
      assert.deepStrictEqual(big.map(({ rarity }) => rarity), ["rare"], planet);
      assert.deepStrictEqual(SET.filter(({ altOf }) => altOf === big[0].id).map(({ rarity }) => rarity), ["super"], planet);
    }
    assert.ok(SET.filter((card) => card.abilities?.stealth && !card.altOf).length <= 8, "only a few have Stealth");
  });

  it("has a Mofu per planet: a super rare for exactly 2 energy that boosters hold", () => {
    for (const planet of PLANET_IDS) {
      const mofu = CARDS[`${planet}-mofu`];
      assert.deepStrictEqual([mofu.type, mofu.rarity, mofu.cost, totalCost(mofu)], ["monster", "super", 2, 2], planet);
      assert.ok(boosterPool(planet, "super").includes(mofu) && !boosterPool(PLANET_IDS.find((id) => id !== planet), "super").includes(mofu));
    }
    // Hinoko: Ambush, and every kill makes it stronger for good
    table();
    const hinoko = play("cindra-mofu"), prey = put(1, "nocthra-m1", 0);
    Object.assign(find(prey), { dazed: true });
    attack(hinoko);
    passThrough(match);
    clash(match, 0);
    assert.strictEqual(find(prey), undefined);
    assert.strictEqual(power(hinoko), 4);
    // Koyuki: a Trick of yours is another plate on its coat
    table("vitrix", "nocthra");
    const koyuki = put(0, "vitrix-mofu", DOCK), other = put(0, "vitrix-m1", DOCK);
    const trick = Object.values(CARDS).find((card) => card.type === "trick" && card.planet === "vitrix" && card.aim === "ally" && !card.showdown);
    play(trick.id, { monster: other });
    assert.strictEqual(find(koyuki).armor, 1, trick.id);
    // Wakaba: one more of it for a new moon, and none for a moon that's yours already
    table("mosshara", "nocthra");
    const wakaba = put(0, "mosshara-mofu", DOCK);
    attack(wakaba, 1);
    finishTurn(match);
    assert.deepStrictEqual(docked(), ["mosshara-mofu"]);
    // Kage: whoever stands there with it comes out weaker
    table("cindra", "nocthra");
    const kage = put(1, "nocthra-mofu", 0), strong = put(0, "cindra-m6", DOCK), was = power(strong);
    attack(strong);
    passThrough(match);
    clash(match, 0);
    assert.strictEqual(find(kage), undefined);
    assert.strictEqual(power(strong), was - 1);
  });

  it("has a herder who calls a Mofu of each color, and whistles all of them ready", () => {
    const mofus = () => docked().filter((card) => isMofu(card));
    const mixed = () => { match.sides[0].energies = match.sides[0].energies.map((_, i) => `${i < 6 ? "cindra" : "mosshara"}-e1`); };
    table();
    mixed();
    const other = put(0, "cindra-m1", DOCK, { tired: true }), herder = play("cafe-herder");
    assert.deepStrictEqual(mofus(), ["cindra-mofu", "mosshara-mofu"]);
    const [hinoko, wakaba] = match.monsters.filter(({ card }) => isMofu(card)).map(({ id }) => id);
    assert.deepStrictEqual([movesLeft(match, find(hinoko)), movesLeft(match, find(wakaba)), power(hinoko), power(wakaba)], [1, 0, 2, 1], "Ambush works, the others rest");
    // the whistle works at once, on Mofus only, and once a turn
    const energy = match.sides[0].energy;
    use(herder);
    assert.strictEqual(match.sides[0].energy, energy - CARDS["cafe-herder"].action.cost);
    assert.deepStrictEqual([hinoko, wakaba, other, herder].map((id) => [movesLeft(match, find(id)), find(id).surge]), [[1, 1], [1, 1], [0, 0], [0, 0]]);
    assert.ok(whyNot(match, 0, { type: "activate", monster: herder }));
    // a new moon each, and one more Wakaba for hers
    attack(hinoko, 0);
    attack(wakaba, 1);
    finishTurn(match);
    assert.strictEqual(match.sides[0].score, 2);
    assert.deepStrictEqual(mofus(), ["mosshara-mofu"]);
    assert.deepStrictEqual([power(hinoko), power(wakaba)], [2, 1], "the Surge is over");
    // with one color it's two of the same, whatever planets the side is said to have
    table("nocthra", "cindra");
    match.sides[0].planets = ["nocthra", "vitrix"];
    play("cafe-herder");
    assert.deepStrictEqual(mofus(), ["nocthra-mofu", "nocthra-mofu"]);
    // a full dock takes no more
    table();
    for (let i = 0; i < 6; i++) { put(0, "cindra-m1", DOCK); }
    play("cafe-herder");
    assert.deepStrictEqual(mofus(), ["cindra-mofu"]);
    // it needs a Mofu to whistle for, one that has moved can move again, and a pinned one stays where it is
    table();
    const alone = put(0, "cafe-herder", DOCK);
    assert.strictEqual(whyNot(match, 0, { type: "activate", monster: alone }), "You have no Mofus");
    const theirs = put(1, "nocthra-mofu", DOCK, { tired: true });
    assert.ok(whyNot(match, 0, { type: "activate", monster: alone }), "the enemy's don't count");
    const moved = put(0, "vitrix-mofu", 1, { used: 1 }), pinned = put(0, "cindra-mofu", DOCK, { pinned: true });
    use(alone);
    assert.deepStrictEqual([moved, pinned].map((id) => movesLeft(match, find(id))), [1, 0]);
    assert.deepStrictEqual([find(theirs).tired, find(theirs).surge], [true, 0]);
    // the card says which Mofus there are, and only cards that name them do
    const told = (id: string) => explain(CARDS[id]).filter(({ name }) => name === "Mofu").map(({ meaning }) => meaning);
    assert.ok(["Hinoko", "Koyuki", "Wakaba", "Kage"].every((name) => told("cafe-herder")[0].includes(name)));
    assert.deepStrictEqual(told("cindra-mofu"), []);
    for (const planet of PLANET_IDS) { assert.ok(boosterPool(planet, "super").includes(CARDS["cafe-herder"])); }
  });

  it("keeps an alternate picture the same card in everything but its looks", () => {
    for (const alt of SET.filter(({ altOf }) => altOf)) {
      const { id: _a, rarity: _b, altOf, ...rest } = alt, { id: _c, rarity: _d, ...base } = CARDS[altOf];
      assert.deepStrictEqual(rest, base);
      assert.ok(boosterPool(alt.planet, "super").includes(alt), "it's in boosters");
    }
    // and it does the same
    for (const card of ["nocthra-shogun", "nocthra-shogun-alt"]) {
      table("nocthra", "cindra");
      const enemy = put(1, "cindra-m6", DOCK), id = play(card);
      assert.strictEqual(power(enemy), 6, card);
      Object.assign(find(id), { zone: 1 });
      find(enemy).zone = 1;
      use(id);
      assert.strictEqual(power(enemy), 4, card);
    }
  });

  it("counts both pictures as one card in a deck", () => {
    const owned: Record<string, number> = { "cindra-ronin": 2, "cindra-ronin-alt": 2 };
    assert.strictEqual(whyNotAdd(["cindra-ronin"], "cindra-ronin-alt", owned), null);
    assert.match(whyNotAdd(["cindra-ronin", "cindra-ronin-alt"], "cindra-ronin-alt", owned), /2 copies at most/);
    assert.match(whyNotAdd(["cindra-ronin", "cindra-ronin"], "cindra-ronin-alt", owned), /2 copies at most/);
    const rest = buildDeck(["cindra", "vitrix"], () => 0.5).filter((id) => baseOf(id) !== "cindra-ronin").slice(0, DECK_MIN - 2);
    for (const id of rest) { owned[id] = 2; }
    assert.strictEqual(whyNotDeck([...rest, "cindra-ronin", "cindra-ronin-alt"], owned), null);
    assert.match(whyNotDeck([...rest, "cindra-ronin", "cindra-ronin", "cindra-ronin-alt"], owned), /2 copies of a card at most/);
    const deck = autoDeck(owned, ["cindra", "vitrix"]);
    assert.ok(copiesOf(deck, "cindra-ronin") <= 2);
    assert.strictEqual(copiesIn(deck, "cindra-ronin"), 0, "the prettier one first");
    assert.strictEqual(whyNotDeck(deck, owned), null);
  });

  describe("Stealth", () => {
    it("keeps the enemy's Tricks and Actions away in the dock, not on a moon", () => {
      table();
      const ninja = put(1, "nocthra-kitten", DOCK), gecko = put(0, "cindra-gecko", DOCK);
      assert.match(refused("cindra-t2", { monster: ninja }), /Stealth/);
      assert.match(whyNot(match, 0, { type: "activate", monster: gecko, target: ninja }), /Stealth/);
      assert.ok(hidden(match, find(ninja), 0) && !hidden(match, find(ninja), 1));
      find(ninja).zone = 1;
      assert.strictEqual(refused("cindra-t2", { monster: ninja }), "");
      use(gecko, ninja);
      assert.strictEqual(find(ninja).damage, 1);
    });

    it("never stops its owner: Tricks, Actions, Gear and effects that pick for themselves", () => {
      table("mosshara");
      const ninja = put(0, "nocthra-kitten", DOCK), wren = put(0, "mosshara-wren", DOCK);
      play("mosshara-t2", { monster: ninja });
      use(wren, ninja);
      assert.strictEqual(find(ninja).bonus, 3);
      play("cafe-m2"); // Espresso Cat: your strongest other monster
      assert.strictEqual(find(ninja).surge, 2);
      play("mosshara-crown", { monster: ninja });
      assert.deepStrictEqual(gearsOn(match, find(ninja)).map((g) => g.card), ["mosshara-crown"]);
    });

    it("comes from Gear as well", () => {
      table();
      const crab = put(1, "nocthra-m2", DOCK, { gear: "vitrix-scarf" });
      assert.match(refused("cindra-t2", { monster: crab }), /Stealth/);
      match.gears = match.gears.filter((g) => g.on !== crab);
      assert.strictEqual(refused("cindra-t2", { monster: crab }), "");
    });

    it("lets effects that pick an enemy take the next one, or nobody", () => {
      table();
      const ninja = put(1, "nocthra-shinobi", DOCK), crab = put(1, "nocthra-m2", DOCK);
      play("cindra-m1"); // the strongest enemy
      assert.deepStrictEqual([find(ninja).damage, find(crab).damage], [0, 1]);
      match.monsters = match.monsters.filter((m) => m.id !== crab);
      play("cindra-m1");
      assert.strictEqual(find(ninja).damage, 0);
      assert.match(refused("cindra-finale"), /hidden by Stealth/);
      const mine = put(0, "cindra-m6", DOCK);
      match.sides[0].energies = match.sides[0].energies.map(() => "nocthra-e1");
      assert.match(refused("nocthra-bargain", { monster: ninja }), /Stealth/);
      assert.match(refused("nocthra-bow", { monster: mine }), /hidden by Stealth/);
      play("nocthra-spider");
      assert.strictEqual(find(ninja).owner, 1, "it can't be taken either");
    });

    it("doesn't help against what hits all enemies", () => {
      table();
      const ninja = put(1, "nocthra-shinobi", DOCK);
      play("cindra-rain");
      assert.strictEqual(find(ninja).damage, 1);
      match.sides[0].energies = match.sides[0].energies.map(() => "nocthra-e1");
      play("nocthra-shogun");
      assert.strictEqual(power(ninja), 2);
    });

    it("makes a Trick fizzle that was aimed at it on the moon it has left", () => {
      table("cindra", "vitrix");
      const mine = put(0, "cindra-m6", DOCK), ninja = put(1, "vitrix-ninja", 0), other = put(1, "vitrix-m6", 0);
      attack(mine);
      play("cindra-t2", { monster: ninja });
      play("vitrix-vanish", { monster: ninja });
      pass();
      assert.deepStrictEqual([find(ninja).zone, find(mine).dazed], [DOCK, true]);
      pass();
      assert.strictEqual(activeSeat(match), 1);
      const [event] = pass().filter((e) => e.type === "resolve");
      assert.ok(event?.type === "resolve" ? event.fizzled : find(ninja).damage === 0);
      assert.deepStrictEqual([find(ninja).damage, find(other).damage], [0, 0]);
    });

    describe("Vanishing Act, Equipment that can be played in a showdown", () => {
      const worn = (id: number) => gearsOn(match, find(id)).map((g) => g.card);
      const gear = () => match.gears.find((g) => g.card === "vitrix-vanish");

      it("sends its wearer home on your own turn, dazes the strongest enemy there, and hides it", () => {
        table("vitrix", "cindra");
        const mine = put(0, "vitrix-m6", 0), small = put(1, "cindra-m1", 0), large = put(1, "cindra-m6", 0), away = put(1, "cindra-m6", 1);
        assert.match(refused("vitrix-vanish"), /Pick one of your monsters/, "it isn't wasted on an empty dock");
        play("vitrix-vanish", { monster: mine });
        assert.deepStrictEqual([find(mine).zone, worn(mine), power(mine)], [DOCK, ["vitrix-vanish"], CARDS["vitrix-m6"].power]);
        assert.deepStrictEqual([small, large, away].map((id) => find(id).dazed), [false, true, false]);
        next();
        assert.match(refused("cindra-t2", { monster: mine }), /Stealth/);
      });

      it("only hides one that's in the dock already", () => {
        table("vitrix", "cindra");
        const mine = put(0, "vitrix-m6", DOCK), enemy = put(1, "cindra-m6", 0);
        play("vitrix-vanish", { monster: mine });
        assert.deepStrictEqual([worn(mine), find(enemy).dazed, hidden(match, find(mine), 1)], [["vitrix-vanish"], false, true]);
      });

      it("waits on the chain, where nothing that answers Tricks can stop it", () => {
        table("vitrix", "vitrix");
        const mine = put(0, "vitrix-m6", DOCK), enemy = put(1, "vitrix-m6", 0);
        put(1, "vitrix-narwhal", DOCK);
        attack(mine);
        play("vitrix-vanish", { monster: mine });
        assert.deepStrictEqual([match.showdown.chain.length, match.gears.length, activeSeat(match), match.sides[0].tricks], [1, 0, 1, 0]);
        assert.match(refused("vitrix-null"), /enemy Trick/);
        assert.match(refused("vitrix-order"), /enemy Trick or Action/);
        assert.match(refused("vitrix-sender", { monster: mine }), /aimed at one of your monsters/);
        const narwhal = match.monsters.find((m) => m.card === "vitrix-narwhal");
        assert.match(whyNot(match, 1, { type: "activate", monster: narwhal.id }), /enemy Trick or Action/);
        const event = pass().find((e) => e.type === "resolve");
        assert.ok(event?.type === "resolve" && !event.fizzled && event.touched.length > 0);
        assert.deepStrictEqual([find(mine).zone, worn(mine), find(enemy).dazed, match.showdown], [DOCK, ["vitrix-vanish"], true, null]);
      });

      it("stands in the dock when its monster is gone before it arrives", () => {
        table("vitrix", "cindra");
        const mine = put(0, "vitrix-m1", DOCK), friend = put(0, "vitrix-m6", DOCK);
        put(1, "cindra-m6", 0);
        attack(mine);
        attack(friend);
        play("vitrix-vanish", { monster: mine });
        play("cindra-t2", { monster: mine });
        for (let i = 0; i < 4 && match.showdown.chain.length; i++) { pass(); }
        assert.deepStrictEqual([find(mine), gear().on, gear().owner], [undefined, DOCK, 0]);
      });

      it("stays when its wearer falls, and goes to another monster for 1 Vitrix Power", () => {
        table("vitrix", "nocthra");
        const mine = put(0, "vitrix-m1", 0), friend = put(0, "vitrix-m6", 0), enemy = put(1, "nocthra-m6", 0);
        play("vitrix-vanish", { monster: mine });
        find(mine).damage = 9;
        find(enemy).dazed = false;
        play("vitrix-vanish", { monster: friend }); // anything that looks who's still there
        assert.deepStrictEqual([find(mine), gear().on], [undefined, DOCK]);
        const side = match.sides[0], { energy } = side, piled = side.pile.length, other = put(0, "vitrix-m6", 1);
        assert.strictEqual(whyNot(match, 0, { type: "equip", gear: gear().id, monster: other }), null);
        act(match, 0, { type: "equip", gear: gear().id, monster: other });
        assert.deepStrictEqual([side.energy, side.pile.length - piled, worn(other), find(other).zone], [energy, 1, ["vitrix-vanish"], 1], "On Play doesn't happen again");
      });
    });

    it("is something bots respect", () => {
      table();
      put(1, "nocthra-shinobi", DOCK);
      hold(0, "cindra-t2");
      const action = nextAction(match, 0);
      assert.ok(action === null || action.type !== "play");
    });
  });

  it("Cindra: strikes as it attacks", () => {
    table();
    const big = put(1, "nocthra-m6", 0), small = put(1, "nocthra-m1", 0);
    const oni = put(0, "cindra-oni", DOCK), hamster = put(0, "cindra-hamster", 1);
    find(hamster).zone = DOCK;
    attack(hamster);
    assert.strictEqual(find(hamster).surge, 2);
    attack(oni);
    assert.deepStrictEqual([find(hamster).surge, find(oni).surge], [4, 0]);
    const ninja = put(0, "cindra-ninja", DOCK), ronin = put(0, "cindra-ronin", DOCK);
    attack(ninja);
    assert.deepStrictEqual([find(big).damage, find(small).damage], [2, 0]);
    attack(ronin);
    assert.strictEqual(find(big).damage, 6);
    use(ronin);
    pass();
    assert.strictEqual(find(ronin).surge, 3);
  });

  it("Cindra: Ambush, On Kill, On Loss, and a duel", () => {
    table();
    const chick = put(1, "cindra-m1", 0), akita = play("cindra-akita");
    assert.strictEqual(movesLeft(match, find(akita)), 1);
    put(0, "cindra-m2", DOCK, { gear: "cindra-naginata" });
    const spear = match.monsters.at(-1).id;
    attack(akita);
    attack(spear);
    passThrough(match);
    assert.strictEqual(find(chick), undefined);
    assert.deepStrictEqual(hand(), ["cindra-m1"]);
    assert.strictEqual(movesLeft(match, find(spear)), 1, "Flare Naginata readies it");

    table();
    const enemy = put(1, "nocthra-m6", 0);
    put(0, "cindra-macaque", DOCK);
    const mine = put(0, "cindra-m6", 0);
    play("cindra-shuriken", { monster: enemy });
    assert.strictEqual(find(enemy).damage, 1);
    match.showdown = null;
    put(0, "cindra-m4", 0);
    play("cindra-shuriken", { monster: enemy });
    assert.strictEqual(find(enemy).damage, 3, "one for each of yours there");
    assert.strictEqual(power(enemy), 10, "8, and Shell 2");
    const other = put(1, "nocthra-m4", 1);
    play("cindra-duel", { monster: other });
    assert.deepStrictEqual([find(other), find(mine).damage], [undefined, 5]);
    const last = put(1, "nocthra-m6", DOCK);
    play("cindra-duel", { monster: last });
    assert.deepStrictEqual([find(last), find(mine)], [undefined, undefined], "both can fall");
    assert.strictEqual(find(enemy).damage, 4, "Meteor Macaque");
    play("cindra-kiai", { monster: match.monsters.find((m) => m.owner === 0).id });
    assert.strictEqual(hand().length, 1);
  });

  it("Vitrix: gone before it lands", () => {
    table("vitrix");
    play("vitrix-rabbit");
    assert.strictEqual(hand().length, 1);
    put(0, "vitrix-m1", 1, { gear: "vitrix-g" });
    play("vitrix-rabbit");
    assert.strictEqual(hand().length, 3, "1 more with a Gear");
    match.sides[0].hand.length = 1;
    const koi = put(0, "vitrix-koi", DOCK), enemy = put(1, "nocthra-m6", 0), weak = put(1, "nocthra-m1", 0), kunoichi = put(0, "vitrix-kunoichi", DOCK);
    put(0, "vitrix-kappa", DOCK);
    attack(koi);
    assert.strictEqual(find(koi).armor, 1);
    play("vitrix-parry", { monster: koi });
    assert.deepStrictEqual([find(enemy).dazed, find(weak).dazed], [true, false], "Kappa Tactician");
    pass();
    assert.deepStrictEqual([find(koi).armor, hand().length], [3, 1]);
    match.showdown.opening = true;
    match.showdown.priority = 0;
    attack(kunoichi);
    assert.deepStrictEqual([find(enemy).dazed, find(weak).dazed], [true, true]);
    assert.strictEqual(movesLeft(match, find(kunoichi)), 1, "Drift");
    passThrough(match);
    assert.deepStrictEqual([find(koi).damage, find(kunoichi).damage], [0, 0]);
  });

  it("Vitrix: Torii Gate, Thousand Cranes and Ripple Ninja", () => {
    table("vitrix");
    assert.match(refused("vitrix-torii", { moon: 0 }), /no monsters there/);
    const [a, b, c] = [0, 1, 2].map(() => put(0, "vitrix-m2", 0));
    find(c).pinned = true;
    put(0, "vitrix-m1", 1);
    put(0, "vitrix-m1", 1);
    const enemy = put(1, "nocthra-m1", 1);
    play("vitrix-cranes");
    assert.ok(find(a).shielded && find(b).shielded);
    assert.strictEqual(hand().length, 3);
    play("vitrix-torii", { moon: 0 });
    assert.deepStrictEqual([find(a).zone, find(b).zone, find(c).zone], [1, 1, 0], "whoever is pinned stays");
    assert.strictEqual(match.showdown?.moon, 1, "it's an attack");
    passThrough(match);
    assert.strictEqual(find(enemy), undefined);
    const extra = put(0, "vitrix-ninja", 0);
    assert.match(refused("vitrix-torii", { moon: 0 }), /full/);
    const cards = hand().length;
    finishTurn(match);
    assert.ok(find(extra));
    assert.strictEqual(hand().length, cards + 2, "Ripple Ninja, on capture");
  });

  it("Mosshara: Armor and Boosts for everyone", () => {
    table("mosshara");
    const panda = play("mosshara-panda");
    assert.strictEqual(find(panda).armor, 0);
    next();
    next();
    assert.strictEqual(find(panda).armor, 1, "at the start of each of your turns");
    play("mosshara-tanuki");
    assert.ok(docked().includes("mosshara-m1"));
    find(panda).damage = 1;
    play("mosshara-tea");
    assert.deepStrictEqual([find(panda).damage, find(panda).armor], [0, 2]);
    play("mosshara-bamboo", { monster: panda });
    assert.deepStrictEqual([find(panda).bonus, find(panda).armor], [1, 4]);
    const [a, b] = [0, 1].map(() => put(0, "mosshara-m2", 1));
    play("mosshara-petals", { moon: 1 });
    assert.deepStrictEqual([find(a).bonus, find(b).bonus], [1, 1]);
    find(panda).zone = 1;
    play("mosshara-petals", { moon: 1 });
    assert.deepStrictEqual([find(a).bonus, find(panda).bonus], [3, 3], "3 of them");
    assert.match(refused("mosshara-doubles", { monster: panda }), /more than 3 energy/);
    const cub = put(0, "mosshara-cub", 0, { bonus: 5 });
    play("mosshara-doubles", { monster: cub });
    assert.strictEqual(docked().filter((card) => card === "mosshara-cub").length, 2);
    assert.ok(match.monsters.filter((m) => m.card === "mosshara-cub" && m.id !== cub).every((m) => m.bonus === 0), "new ones, without the Boosts");
  });

  it("Mosshara: what grows from turn to turn", () => {
    table("mosshara");
    const ryu = put(0, "mosshara-ryu", DOCK), kitsune = put(0, "mosshara-kitsune", DOCK, { gear: "mosshara-bonsai" });
    const kodama = put(0, "mosshara-kodama", DOCK);
    next();
    assert.deepStrictEqual([find(ryu).bonus, find(kitsune).bonus, find(kitsune).armor, find(kodama).bonus], [0, 1, 1, 1]);
    assert.strictEqual(find(ryu).armor, 1, "Star Kodama");
    next();
    assert.deepStrictEqual([find(ryu).grown, find(kitsune).grown, find(kitsune).bonus], [1, 1, 2], "Grow, and Bonsai Armor");
  });

  it("Nocthra: weakens, and remembers who fell", () => {
    table("nocthra", "cindra");
    const weak = put(1, "cindra-m2", 0), strong = put(1, "cindra-m6", 0), kitten = put(0, "nocthra-kitten", DOCK);
    attack(kitten);
    assert.deepStrictEqual([find(weak).bonus, find(strong).bonus], [-1, 0]);
    play("nocthra-needle", { monster: strong });
    pass();
    assert.deepStrictEqual([find(strong).bonus, find(strong).pinned], [-1, true]);
    match.showdown = null;
    find(kitten).zone = DOCK;
    assert.match(refused("nocthra-honor", { monster: kitten }), /haven't lost/);
    match.sides[0].lost = "nocthra-m6";
    play("nocthra-honor", { monster: kitten });
    assert.strictEqual(find(kitten).bonus, 4, "4 at most");
    assert.strictEqual(match.sides[0].lost, "nocthra-m6");
    play("nocthra-parade");
    assert.strictEqual(docked().filter((card) => card === "nocthra-m1").length, 3, "with its Encore");
    match.gears.push({ id: match.nextId++, owner: 0, card: "nocthra-kabuto", on: kitten, acts: 0, look: "" });
    const worn = power(kitten);
    assert.strictEqual(worn, CARDS["nocthra-kitten"].power + 4 + 3, "Boosts and Gear");
    match.monsters = match.monsters.filter((m) => m.owner === 0);
    put(1, "cindra-m1", 1);
    attack(kitten, 1);
    passThrough(match);
    assert.strictEqual(find(kitten).bonus, 5, "Cursed Kabuto feeds on a kill");
  });

  it("Nocthra: Final Bow, Lantern Yokai, Tengu Crow and Dusk Shinobi", () => {
    table("nocthra", "cindra");
    const yokai = put(0, "nocthra-yokai", DOCK), small = put(1, "cindra-m2", 0), big = put(1, "cindra-m6", 0);
    match.sides[0].pile = [0];
    play("nocthra-bow", { monster: yokai });
    assert.deepStrictEqual([find(yokai), find(small)], [undefined, undefined]);
    assert.ok(find(big));
    assert.ok(!match.sides[0].pile.includes(0), "Lantern Yokai flips one");
    assert.match(refused("nocthra-bow", { monster: put(0, "nocthra-m1", DOCK) }), /more Power/);
    find(big).zone = DOCK;
    const chick = put(1, "cindra-m1", 1), tengu = put(0, "nocthra-tengu", DOCK);
    attack(tengu, 1);
    passThrough(match);
    assert.strictEqual(find(chick), undefined);
    assert.ok(hand().includes("nocthra-yokai"));
    put(0, "nocthra-shinobi", 1);
    finishTurn(match);
    assert.strictEqual(power(big), 5);
  });

  it("Horizon's Edge fits anyone, and destroys all enemies there on every attack", () => {
    table("mosshara", "nocthra");
    const cub = put(0, "mosshara-cub", DOCK), big = put(1, "nocthra-m6", 0, { shielded: true, armor: 3 }), small = put(1, "nocthra-m1", 0), far = put(1, "nocthra-m1", 1);
    play("cafe-sword", { monster: cub });
    assert.strictEqual(power(cub), 5);
    const events = attack(cub);
    assert.deepStrictEqual([find(big), find(small), !!find(far)], [undefined, undefined, true]);
    assert.ok(find(cub));
    // the client takes the damage right before it for what the sword hit
    const cut = events.findIndex((e) => e.type === "trigger" && e.card === "cafe-sword");
    assert.deepStrictEqual(events.slice(cut - 2, cut).map((e) => e.type === "damage" && e.monster), [big, small]);
  });

  it("Thunder Bolt destroys any enemy that can be targeted, in a showdown too", () => {
    table("mosshara", "nocthra");
    const big = put(1, "nocthra-m6", 0, { shielded: true, armor: 3 }), next = put(1, "nocthra-m1", 0), docked = put(1, "nocthra-m1", DOCK), mine = put(0, "mosshara-cub", DOCK);
    play("cafe-thunder", { monster: big });
    assert.deepStrictEqual([find(big), !!find(next)], [undefined, true], "neither Shield nor Armor helps");
    play("cafe-thunder", { monster: docked });
    assert.strictEqual(find(docked), undefined);
    assert.ok(refused("cafe-thunder", { monster: mine }), "it's for enemies");
    const kitten = put(1, "nocthra-kitten", DOCK);
    assert.ok(refused("cafe-thunder", { monster: kitten }), "it's in Stealth");
    find(kitten).zone = 1;
    play("cafe-thunder", { monster: kitten });
    assert.strictEqual(find(kitten), undefined);
    // and as an answer to an attack
    attack(mine);
    assert.ok(match.showdown);
    while (activeSeat(match) !== 1) { pass(); }
    play("cafe-thunder", { monster: mine });
    for (let i = 0; i < 4 && match.showdown; i++) { pass(); }
    assert.strictEqual(find(mine), undefined);
  });
});
