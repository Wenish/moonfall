import assert from "assert";
import { DEATH, FLIGHT, planEffects, type Plan } from "../src/client/effectPlan.js";
import { starterDeck } from "../src/shared/collection.js";
import { nextAction } from "../src/shared/bot.js";
import { DOCK, GAINS, TOUCHES, act, activeSeat, clash, createMatch, finishTurn, startTurn, type GameEvent, type Match, type Monster } from "../src/shared/rules.js";

function table(): Match {
  const match = createMatch([["cindra", "vitrix"], ["mosshara", "nocthra"]], [Array(20).fill("cindra-m1"), Array(20).fill("mosshara-m1")], 0);
  startTurn(match);
  for (const side of match.sides) { side.hand = []; side.energy = 12; side.pile = []; side.energies = side.energies.map((_, i) => `${["cindra", "vitrix", "mosshara", "nocthra"][i % 4]}-e1`); }
  return match;
}
function put(match: Match, owner: number, card: string, zone: number, more: Partial<Monster> = {}): number {
  const id = match.nextId++;
  match.monsters.push({ id, owner, card, zone, order: id, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, bounty: 0, quick: 0, look: "", ...more });
  return id;
}
function play(match: Match, seat: number, card: string, aim: { monster?: number; moon?: number } = {}): GameEvent[] {
  const id = match.nextId++;
  match.sides[seat].hand.push({ id, card });
  return act(match, seat, { type: "play", card: id, ...aim });
}
const to = (plan: Plan, id: number) => plan.flights.filter((f) => "monster" in f.to && f.to.monster === id);

describe("how effects are shown", () => {
  it("goes from the card to everyone it touches, and damage shows as it arrives", () => {
    const match = table(), foes = [put(match, 1, "mosshara-m4", DOCK), put(match, 1, "mosshara-m4", 0)];
    const events = play(match, 0, "cindra-rain"), plan = planEffects(events);
    for (const id of foes) {
      const [flight, ...more] = to(plan, id);
      assert.deepStrictEqual([flight.kind, flight.from, flight.start, flight.land, more.length], ["hurt", { card: true }, 0, FLIGHT, 0]);
      const blow = events.find((e) => e.type === "damage" && e.monster === id);
      assert.strictEqual(plan.when.get(blow), FLIGHT);
    }
  });

  it("lets what somebody does as they die set out as they burst, after the clash", () => {
    const events: GameEvent[] = [
      { type: "damage", monster: 1, amount: 3 }, { type: "damage", monster: 2, amount: 1 },
      { type: "trigger", monster: 1, seat: 0, card: "nocthra-m1", trigger: "destroyed", touched: [{ id: 3, what: "weaker" }] },
    ];
    const plan = planEffects(events), [flight] = plan.flights;
    assert.deepStrictEqual([flight.from, flight.to, flight.kind, flight.start, flight.land], [{ monster: 1 }, { monster: 3 }, "weaker", DEATH, DEATH + FLIGHT]);
    assert.strictEqual(plan.when.get(events[2]), DEATH, "and its name shows with it");
    assert.strictEqual(plan.when.get(events[0]), undefined, "the clash waits for nothing");
  });

  it("shows one thing after the other when an effect sets off another", () => {
    const events: GameEvent[] = [
      { type: "damage", monster: 2, amount: 3, effect: true },
      { type: "trigger", monster: 1, seat: 0, card: "cindra-m4", trigger: "attacking", touched: [{ id: 2, what: "destroyed" }] },
      { type: "damage", monster: 1, amount: 1, effect: true },
      { type: "trigger", monster: 2, seat: 1, card: "cindra-m1", trigger: "destroyed", touched: [{ id: 1, what: "hurt" }] },
    ];
    const plan = planEffects(events), [first, second] = plan.flights;
    assert.strictEqual(second.start, first.land + DEATH);
    assert.deepStrictEqual([plan.when.get(events[0]), plan.when.get(events[2])], [first.land, second.land]);
  });

  it("shoots a Quickdraw before the clash, and what a monster does to itself goes nowhere", () => {
    const events: GameEvent[] = [
      { type: "draw", monster: 1, target: 2, amount: 2 }, { type: "damage", monster: 2, amount: 2 }, { type: "damage", monster: 1, amount: 4 },
      { type: "trigger", monster: 3, seat: 0, card: "mosshara-m1", trigger: "turnStart", ability: "grow", touched: [{ id: 3, what: "stronger" }] },
    ];
    const plan = planEffects(events);
    assert.ok(plan.when.get(events[1]) < plan.when.get(events[2]));
    assert.strictEqual(to(plan, 3)[0].from, null);
    assert.strictEqual(to(plan, 3)[0].start, to(plan, 3)[0].land);
  });

  it("sends cards to the deck they come from, and energy to its pile", () => {
    const match = table(), events = play(match, 0, "vitrix-charts"), { flights } = planEffects(events);
    const gains = events.flatMap((e) => ("gains" in e && e.gains) || []);
    assert.ok(gains.length > 0);
    assert.ok(flights.every((f) => "deck" in f.to && f.to.deck === 0));
  });

  it("finds a place and a time for everything in whole matches, never a long one", function () {
    this.timeout(20000);
    const kinds = new Set<string>();
    for (const [a, b] of [[["cindra", "vitrix"], ["mosshara", "nocthra"]], [["nocthra", "cindra"], ["vitrix", "mosshara"]]] as any[]) {
      const match = createMatch([a, b], [[...starterDeck(a)], [...starterDeck(b)]], 0);
      const check = (events: GameEvent[]) => {
        const { flights, when } = planEffects(events);
        for (const { kind, start, land, event } of flights) {
          kinds.add(kind);
          assert.ok(([...TOUCHES, ...GAINS] as string[]).includes(kind) && start >= 0 && land >= start && land <= 3.3, JSON.stringify(event));
        }
        for (const event of events) {
          if ((event.type !== "damage" && event.type !== "block") || !event.effect) { continue; }
          assert.ok(when.get(event) > 0, `${JSON.stringify(event)} of ${JSON.stringify(events)}`);
        }
      };
      check(startTurn(match) ?? []);
      for (let steps = 0; match.winner === -1 && steps < 600; steps++) {
        if (match.showdown?.done) { check(clash(match, match.showdown.moon)); continue; }
        const seat = activeSeat(match), action = nextAction(match, seat);
        if (action) { check(act(match, seat, action)); continue; }
        check(finishTurn(match));
        if (match.winner === -1) { check(startTurn(match) ?? []); }
      }
    }
    for (const kind of ["hurt", "destroyed", "stronger", "cards"]) { assert.ok(kinds.has(kind), kind); }
  });
});
