import assert from "assert";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chance } from "../src/shared/chance.js";
import { CARDS } from "../src/shared/cards.js";
import { autoEnergy } from "../src/shared/collection.js";
import { COMBOS, baselineDeck, comboOf, neutralsIn, overlap, poolOf, whyNotFor } from "../scripts/decks/combos.js";
import { load, save } from "../scripts/decks/checkpoint.js";
import { count, freshTally, rateOf } from "../scripts/decks/fitness.js";
import { bestDeck, freshModel, imagine, learn, solve, worthOf } from "../scripts/decks/model.js";
import { openPool } from "../scripts/decks/pool.js";
import { playHere, playMatch, type Job } from "../scripts/decks/play.js";
import { DEFAULTS, begin, converged, step, type Config, type State } from "../scripts/decks/search.js";

const pair = comboOf("cindra+vitrix"), mono = comboOf("nocthra");
const twice = (ids: string[]) => ids.flatMap((id) => [id, id]);
const ofPlanet = (planet: string, n: number) => poolOf(comboOf(planet)).filter((id) => CARDS[id].planet).slice(0, n);

/** A whole run in a few matches. */
const TINY: Config = {
  ...DEFAULTS, seed: 7, combos: ["cindra+vitrix"], blocks: 1, pairGames: 4, deckGames: 4, rounds: [[6, 20]], chunks: 1, winnerGames: 20, otherGames: 20, baselineGames: 20,
};

