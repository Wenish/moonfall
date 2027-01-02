import assert from "assert";
import { nextAction, playTurn } from "../src/shared/bot.js";
import { CARDS, PLANET_IDS, explain, isDoctor, isMofu } from "../src/shared/cards.js";
import { boosterPool } from "../src/shared/collection.js";
import { DARK_MOON, HOLD_CAP, MOONS, REIGN } from "../src/shared/constants.js";
import { readPreview, writePreview } from "../src/shared/lobby.js";
import {
  DOCK, act, activeSeat, at, clash, createMatch, finishTurn, passThrough, powerOf, reignOf, startTurn, whyNot, wonByReign, type GameEvent, type Match,
} from "../src/shared/rules.js";

const DOCTOR = "nocthra-doctor";

describe("Dr. Mofu", () => {
  let match: Match;
  const rich = () => { for (const side of match.sides) { side.pile = []; side.energy = 30; side.hand = []; } };
  /** Seat 0's turn. Both can pay for anything. */
  function table() {
    const energies = PLANET_IDS.flatMap((planet) => Array<string>(planet === "nocthra" ? 6 : 2).fill(`${planet}-e1`));
    match = createMatch([[...PLANET_IDS], [...PLANET_IDS]], [Array(20).fill("cindra-m1"), Array(20).fill("nocthra-m1")], 0, [energies, energies]);
    startTurn(match);
    rich();
  }
  const put = (owner: number, card: string, zone: number, extra: Record<string, unknown> = {}) => {
    const id = match.nextId++;
    match.monsters.push({
      id, owner, card, zone, order: id, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0,
      pinned: false, acts: 0, bounty: 0, quick: 0, look: "", ...extra,
    });
    return id;
  };
  const find = (id: number) => match.monsters.find((m) => m.id === id);
  let events: GameEvent[];
  const told = (type: GameEvent["type"]) => events.filter((e) => e.type === type);
  const play = (card: string, target: { monster?: number; moon?: number } = {}) => {
    const seat = activeSeat(match), id = match.nextId++;
    match.sides[seat].hand.push({ id, card });
    assert.strictEqual(whyNot(match, seat, { type: "play", card: id, ...target }), null, card);
    events = act(match, seat, { type: "play", card: id, ...target });
    const played = events.find((e) => e.type === "play");
    return played?.type === "play" ? played.monster : undefined;
  };
  const move = (monster: number, to: number) => { events = act(match, match.turn, { type: "move", monster, to }); };
  const next = () => { events = [...finishTurn(match), ...startTurn(match)]; if (match.winner === -1) { rich(); } };
  const moons = () => match.moons.length;

  beforeEach(() => table());

  it("is a super rare of Nocthra's boosters, says how long it takes, and is no small Mofu", () => {
    const card = CARDS[DOCTOR];
    assert.deepStrictEqual([card.rarity, card.planet, card.type, card.reign], ["super", "nocthra", "monster", REIGN]);
    assert.ok(boosterPool("nocthra", "super").includes(card) && !boosterPool("cindra", "super").includes(card));
    assert.ok(card.effect.includes(`${REIGN} turns`), "the card and the rules have the same number");
    assert.ok(explain(card).some(({ name, meaning }) => name === "Dark Moon" && meaning.includes(`with ${REIGN} you win`)));
    assert.ok(isDoctor(DOCTOR) && !isMofu(DOCTOR));
    assert.deepStrictEqual(Object.values(CARDS).filter(({ reign }) => reign).map(({ id }) => id), [DOCTOR]);
  });

  it("raises a third moon and lands on it, tired, without a showdown", () => {
    assert.strictEqual(moons(), MOONS);
    const id = play(DOCTOR);
    assert.deepStrictEqual([moons(), find(id).zone, find(id).tired, match.showdown], [3, DARK_MOON, true, null]);
    assert.deepStrictEqual(told("moonrise"), [{ type: "moonrise", seat: 0, moon: DARK_MOON, monster: id }]);
  });

  it("captures it, gets a point for each turn he holds it, and wins with the last one", () => {
    play(DOCTOR);
    next();
    assert.deepStrictEqual([match.sides[0].score, match.moons[DARK_MOON].holder, reignOf(match)], [1, 0, { seat: 0, count: 0, of: REIGN }]);
    for (let turn = 1; turn <= REIGN; turn++) {
      assert.strictEqual(match.winner, -1);
      next(); // the enemy does nothing, and it's his turn again
      assert.deepStrictEqual(told("reign"), [{ type: "reign", seat: 0, moon: DARK_MOON, count: turn, of: REIGN }]);
      assert.strictEqual(match.sides[0].score, 1 + turn);
      if (turn < REIGN) { next(); }
    }
    assert.deepStrictEqual([match.winner, match.winMoon, wonByReign(match)], [0, DARK_MOON, true]);
    assert.ok(match.sides[0].score < match.sides[0].goal, "long before 8 points");
  });

  it("only raises one: the next Dr. Mofu, of either player, comes to the dock", () => {
    play(DOCTOR);
    rich();
    const second = play(DOCTOR);
    assert.deepStrictEqual([moons(), find(second).zone, told("moonrise").length], [3, DOCK, 0]);
    next();
    const theirs = play(DOCTOR);
    assert.deepStrictEqual([moons(), find(theirs).zone], [3, DOCK]);
  });

  it("falls with him, and sends everyone else there home. Then another can raise it again", () => {
    const doctor = play(DOCTOR), friend = put(0, "cindra-m1", DARK_MOON), held = put(0, "cindra-m1", 0);
    next();
    const killer = put(1, "cindra-m6", DOCK, { bonus: 10 });
    move(killer, DARK_MOON);
    passThrough(match);
    assert.ok(!find(doctor) && !find(friend));
    assert.deepStrictEqual([moons(), find(killer).zone, find(held).zone], [2, DOCK, 0]);
    const theirs = play(DOCTOR);
    assert.deepStrictEqual([moons(), find(theirs).zone, match.moons[DARK_MOON].reign], [3, DARK_MOON, 0]);
  });

  it("falls when he's sent home or moves away, not when he only has less Power", () => {
    const doctor = play(DOCTOR), friend = put(0, "cindra-m1", DARK_MOON);
    next();
    play("vitrix-t2", { monster: doctor });
    assert.deepStrictEqual([moons(), find(doctor).zone, find(friend).zone, told("moonfall").length], [2, DOCK, DOCK, 1]);
    next();
    move(doctor, 0);
    assert.deepStrictEqual([moons(), find(doctor).zone], [2, 0], "moving there later raises nothing");
  });

  it("waits with falling until a showdown there is over", () => {
    const doctor = play(DOCTOR), friend = put(0, "cindra-m6", DARK_MOON, { bonus: 20 });
    next();
    const attacker = put(1, "cindra-m1", DOCK);
    move(attacker, DARK_MOON);
    play("vitrix-t2", { monster: doctor });
    passThrough(match);
    assert.ok(!find(attacker), "the clash went on without him");
    assert.deepStrictEqual([match.showdown, moons(), find(friend).zone, find(doctor).zone], [null, 2, DOCK, DOCK]);
  });

  it("starts to count anew when another Dr. Mofu takes the moon", () => {
    play(DOCTOR);
    next(); next();
    match.moons[DARK_MOON].reign = Math.max(1, REIGN - 1);
    next();
    const theirs = put(1, DOCTOR, DOCK, { bonus: 5 });
    move(theirs, DARK_MOON);
    passThrough(match);
    assert.deepStrictEqual([moons(), find(theirs).zone], [3, DARK_MOON], "he keeps it up");
    next();
    assert.deepStrictEqual(reignOf(match), { seat: 1, count: 0, of: REIGN });
    assert.strictEqual(match.winner, -1);
  });

  it("counts for nobody while nobody holds the moon", () => {
    play(DOCTOR);
    assert.strictEqual(reignOf(match), null, "not before he captured it");
    next();
    assert.strictEqual(reignOf(match).seat, 0);
  });

  it("counts for the last point: two moons of three get past the cap", () => {
    play(DOCTOR);
    put(0, "cindra-m6", 0);
    next();
    Object.assign(match.sides[0], { score: HOLD_CAP });
    match.moons[DARK_MOON].reign = 0;
    next();
    assert.strictEqual(match.winner, 0);
  });

  it("lets cards about the other moon reach all others", () => {
    const doctor = play(DOCTOR);
    next();
    play("cindra-storm", { moon: DARK_MOON });
    assert.strictEqual(find(doctor).damage, 1, "nobody of theirs elsewhere");
    put(1, "cindra-m1", 1);
    play("cindra-storm", { moon: DARK_MOON });
    assert.strictEqual(find(doctor).damage, 3);
    const left = put(0, "cindra-m4", 0), right = put(1, "cindra-m4", 1, { bonus: 9 });
    play("vitrix-swap");
    assert.deepStrictEqual([find(left).zone, find(right).zone, find(doctor).zone], [1, 0, DARK_MOON], "Orbit Swap leaves him where he is");
  });

  it("lets Torii Gate lead off the dark moon, to the side with more room", () => {
    play(DOCTOR);
    const walker = put(0, "cindra-m4", DARK_MOON);
    put(0, "cindra-m1", 0);
    play("vitrix-torii", { moon: DARK_MOON });
    assert.deepStrictEqual([find(walker).zone, at(match, 1, 0).length, moons()], [1, 2, 2], "both went to the right one, and his moon fell");
  });

  it("lets whoever goes to \"the other one\" leave the dark moon for the emptier one, never for the dock", () => {
    play(DOCTOR);
    const walker = put(0, "cindra-m4", DARK_MOON), left = put(0, "cindra-m1", 0);
    play("vitrix-plane", { monster: walker });
    assert.strictEqual(find(walker).zone, 1);
    // from an outer moon it still goes to the other outer one
    play("vitrix-plane", { monster: left });
    assert.deepStrictEqual([find(left).zone, moons()], [1, 3]);
  });

  it("doesn't trip over a Trick aimed at the moon after it fell", () => {
    play(DOCTOR);
    put(0, "cindra-m1", 0);
    next();
    const attacker = put(1, "cindra-m6", DOCK);
    move(attacker, 0);
    assert.strictEqual(match.showdown.moon, 0);
    // the newest resolves first: he's sent home, and the one below it has no moon left
    match.showdown.chain.push({ id: match.nextId++, seat: 1, card: "nocthra-t3", moon: DARK_MOON, source: -1 }, { id: match.nextId++, seat: 1, card: "vitrix-t2", monster: at(match, DARK_MOON, 0)[0].id, source: -1 });
    assert.doesNotThrow(() => passThrough(match));
    assert.strictEqual(moons(), 2);
  });

  it("packs a third moon into the small table", () => {
    play(DOCTOR);
    next();
    const seen = readPreview(writePreview(match, (seat) => seat));
    assert.deepStrictEqual(seen.moons, [-1, -1, 0]);
    assert.deepStrictEqual(seen.pieces.map(({ chair, zone }) => [chair, zone]), [[0, DARK_MOON]]);
    table();
    put(1, "cindra-m1", 1);
    const plain = readPreview(writePreview(match, (seat) => seat));
    assert.deepStrictEqual([plain.moons, plain.pieces.map(({ chair, zone }) => [chair, zone])], [[-1, -1], [[1, 1]]]);
  });

  it("is a threat bots answer, and one they use", () => {
    const doctor = play(DOCTOR);
    next();
    match.moons[DARK_MOON].reign = REIGN - 1;
    put(1, "cindra-m6", DOCK);
    put(1, "cindra-m4", DOCK);
    playTurn(match);
    assert.ok(!find(doctor) || find(doctor).zone === DOCK, "the last chance isn't missed");
    assert.strictEqual(moons(), 2);
    table();
    match.sides[0].hand = [{ id: 900, card: DOCTOR }];
    assert.deepStrictEqual(nextAction(match, 0), { type: "play", card: 900 });
  });

  it("leaves whole matches with him in both decks sound", () => {
    let raised = 0, fell = 0, won = 0;
    for (let n = 0; n < 24; n++) {
      const deck = [...Array(2).fill(DOCTOR), ...["nocthra-m1", "nocthra-m2", "nocthra-m4", "cindra-m1", "cindra-m2", "cindra-m4", "cindra-t2", "nocthra-t2", "vitrix-t2"].flatMap((id) => [id, id])];
      const mixed = (by: number) => deck.map((_, i) => deck[(i * by + n) % deck.length]);
      match = createMatch([["nocthra", "nocthra"], ["nocthra", "nocthra"]], [mixed(7), mixed(11)], n % 2);
      const note = (list: GameEvent[]) => { raised += list.filter((e) => e.type === "moonrise").length; fell += list.filter((e) => e.type === "moonfall").length; };
      while (match.winner === -1 && match.round < 40) {
        note(startTurn(match));
        while (match.winner === -1) {
          if (match.showdown?.done) { note(clash(match, match.showdown.moon)); }
          const action = nextAction(match, activeSeat(match));
          if (!action) { note(finishTurn(match)); break; }
          note(act(match, activeSeat(match), action));
          assert.ok(moons() === 2 || match.showdown || match.monsters.some((m) => m.zone === DARK_MOON && isDoctor(m.card)), "the moon is up only with him");
          assert.ok(match.monsters.every((m) => m.zone < moons() && powerOf(match, m) >= 0), "nobody stands on a moon that fell");
        }
      }
      assert.notStrictEqual(match.winner, -1);
      if (wonByReign(match)) { won++; }
    }
    assert.ok(raised > 10 && fell > 0 && won > 0, `${raised} raised, ${fell} fell, ${won} won by it`);
  });
});
