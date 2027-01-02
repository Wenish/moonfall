import assert from "node:assert/strict";
import type { CafeRoom } from "../src/rooms/CafeRoom.js";
import { nextAction, playTurn } from "../src/shared/bot.js";
import { CARDS, CENTURIES, PLANET_IDS, TRIGGERS, explain, type PlanetId, type Rarity } from "../src/shared/cards.js";
import { autoEnergy, boosterPool, whyNotDeck } from "../src/shared/collection.js";
import { MOON_SLOTS, PLANET_PILE } from "../src/shared/constants.js";
import { forecastAction } from "../src/shared/forecast.js";
import { chance, shuffled } from "../src/shared/night.js";
import {
  DOCK, act, activeSeat, at, clash, createMatch, finishTurn, movesLeft, other, passThrough, powerOf, startTurn, whyNot,
  type Action, type GameEvent, type Match, type Monster,
} from "../src/shared/rules.js";
import { colyseus, until } from "./server.js";

describe("Echoes of Eternity", () => {
  const cards = Object.values(CARDS).filter((c) => c.century === 9);
  const cat = "cafe-m2", hound = "cafe-m3", ram = "cafe-m5", worm = "vitrix-moonworm";
  let match: Match;
  beforeEach(() => {
    match = createMatch([["cindra"], ["nocthra"]], [Array(20).fill(cat), Array(20).fill(hound)], 0);
    startTurn(match);
    for (const side of match.sides) { side.pile = []; side.energy = 30; side.hand = []; }
  });

  function put(card: string, zone = DOCK, owner = 0, extra: Partial<Monster> = {}) {
    const id = match.nextId++;
    const m: Monster = { id, owner, card, zone, order: id, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0,
      damage: 0, tired: false, used: 0, pinned: false, acts: 0, bounty: 0, quick: 0, look: "", ...extra };
    match.monsters.push(m);
    return m;
  }
  const foe = (card = ram, zone = 0, extra: Partial<Monster> = {}) => put(card, zone, 1, extra);
  const alive = (m: Monster) => match.monsters.includes(m);
  const power = (m: Monster) => powerOf(match, m);
  const hand = () => match.sides[0].hand.map(({ card }) => card);
  const lost = (card = ram) => {
    match.sides[0].lost = card;
    match.sides[0].lostLook = "8g/5";
  };
  function deal(card: string, m?: Monster, moon?: number): Extract<Action, { type: "play" }> {
    const side = match.sides[activeSeat(match)], id = match.nextId++;
    if (CARDS[card].planet) { side.energies = Array(PLANET_PILE).fill(`${CARDS[card].planet}-e1`); }
    side.hand.push({ id, card, look: "" });
    return { type: "play", card: id, monster: m?.id, moon };
  }
  function doIt(action: Action) {
    const seat = activeSeat(match);
    assert.equal(whyNot(match, seat, action), null, JSON.stringify(action));
    return act(match, seat, action);
  }
  function play(card: string, m?: Monster, moon?: number) {
    const event = doIt(deal(card, m, moon)).find((e) => e.type === "play");
    return match.monsters.find((o) => o.id === event.monster);
  }
  const move = (m: Monster, to = 0) => doIt({ type: "move", monster: m.id, to });
  const action = (m: Monster, target?: Monster): Action => ({ type: "activate", monster: m.id, target: target?.id });
  const use = (m: Monster, target?: Monster) => doIt(action(m, target));
  const resolve = () => {
    const events: GameEvent[] = [];
    while (match.showdown?.chain.length) { events.push(...doIt({ type: "pass" })); }
    return events;
  };
  /** How many Moon-Worms came as a showdown began. */
  const woken = (events: GameEvent[]) => events.filter((e) => e.type === "trigger" && e.trigger === "opening").length;
  const kill = (m: Monster) => {
    m.damage = power(m);
    return doIt({ type: "move", monster: put(ram).id, to: 1 });
  };

  it("has 64 distinct cards of the required colors and rarities, all in the right boosters: 15 per planet, 3 for everyone and the Moon-Worm", () => {
    assert.equal(CENTURIES.find((c) => c.id === 9).name, "Echoes of Eternity");
    assert.equal(cards.length, 64);
    assert.equal(new Set(cards.map((c) => c.name)).size, 64);
    const counts = (planet?: PlanetId) => (["common", "uncommon", "rare", "super"] as Rarity[]).map((r) =>
      cards.filter((c) => c.planet === planet && c.rarity === r).length);
    for (const id of PLANET_IDS) { assert.deepEqual(counts(id), [6, 4, 3, id === "vitrix" ? 3 : 2]); }
    assert.deepEqual(counts(), [0, 0, 2, 1]);
    for (const c of cards) {
      assert.ok(c.effect || c.action || Object.keys(c.abilities ?? {}).length, c.id);
      if (c.type === "monster") { assert.equal(c.cost, c.id === worm ? c.power + 1 : c.power, c.id); }
      assert.ok(Object.keys(c.recycle ?? {}).every((color) => color === c.planet), c.id);
      for (const planet of PLANET_IDS) { assert.equal(boosterPool(planet, c.rarity).includes(c), !c.planet || c.planet === planet); }
    }
  });

  it("shows each new keyword with its own number on monsters and Gear", () => {
    for (const [id, term] of [["mosshara-glasshorn", "Legacy 2"], ["mosshara-carapace", "Legacy 2"],
      ["vitrix-nymara", "Resonance 3"], ["cindra-resonance", "Resonance 3"]]) {
      const terms = explain(CARDS[id]).filter((entry) => entry.name === term);
      assert.equal(terms.length, 1);
      assert.match(terms[0].meaning, /moon/);
      assert.doesNotMatch(terms[0].meaning, /\bX\b/);
    }
  });

  it("loses Resonance immediately when the other front falls, including a lethal loss of Power", () => {
    const linked = put("cindra-legionnaire", 0, 0, { damage: 3 });
    const partner = put(cat, 1);
    assert.equal(power(linked), 4);
    const moveOut: Action = { type: "move", monster: partner.id, to: DOCK };
    const forecast = forecastAction(match, 0, moveOut);
    assert.deepEqual(forecast.fallen, [linked.id]);
    assert.ok(alive(linked));
    doIt(moveOut);
    assert.ok(!alive(linked));
  });

  it("detaches Gear after Legacy, skips simultaneous losses and resolves ties by latest arrival", () => {
    const elder = put("mosshara-maeryn", 0), first = put(cat, 0), last = put(cat, 0), dead = put(cat, 0);
    // Dead together, including the other weak ally, on the same cleanup.
    play("mosshara-carapace", elder);
    dead.damage = 3;
    const events = kill(elder);
    assert.ok(!alive(dead));
    assert.deepEqual([first.bonus, last.bonus], [0, 3]);
    assert.equal(match.gears[0].on, DOCK);
    assert.equal(events.filter((e) => e.type === "trigger" && e.ability === "legacy").length, 1);
  });

  it("transfers a stolen wearer's Legacy to its current side and returns Gear to its owner", () => {
    const stolen = put(cat), ours = put(hound), theirs = foe(cat, DOCK);
    play("mosshara-carapace", stolen);
    stolen.owner = 1;
    kill(stolen);
    assert.deepEqual([ours.bonus, theirs.bonus, match.gears[0].owner, match.gears[0].on], [0, 2, 0, DOCK]);
  });

  it("checks reaction targets again after a retreat", () => {
    const attacker = put(hound);
    foe();
    move(attacker);
    doIt({ type: "pass" });
    play("nocthra-treaty", attacker);
    play("vitrix-withdrawal", attacker);
    assert.ok(resolve().some((e) => e.type === "resolve" && e.card === "nocthra-treaty" && e.fizzled));
    assert.deepEqual([attacker.zone, attacker.bonus, attacker.pinned], [DOCK, 0, false]);
  });

  const effects: Record<string, () => void> = {
    "cindra-legionnaire": () => {
      const m = put("cindra-legionnaire"), friend = put(cat, 1);
      assert.equal(power(m), 2);
      move(m);
      assert.equal(power(m), 4);
      move(friend, DOCK);
      assert.equal(power(m), 2);
    },
    "cindra-standard": () => {
      const friend = put(cat, 0), distant = put(cat, 1), leader = put("cindra-standard");
      foe();
      move(leader);
      assert.deepEqual([leader.surge, friend.surge, distant.surge], [0, 2, 0]);
    },
    "cindra-infantry": () => {
      const enemy = foe();
      move(put("cindra-infantry"));
      passThrough(match);
      assert.equal(enemy.damage, 5);
    },
    "cindra-excavator": () => {
      const m = put("cindra-excavator"), mine = put(cat, 0), docked = foe(ram, DOCK);
      assert.match(whyNot(match, 0, action(m)), /no enemies on the moons/);
      const near = foe(), far = foe(ram, 1);
      use(m);
      assert.deepEqual([near, far, docked, mine].map(({ damage }) => damage), [1, 1, 0, 0]);
      assert.equal(movesLeft(match, m), 0);
    },
    "cindra-storm": () => {
      const a = foe(), b = foe(), other = foe(ram, 1);
      play("cindra-storm", undefined, 0);
      assert.deepEqual([a.damage, b.damage, other.damage], [1, 1, 0]);
      put(cat, 1);
      play("cindra-storm", undefined, 0);
      assert.deepEqual([a.damage, b.damage, other.damage], [3, 3, 0]);
    },
    "cindra-decree": () => {
      const m = put(cat, DOCK, 0, { tired: true });
      play("cindra-decree", m);
      assert.deepEqual([movesLeft(match, m), m.surge], [1, 2]);
      finishTurn(match);
      assert.equal(m.surge, 0);
    },
    "cindra-stormglass": () => {
      const near = foe(), far = foe(hound, 1);
      move(put("cindra-stormglass"));
      assert.deepEqual([near.damage, far.damage], [0, 2]);
    },
    "cindra-executioner": () => {
      const weakest = foe("cindra-legionnaire"), strong = foe(), m = put("cindra-executioner");
      move(m);
      assert.deepEqual([alive(weakest), m.surge, strong.damage], [false, 2, 0]);
    },
    "cindra-interceptor": () => {
      put(cat, 1);
      const m = play("cindra-interceptor");
      move(m);
      assert.equal(power(m), 5);
    },
    "cindra-resonance": () => {
      const m = put("cindra-legionnaire", 0);
      put(cat, 1);
      play("cindra-resonance", m);
      assert.equal(power(m), 6);
    },
    "cindra-seraphon": () => {
      const m = put("cindra-seraphon");
      foe("cindra-legionnaire");
      move(m);
      passThrough(match);
      assert.deepEqual([m.damage, m.bonus, m.armor], [0, 1, 1]);
    },
    "cindra-mordek": () => {
      const enemy = foe(cat, 0, { shielded: true }), m = put("cindra-mordek");
      match.gears.push({ id: match.nextId++, owner: 1, card: "mosshara-carapace", on: enemy.id, acts: 0, look: "" });
      move(m);
      use(m, enemy);
      assert.equal(enemy.damage, 0);
      resolve();
      assert.deepEqual([enemy.shielded, enemy.damage], [false, 1]);
    },
    "cindra-coronation": () => {
      const m = put(cat);
      put(hound); put(cat, 1);
      play("cindra-coronation", m);
      assert.deepEqual([m.quick, m.surge], [2, 2]);
      finishTurn(match);
      assert.deepEqual([m.quick, m.surge], [0, 0]);
    },
    "cindra-aurelia": () => {
      const ally = put(hound, 1), a = foe(), b = foe(ram, 1), safe = foe(cat);
      play("cindra-aurelia");
      assert.deepEqual([ally.surge, a.damage, b.damage, safe.damage], [2, 2, 2, 0]);
    },
    "cindra-cathedral": () => {
      const big = foe(), small = foe(cat);
      move(put("cindra-cathedral"));
      assert.deepEqual([big.damage, small.damage], [4, 1]);
    },

    "vitrix-attendant": () => {
      play("vitrix-attendant");
      const { looking } = match.sides[0];
      assert.equal(looking.length, 2);
      doIt({ type: "pick", card: looking[1].id });
      assert.deepEqual(hand(), [cat]);
    },
    "vitrix-meditation": () => {
      play("vitrix-meditation");
      assert.equal(hand().length, 1);
      put(cat, 0);
      put(cat, 0);
      play("vitrix-meditation");
      assert.equal(hand().length, 3, "for the moon, not for each monster");
      put(cat, 1);
      play("vitrix-meditation");
      assert.equal(hand().length, 6);
    },
    "vitrix-navigator": () => {
      const m = put("vitrix-navigator", 0);
      put(cat, 0);
      move(m, 1);
      assert.equal(power(m), 4);
    },
    "vitrix-lantern": () => {
      move(put("vitrix-lantern", 0), DOCK);
      assert.deepEqual(hand(), [cat]);
    },
    "vitrix-withdrawal": () => {
      const m = put("vitrix-lantern", 1, 0, { damage: 1 });
      play("vitrix-withdrawal", m);
      assert.deepEqual([m.zone, m.damage, hand().length], [DOCK, 0, 1]);
    },
    "vitrix-compass": () => {
      const m = put(cat, 0);
      play("vitrix-compass", m);
      move(m, 1);
      assert.equal(power(m), 4);
    },
    "vitrix-weaver": () => {
      const m = put("vitrix-weaver"), ally = put(cat, 0, 0, { pinned: true });
      assert.ok(whyNot(match, 0, action(m, ally)));
      ally.pinned = false;
      foe(ram, 1);
      use(m, ally);
      assert.deepEqual([m.tired, ally.zone, match.showdown.moon], [true, 1, 1]);
    },
    "vitrix-ambassador": () => {
      put("vitrix-ambassador");
      const small = foe(cat), large = foe(hound), m = put(cat);
      move(m);
      play("cindra-coronation", m);
      assert.deepEqual([small.zone, large.zone], [DOCK, 0], "at once, before the Trick");
    },
    "vitrix-skimmer": () => {
      const m = put("vitrix-skimmer");
      put(cat, 1);
      move(m);
      assert.equal(power(m), 6);
      move(m, DOCK);
      assert.equal(power(m), 4);
    },
    "vitrix-archive": () => {
      put("vitrix-archive", 0);
      play("vitrix-beacon");
      assert.deepEqual(hand(), [cat]);
    },
    "vitrix-vaelor": () => {
      const m = play("vitrix-vaelor");
      play("vitrix-meditation");
      assert.deepEqual([movesLeft(match, m), m.surge], [1, 1]);
    },
    "vitrix-leviathan": () => {
      const m = put("vitrix-leviathan"), passenger = put(hound), pinned = put(ram, DOCK, 0, { pinned: true });
      move(m);
      assert.deepEqual([passenger.zone, pinned.zone], [0, DOCK]);
      for (let i = 0; i < MOON_SLOTS - 1; i++) { put(cat, 1); }
      const left = put(cat);
      move(put("vitrix-leviathan"), 1);
      assert.equal(left.zone, DOCK);
    },
    "vitrix-ancestral": () => {
      const m = put(hound);
      play("vitrix-ancestral", m);
      foe();
      move(m);
      play("nocthra-treaty", at(match, 0, 1)[0]);
      assert.deepEqual([m.surge, hand().length, power(m)], [2, 1, 8]);
    },
    "vitrix-caelion": () => {
      const m = put("vitrix-caelion"), target = foe();
      use(m);
      assert.ok(match.sides[0].echo);
      play("cindra-storm", undefined, 0);
      assert.deepEqual([target.damage, match.sides[0].echo], [2, false]);
    },
    "vitrix-nymara": () => {
      const small = foe(hound), strong = foe();
      move(put("vitrix-nymara"));
      assert.deepEqual([small.zone, strong.zone], [DOCK, 0]);
    },
    // it comes from the dock, even while it rests, and fights along
    "vitrix-moonworm": () => {
      const { planet, rarity, cost, recycle, power: printed } = CARDS[worm];
      assert.deepEqual([planet, rarity, cost, recycle, printed], ["vitrix", "super", 8, { vitrix: 2 }, 7]);
      assert.equal(TRIGGERS.opening.name, "On Showdown");
      const mine = put(worm, DOCK, 0, { tired: true }), scout = put(cat), enemy = foe("nocthra-m6", 1);
      assert.equal(woken(move(scout, 1)), 1);
      assert.deepEqual([mine.zone, match.showdown.moon, movesLeft(match, mine)], [1, 1, 0]);
      passThrough(match);
      clash(match, 1);
      assert.equal(enemy.damage, 7 + CARDS[cat].power);
    },

    "mosshara-pathfinder": () => {
      match.sides[0].pile = [1, 2];
      put("mosshara-pathfinder", 0);
      put(cat, 1);
      finishTurn(match);
      assert.deepEqual(match.sides[0].pile, [2]);
    },
    "mosshara-beastkeeper": () => {
      const m = put("mosshara-beastkeeper", 0), ally = put(ram, 0), remote = put(cat, 1);
      finishTurn(match);
      assert.deepEqual([m.armor, ally.armor, remote.armor], [0, 1, 0]);
    },
    "mosshara-glasshorn": () => {
      const heir = put(cat), distant = put(cat, 0), calf = put("mosshara-glasshorn");
      startTurn(match);
      assert.equal(calf.grown, 1);
      kill(calf);
      assert.deepEqual([heir.bonus, distant.bonus], [2, 0]);
    },
    "mosshara-reef": () => {
      const m = put("mosshara-reef", 0), friend = put(cat, 0);
      assert.equal(power(m), 6);
      kill(m);
      assert.equal(friend.bonus, 2);
    },
    "mosshara-transport": () => {
      const m = put("mosshara-transport", 0), remote = put(cat, 1);
      assert.equal(power(m), 4);
      finishTurn(match);
      assert.equal(remote.bonus, 1);
    },
    "mosshara-carapace": () => {
      const m = put(hound, 0), heir = put(cat, 0);
      play("mosshara-carapace", m);
      assert.equal(power(m), 5);
      kill(m);
      assert.equal(heir.bonus, 2);
    },
    "mosshara-sunwarden": () => {
      const m = play("mosshara-sunwarden"), heir = put(cat);
      assert.ok(m.shielded);
      kill(m);
      assert.equal(heir.bonus, 2);
    },
    "mosshara-shepherd": () => {
      const m = put("mosshara-shepherd"), target = put(cat, 1);
      assert.ok(whyNot(match, 0, action(m, m)));
      use(m, target);
      assert.deepEqual([m.tired, target.bonus, target.armor], [true, 1, 1]);
    },
    "mosshara-harvest": () => {
      const side = match.sides[0];
      side.pile = [5, 6];
      const harvest = deal("mosshara-harvest");
      assert.ok(whyNot(match, 0, harvest));
      put(cat, 0); put(hound, 1);
      doIt(harvest);
      assert.deepEqual([side.energy, side.pile.length, hand().length], [30, 1, 1]);
    },
    "mosshara-mantle": () => {
      const m = put(cat, 0);
      put(cat, 1);
      play("mosshara-mantle", m);
      assert.equal(power(m), 6);
      finishTurn(match);
      assert.equal(m.armor, 2);
    },
    "mosshara-maeryn": () => {
      const m = put("mosshara-maeryn"), friend = put(cat, 0);
      move(m);
      assert.equal(friend.bonus, 1);
      kill(m);
      assert.equal(friend.bonus, 4);
    },
    "mosshara-monastery": () => {
      play("mosshara-carapace");
      play("mosshara-mantle", put(cat));
      const m = play("mosshara-monastery");
      startTurn(match);
      assert.deepEqual([m.armor, m.grown], [2, 1]);
    },
    "mosshara-mountain": () => {
      play("mosshara-mountain");
      const a = put(cat, 0), b = put(cat, 1), c = put(hound, 1), d = put(cat);
      startTurn(match);
      assert.deepEqual([a.bonus, b.bonus, c.bonus, d.bonus], [1, 1, 0, 0]);
    },
    "mosshara-rhakar": () => {
      const m = play("mosshara-rhakar"), calf = at(match, DOCK, 0)[1];
      assert.equal(calf.card, "mosshara-glasshorn");
      calf.tired = m.tired = false;
      move(calf); move(m);
      assert.equal(power(m), 8);
    },
    "mosshara-horizon": () => {
      const m = put("mosshara-horizon", 0), friend = put(cat, 0), away = put(cat, 1);
      startTurn(match);
      assert.deepEqual([m.bonus, friend.bonus, friend.armor, away.armor], [1, 1, 1, 0]);
      kill(m);
      assert.equal(friend.bonus, 5);
    },

    "nocthra-hive": () => {
      const m = foe("nocthra-hive", DOCK), ally = foe(hound, DOCK);
      assert.ok(whyNot(match, 0, deal("cindra-t2", m)));
      kill(m);
      assert.equal(ally.bonus, 1);
    },
    "nocthra-initiate": () => {
      const m = put("nocthra-initiate");
      const friend = put(cat, DOCK);
      kill(put(cat, 0));
      assert.deepEqual([m.armor, friend.armor], [1, 1]);
    },
    "nocthra-acolyte": () => {
      const m = put("nocthra-acolyte"), near = foe(hound), strongest = foe(ram, 1);
      move(m);
      passThrough(match);
      assert.deepEqual([near.bonus, strongest.bonus, hand().length], [0, -1, 1]);
    },
    "nocthra-drone": () => {
      const m = foe("nocthra-drone"), heir = foe(hound);
      assert.equal(power(m), 4);
      kill(m);
      assert.equal(heir.bonus, 2);
    },
    "nocthra-orbital": () => {
      lost();
      put("nocthra-orbital", 0);
      finishTurn(match);
      assert.deepEqual(hand(), [cat]);
    },
    "nocthra-fallen": () => {
      const m = put(cat), trick = deal("nocthra-fallen", m);
      assert.ok(whyNot(match, 0, trick));
      lost();
      doIt(trick);
      assert.equal(m.surge, 5);
      assert.equal(match.sides[0].lost, ram);
    },
    "nocthra-bloodline": () => {
      put("nocthra-bloodline");
      const heir = put(hound, 0), spare = put(cat);
      kill(put(cat));
      assert.deepEqual([heir.bonus, spare.bonus], [1, 0]);
    },
    "nocthra-sentinel": () => {
      const m = put("nocthra-sentinel"), enemy = foe();
      move(m);
      passThrough(match);
      assert.ok(enemy.pinned);
    },
    "nocthra-carrier": () => {
      lost(ram);
      play("nocthra-carrier");
      assert.deepEqual(hand(), []);
      lost(cat);
      play("nocthra-carrier");
      assert.deepEqual(hand(), [cat]);
      assert.equal(match.sides[0].hand[0].look, "8g/5");
      assert.equal(match.sides[0].lost, "");
    },
    "nocthra-treaty": () => {
      const target = foe(), other = foe(ram, 1);
      foe(cat, 1);
      play("nocthra-treaty", target);
      play("nocthra-treaty", other);
      assert.deepEqual([target.bonus, target.pinned, other.bonus, other.pinned], [-2, true, -2, false]);
    },
    "nocthra-elyssara": () => {
      const m = put("nocthra-elyssara");
      assert.ok(whyNot(match, 0, action(m)));
      lost();
      use(m);
      assert.deepEqual(hand(), [ram]);
      assert.deepEqual([match.sides[0].hand[0].look, match.sides[0].lost, m.tired], ["8g/5", "", true]);
    },
    "nocthra-pilgrim": () => {
      const m = put("nocthra-pilgrim"), enemy = foe();
      lost();
      move(m);
      assert.equal(enemy.bonus, -2);
    },
    "nocthra-awakening": () => {
      const a = foe(), b = foe(ram, 1), c = foe(ram, DOCK);
      play("nocthra-awakening");
      assert.deepEqual([a.bonus, b.bonus, c.bonus], [-1, -1, 0]);
      lost();
      play("nocthra-awakening");
      assert.deepEqual([a.bonus, b.bonus, c.bonus], [-3, -3, 0]);
    },
    "nocthra-veyra": () => {
      const m = put("nocthra-veyra"), enemy = foe(), hidden = foe("nocthra-hive", DOCK, { bonus: 10 });
      kill(put(cat));
      assert.deepEqual([m.bonus, enemy.bonus, hidden.bonus], [1, -1, 10]);
    },
    "nocthra-architect": () => {
      const a = foe(), b = foe(ram, 1), c = foe(hound);
      play("nocthra-architect");
      assert.deepEqual([a.bonus, b.bonus, c.bonus, a.pinned, b.pinned], [-2, -2, 0, true, true]);
    },

    "cafe-caravan": () => {
      const m = put("cafe-caravan");
      assert.ok(whyNot(match, 0, action(m)));
      m.zone = 0;
      use(m);
      assert.deepEqual([match.sides[0].energy, movesLeft(match, m)], [32, 0]);
      assert.ok(whyNot(match, 0, action(m)));
    },
    "cafe-cartographer": () => {
      match.sides[0].deck = [cat, hound, ram, cat];
      play("cafe-cartographer");
      assert.equal(match.sides[0].looking.length, 3);
      doIt({ type: "pick", card: match.sides[0].looking[1].id });
      assert.deepEqual(hand(), [ram]);
      assert.equal(match.sides[0].deck.length, 3);
    },
    "cafe-aeternum": () => {
      const m = put("cafe-aeternum"), ally = put(hound, 0), big = foe(), small = foe(cat);
      move(m);
      assert.deepEqual([m.zone, ally.zone, big.zone, small.zone], [0, DOCK, 0, DOCK]);
      assert.ok(match.showdown);
      passThrough(match);
      assert.ok(alive(m) && !alive(big) && alive(ally) && alive(small));
    },
  };
  it("has an effect check for each card", () => assert.deepEqual(Object.keys(effects).sort(), cards.map((c) => c.id).sort()));
  for (const [id, test] of Object.entries(effects)) { it(CARDS[id].name, test); }

  describe("Moon-Worm", () => {
    it("sleeps on when a monster moves to an empty moon", () => {
      const asleep = put(worm);
      assert.equal(woken(move(put(cat))), 0);
      assert.equal(asleep.zone, DOCK);
    });
    it("comes on the enemy's turn too, both players' at once, and gives up the moon it held alone", () => {
      const guard = foe(worm, 0), theirs = foe(cat, 1), attacker = put(ram), rival = put(worm);
      match.moons[0].holder = 1;
      assert.equal(woken(move(attacker, 1)), 2);
      assert.deepEqual([guard, theirs, attacker, rival].map((m) => m.zone), [1, 1, 1, 1]);
      assert.equal(match.moons[0].holder, -1);
      assert.equal(movesLeft(match, rival), 1, "it hasn't used up its own move");
    });
    for (const [why, zone, pinned, crowd] of [["it's there already", 0, false, 0], ["it's pinned", DOCK, true, 0], ["there's no room", 1, false, 3]] as const) {
      it(`stays where it is when ${why}`, () => {
        const still = put(worm, zone, 0, { pinned }), first = put(cat);
        foe(cat);
        for (let i = 0; i < crowd; i++) { put(cat, 0); }
        assert.deepEqual([woken(move(first)), still.zone], [0, zone]);
      });
    }
    it("is simply there when it leads the attack itself", () => {
      const leader = put(worm);
      foe(cat);
      assert.deepEqual([woken(move(leader)), leader.zone], [0, 0]);
    });
  });

  it("plans a Decree that wins the last point with a resting monster", () => {
    match.sides[0].score = 7;
    const m = put(cat, DOCK, 0, { tired: true });
    const play = deal("cindra-decree", m);
    assert.deepEqual(nextAction(match, 0), { type: "play", card: play.card, monster: m.id });
  });

  it("finishes seeded two-color bot matches with legal decks", function () {
    this.timeout(60_000);
    for (let seed = 0; seed < 24; seed++) {
      const random = chance(seed, "ninth");
      const colors = shuffled(PLANET_IDS, random), pairs = [colors.slice(0, 2), colors.slice(2)];
      const decks = pairs.map((pair) => shuffled(cards.filter((c) => !c.planet || pair.includes(c.planet)), random).map((c) => c.id).slice(0, 25));
      for (const deck of decks) { assert.equal(whyNotDeck(deck, Object.fromEntries(deck.map((id) => [id, 1]))), null); }
      const game = createMatch(pairs, decks, seed % 2, decks.map((deck) => shuffled(autoEnergy(deck, {}), random)));
      while (game.winner === -1 && game.round < 60) {
        startTurn(game);
        if (game.winner === -1) { assert.ok(playTurn(game) < 200); }
        for (const m of game.monsters) { assert.ok(Number.isFinite(powerOf(game, m))); }
      }
      assert.notEqual(game.winner, -1, String(seed));
    }
  });

  it("sends both clients the Legacy event and the same permanent bonus", async () => {
    await colyseus.cleanup();
    const room = await colyseus.createRoom("cafe", {}) as unknown as CafeRoom;
    room.pace = 0.02;
    const heard: GameEvent[][] = [[], []];
    const join = async (seat: number) => {
      const client = await colyseus.connectTo(room as any, { planets: ["mosshara", "cindra"] });
      client.onMessage("*", (type: string | number, data: GameEvent[]) => { if (type === "events") { heard[seat].push(...data); } });
      client.send("ready");
      return client;
    };
    const clients = [await join(0), await join(1)];
    await until("the match starts", () => clients.every((client) => client.state.phase === "playing"));
    match = room.match;
    const { turn } = match;
    for (const side of match.sides) { side.hand = []; side.energy = 0; }
    const attacker = put("cindra-interceptor", DOCK, turn), ally = put(cat, 1, turn);
    const target = put("mosshara-glasshorn", 0, other(turn)), heir = put(ram, 0, other(turn));
    const player = clients[turn];
    player.send("act", { type: "move", monster: attacker.id, to: 0 });
    await until("both see the bequest", () => heard.every((events) => events.some((e) => e.type === "trigger" && e.ability === "legacy")));
    await until("the bonus agrees", () => clients.every(({ state }) => state.monsters.get(String(heir.id))?.bonus === 2 && !state.monsters.has(String(target.id))));
    assert.equal(heir.damage, 3, "the attacker struck for 3 plus 2 from Resonance");
    assert.equal(ally.zone, 1);
    await colyseus.cleanup();
  });
});