describe("Deck search", () => {
  describe("legal decks", () => {
    const legal = [...twice(ofPlanet("cindra", 6)), ...twice(ofPlanet("vitrix", 6))];
    it("knows all ten color combinations", () => {
      assert.equal(COMBOS.length, 10);
      assert.equal(COMBOS.filter(({ planets }) => planets.length === 1).length, 4);
      assert.equal(new Set(COMBOS.map(({ id }) => id)).size, 10);
    });
    it("takes 20 to 25 cards", () => {
      assert.equal(whyNotFor(legal, pair), null);
      assert.equal(whyNotFor(legal.slice(0, 20), pair), null);
      assert.match(whyNotFor(legal.slice(0, 19), pair), /20 cards/);
      assert.equal(whyNotFor([...legal, "cafe-m2"], pair), null);
      assert.match(whyNotFor([...legal, "cafe-m2", "cafe-m3"], pair), /at most/);
    });
    it("takes two copies at most, and counts another picture as the same card", () => {
      assert.match(whyNotFor([...legal.slice(0, 20), legal[0]], pair), /copies/);
      assert.match(whyNotFor([...twice(ofPlanet("cindra", 10)).filter((id) => id !== "cindra-ronin"), "cindra-ronin", "cindra-ronin", "cindra-ronin-alt"], comboOf("cindra")), /copies/);
    });
    it("takes exactly its colors", () => {
      assert.match(whyNotFor(legal, mono), /colors/);
      assert.match(whyNotFor(twice(ofPlanet("cindra", 10)), pair), /no card of vitrix/);
      assert.match(whyNotFor([...legal.slice(0, 22), ofPlanet("mosshara", 1)[0]], pair), /two planets/);
      assert.match(whyNotFor([...legal, "cindra-e1"], pair), /energy/i);
    });
    it("counts neutral cards", () => {
      assert.equal(neutralsIn([...legal, "cafe-m2"]), 1);
      assert.equal(poolOf(pair).filter((id) => !CARDS[id].planet).length, 25);
      assert.ok(poolOf(pair).every((id) => !CARDS[id].altOf && CARDS[id].type !== "energy"));
    });
    it("leaves out decks of neutral cards alone, because they get no energy", () => assert.equal(autoEnergy(twice(poolOf(pair).filter((id) => !CARDS[id].planet)).slice(0, 24), {}).length, 0));
    it("draws only legal decks, whatever the cards are worth", () => {
      for (const combo of COMBOS) {
        const model = freshModel(combo), belief = solve(model), random = chance(3, combo.id);
        for (let n = 0; n < 20; n++) {
          assert.equal(whyNotFor(bestDeck(model, imagine(belief, random, 1 + n), combo), combo), null);
          assert.equal(whyNotFor(baselineDeck(combo, random), combo), null);
        }
        // even if only neutral cards are worth anything
        const worth = Float64Array.from([...model.cards.map((id) => (CARDS[id].planet ? -1 : 1)), 0, 0, 0]);
        const deck = bestDeck(model, worth, combo);
        assert.equal(whyNotFor(deck, combo), null);
        assert.equal(deck.length - neutralsIn(deck), combo.planets.length);
      }
    });
  });

  describe("fitness", () => {
    it("is the win rate with its standard error and 95% interval", () => {
      const tally = freshTally();
      count(tally, [...Array<number>(60).fill(1), ...Array<number>(40).fill(0)]);
      const { rate, error, low, high, games } = rateOf(tally);
      assert.equal(games, 100);
      assert.equal(rate, 0.6);
      assert.ok(Math.abs(error - Math.sqrt(0.24 / 100)) < 1e-12);
      assert.ok(Math.abs(low - 0.5020) < 1e-3 && Math.abs(high - 0.6906) < 1e-3, `${low} to ${high}`);
    });
    it("counts a draw as half a win, and stays between 0 and 1", () => {
      const tally = freshTally();
      count(tally, [0.5, 0.5]);
      assert.deepEqual([rateOf(tally).rate, rateOf(tally).error], [0.5, 0]);
      const lost = freshTally();
      count(lost, [0, 0, 0]);
      assert.equal(rateOf(lost).low, 0);
      assert.ok(rateOf(lost).high > 0.3);
      assert.deepEqual([rateOf(freshTally()).low, rateOf(freshTally()).high], [0, 1]);
    });
    it("plays the same match again for the same seed, and others for others", () => {
      const random = chance(1, "decks");
      const job = (seed: number): Job => ({ decks: [baselineDeck(pair, random), baselineDeck(mono, random)], first: 0, seed });
      const jobs = Array.from({ length: 12 }, (_, seed) => job(seed)), results = jobs.map(playMatch);
      assert.deepEqual(jobs.map(playMatch), results);
      assert.ok(new Set(results).size > 1);
    });
    it("finds out which cards win", function () {
      this.timeout(60_000);
      const model = freshModel(mono), random = chance(5, "made up"), good = new Set(model.cards.slice(10, 20));
      for (let block = 0; block < 6; block++) {
        const belief = solve(model);
        learn(model, [Array.from({ length: 600 }, () => {
          const deck = bestDeck(model, imagine(belief, random), mono);
          return { deck, result: random() < 0.3 + 0.03 * deck.filter((id) => good.has(id)).length ? 1 : 0 };
        })]);
      }
      const { mean } = solve(model), best = bestDeck(model, mean, mono);
      assert.ok(best.filter((id) => good.has(id)).length >= 15, best.join());
      assert.ok(worthOf(model, mean, best) > worthOf(model, mean, baselineDeck(mono, random)));
    });
  });

  it("has converged once neutral cards and most others stay the same over three blocks", () => {
    const deck = [...twice(ofPlanet("nocthra", 10)), "cafe-m2", "cafe-m3"];
    const other = [...twice(ofPlanet("nocthra", 20).slice(10)), "cafe-m2", "cafe-m3"];
    const more = [...deck.slice(3), "cafe-m2", "cafe-m3", "cafe-m5"];
    assert.equal(overlap(deck, deck), 1);
    assert.equal(converged([deck, deck, deck]), false);
    assert.equal(converged([other, deck, deck, deck, deck]), true);
    assert.equal(converged([deck, other, deck, deck]), false);
    assert.equal(converged([deck, deck, deck, more]), false);
  });

  it("finds the same with one worker or several, in one go or stopped after every step", async function () {
    this.timeout(180_000);
    const folder = mkdtempSync(join(tmpdir(), "decks-")), file = join(folder, "run.json"), pool = openPool(3);
    try {
      const whole = begin(TINY);
      while (whole.stage !== "done") { await step(whole, pool.play); }
      let state: State = begin(TINY), steps = 0;
      save(file, state);
      while (state.stage !== "done") {
        state = load(file);
        await step(state, playHere);
        save(file, state);
        steps++;
      }
      assert.equal(steps, 3);
      assert.deepEqual(load(file), JSON.parse(JSON.stringify(whole)));
      const { confirmed, baseline } = whole.learners[pair.id];
      assert.equal(confirmed.length, 5);
      for (const { deck, games } of confirmed) { assert.equal(whyNotFor(deck, pair), null); assert.equal(games, 20); }
      assert.equal(baseline.games, 20);
    } finally {
      pool.close();
      rmSync(folder, { recursive: true, force: true });
    }
  });

  it("ends a stage when its time is up, and still confirms what it found", async function () {
    this.timeout(120_000);
    const state = begin({ ...TINY, blocks: 50, rounds: [[6, 20], [5, 20], [5, 20]], chunks: 50 });
    while (state.stage !== "done") { await step(state, async (jobs) => jobs.map(({ seed }) => seed % 2), () => true); }
    assert.deepEqual([state.blocks, state.rounds, state.chunks], [1, 1, 1]);
    assert.equal(state.learners[pair.id].confirmed.length, 5);
  });

  it("says when a worker fails", async () => {
    const pool = openPool(1);
    try { await assert.rejects(pool.play([{ decks: [["no-card"], ["no-card"]], first: 0, seed: 1 }])); } finally { pool.close(); }
  });
});
