import assert from "assert";
import { playTurn } from "../src/shared/bot.js";
import { CARDS, PLANET_IDS, baseOf } from "../src/shared/cards.js";
import { CHARMS } from "../src/shared/charms.js";
import { freshProfile, isCard, isEnergy } from "../src/shared/collection.js";
import { DARES, FOR_DUST, FOR_MORE, RULES, dareText } from "../src/shared/dares.js";
import { ENCOUNTERS, effectWords } from "../src/shared/encounters.js";
import { canEngrave } from "../src/shared/engravings.js";
import { FOES, foesOf } from "../src/shared/foes.js";
import {
  CAMPFIRE, CLEAN, LEAST_CARDS, LEVELS, LEVEL_RULES, NIGHT_COINS, SKIP_DUST, START_LIGHT, LENT, campfireLight, canBring, createRun, dealFight, decide, endFight, firstCards,
  goalOf, isRun, keepRun, leaveRun, payNight, placeOf, planetOfDay, rerollPrice, roads, rulesOf, scoreOf, travel, viewOf, whyNotChoice, type PlaceKind, type Run, type Task, forBoth } from "../src/shared/night.js";
import { callOf, doing } from "../src/client/nightWords.js";
import { CAFE_LIFT, CASHIER, GATE, LESSON, atCafeLift, atCoffee, atGate, atGrader, atLesson, atTactics, clearSpot, step, type Walker } from "../src/shared/lobby.js";
import { CAFE, LANTERNS, LANTERN_IDS, hasLantern } from "../src/shared/lanterns.js";
import { BOOK, BOOK_SIZE, metOf } from "../src/shared/nightBook.js";
import { BLESSINGS, SPIRITS } from "../src/shared/spirits.js";
import { act, finishTurn, leavePartner, powerOf, priceOf, startTurn, type Match } from "../src/shared/rules.js";
import { leaning, themesOf } from "../src/shared/themes.js";

const OWN = { card: "cafe-m3", look: "" };
const start = (seed: number, level = 0, planet = PLANET_IDS[seed % 4]) => createRun({ seed, level, crew: [{ planet, own: OWN }] });
/** Decides about everything that's open: always the same pick, or nothing. */
function settle(run: Run, pick = 0) {
  for (let i = 0; run.crew.some(({ tasks }) => tasks.length); i++) {
    assert.ok(i < 100, `stuck at ${JSON.stringify(run.crew.map(({ tasks }) => tasks[0]))}`);
    const seat = run.crew.findIndex(({ tasks }) => tasks.length), [task] = run.crew[seat].tasks;
    const last = task.kind === "encounter" ? ENCOUNTERS[task.id].choices.length - 1 : task.kind === "trader" || task.kind === "deck" ? -1 : 0;
    if (decide(run, seat, { pick })) { assert.strictEqual(decide(run, seat, { pick: last }), undefined, JSON.stringify(task)); }
  }
}
/** Walks a whole run and wins every fight without a scratch. `turn` picks the way. `before` sees what there is to decide after a place, `each` what's at the next. */
function walk(run: Run, turn: (step: number, ways: number[]) => number, each: (run: Run) => void = () => {}, before: (run: Run) => void = () => {}): Run {
  for (let step = 0; !run.over; step++) {
    before(run);
    settle(run);
    const ways = roads(run);
    assert.ok(ways.length, "there's always a way");
    assert.strictEqual(travel(run, ways[turn(step, ways) % ways.length]), undefined);
    each(run);
    if (run.crew.some(({ tasks }) => tasks[0]?.kind === "dare")) { settle(run, step % 3 - 1); }
    if (run.foe) { assert.ok(endFight(run, true, 0).coins > 0); }
  }
  return run;
}
/** A run standing in front of this decision. */
function facing(task: Task, options: { charms?: string[]; level?: number; dust?: number; light?: number } = {}): Run {
  const run = start(1, options.level);
  run.crew[0].tasks = [task];
  run.crew[0].dust = options.dust ?? run.crew[0].dust;
  run.charms.push(...(options.charms ?? []));
  run.light = options.light ?? run.light;
  return run;
}
/** A run in a fight with this enemy. */
function fighting(foe: string, options: { level?: number; stop?: number; way?: number[] } = {}): Run {
  const run = start(1, options.level);
  run.crew[0].tasks = [];
  return Object.assign(run, { foe, stop: options.stop ?? 0, way: options.way ?? [0, 0] });
}

describe("The Long Night", () => {
  it("has enemies, encounters and charms that hold together", () => {
    for (const { id, deck, later = [], ace, charms, second, portrait, kind, line } of Object.values(FOES)) {
      for (const card of [...deck, ...later, ...(ace ? [ace] : [])]) { assert.ok(isCard(card) && !isEnergy(CARDS[card]), `${id}: ${card}`); }
      for (const charm of [...charms, ...(second ? [second] : [])]) { assert.strictEqual(CHARMS[charm]?.rarity, "foe", `${id}: ${charm}`); }
      assert.ok(portrait === "barista" || CARDS[portrait]?.type === "monster", `${id}: ${portrait}`);
      assert.ok(line && deck.length >= 10, id);
      assert.strictEqual(charms.length > 0 && !!second, kind !== "fight", `${id}: strong enemies have a rule, others don't`);
    }
    for (const planet of [...PLANET_IDS, null]) {
      assert.ok(foesOf("fight", planet).length >= 3 && foesOf("elite", planet).length >= 2 && foesOf("boss", planet).length >= 1, String(planet));
    }
    for (const { id, choices } of Object.values(ENCOUNTERS)) {
      assert.ok(choices.length >= 2 && choices.length <= 3, id);
      for (const { does, chance, else: or, afterElse, after } of choices) {
        assert.ok(after && (chance === undefined) === !or && !or === !afterElse, id);
        for (const { card } of [does, or ?? {}]) { assert.ok(!card || isCard(card), id); }
        assert.ok(!/undefined|NaN/.test(effectWords(does)), id);
      }
      assert.strictEqual(whyNotChoice({ light: 1, most: 1 }, 0, choices.at(-1).does), null, `${id}: the last choice always works`);
    }
    assert.strictEqual(LEVEL_RULES.length, LEVELS);
  });

  it("starts with other cards in every run, that can be played and have a star, and the same for the same seed", () => {
    const tiers = new Set<string>();
    for (const planet of PLANET_IDS) {
      const decks = Array.from({ length: 500 }, (_, seed) => firstCards(planet, seed));
      for (const [seed, deck] of decks.entries()) {
        const cards = deck.map((id) => CARDS[id]), told = `${planet} ${seed}: ${deck}`;
        assert.deepStrictEqual([deck.length, new Set(deck.map(baseOf)).size], [10, 8], told);
        assert.ok(deck.every((id) => canBring(id, planet)), told);
        assert.ok(cards.slice(0, 4).every(({ type, cost, rarity }) => type === "monster" && cost === 2 && rarity === "common"), `${told}: something to play from the start`);
        assert.ok(cards.filter(({ type }) => type === "monster").length >= 9, told);
        assert.ok(cards[9].type === "monster" && ["rare", "super"].includes(cards[9].rarity), `${told}: a star`);
        cards.forEach(({ rarity }) => tiers.add(rarity));
      }
      assert.ok(new Set(decks.map(String)).size > 490, `${planet}: hardly ever the same twice`);
      assert.deepStrictEqual(firstCards(planet, 7), decks[7]);
      assert.notDeepStrictEqual(firstCards(planet, 7, 1), decks[7], "two on the same planet have different ones");
      const daily = () => createRun({ seed: 7, day: "2026-12-31", crew: [{ planet }] }).crew[0].deck;
      assert.deepStrictEqual(daily(), daily(), "a daily run is fair");
    }
    assert.strictEqual(tiers.size, 4, "of every rarity");
  });

  it("starts with ten cards of the planet and the café, one's own card and a charm to pick", () => {
    for (const planet of PLANET_IDS) {
      const run = start(3, 0, planet), [who] = run.crew;
      assert.deepStrictEqual(who.deck, [...firstCards(planet, 3), OWN.card]);
      assert.strictEqual(run.light, START_LIGHT);
      assert.ok(canBring(LENT[planet], planet));
      assert.ok(who.tasks[0].kind === "charm" && new Set(who.tasks[0].charms).size === 3);
      assert.deepStrictEqual(roads(run), [], "the charm comes first");
    }
    assert.ok(!canBring("vitrix-m1", "cindra") && !canBring("cindra-e1", "cindra") && !canBring("nope", "cindra") && !canBring(null, "cindra") && !canBring("toString", "cindra"));
  });

  it("can be walked to its end on every way, with a campfire before each boss and fights that can't be avoided", () => {
    const coins: number[] = [], places = new Set<PlaceKind>();
    for (let seed = 0; seed < 300; seed++) {
      const run = start(seed), stops = run.stops.map(({ planet }) => planet);
      assert.ok(stops[2] === null && stops[0] && stops[1] && stops[0] !== stops[1]);
      for (const { steps, boss, planet } of run.stops) {
        assert.strictEqual(steps.length, 7);
        assert.ok(steps[0].every(({ kind }) => kind === "fight") && steps[5].every(({ kind }) => kind === "campfire") && steps[6].length === 1 && steps[6][0].kind === "boss");
        assert.ok(steps[0].length >= 2, "there's something to choose");
        assert.strictEqual(FOES[boss].planet, planet);
        steps.slice(0, -1).forEach((row, step) => {
          for (const { next, lane } of row) {
            assert.ok(next.length && next.every((to) => steps[step + 1].some((place) => place.lane === to)));
            // paths don't cross
            assert.ok(!next.some((to) => to !== lane && step < 5 && row.some((other) => other.lane === to && other.next.includes(lane))));
          }
          assert.ok(steps[step + 1].every(({ lane }) => row.some(({ next }) => next.includes(lane))), "no place without a way to it");
        });
      }
      walk(run, (step) => (seed * 7 + step * step) % 5, () => places.add(placeOf(run).kind));
      assert.strictEqual(run.over, "won");
      assert.strictEqual(run.won.boss, 3);
      assert.strictEqual(run.crew[0].planets.length, 3);
      assert.ok(run.crew[0].deck.every(isCard) && new Set(run.charms).size === run.charms.length);
      coins.push(run.coins);
    }
    assert.strictEqual(places.size, 7);
    const mean = coins.reduce((sum, n) => sum + n, 0) / coins.length;
    assert.ok(mean > 395 && mean < 465, `a won run pays about 430 coins, not ${mean}`);
    assert.ok(Math.min(...coins) >= 255 && Math.max(...coins) <= 550, `${Math.min(...coins)} to ${Math.max(...coins)}`);
  });

  it("is the same for the same seed, and another for another", () => {
    const tell = (seed: number) => JSON.stringify(walk(start(seed, 0, "cindra"), (step) => step));
    assert.strictEqual(tell(5), tell(5));
    assert.notStrictEqual(tell(5), tell(6));
    const fight = () => { const run = fighting("enkai"); return JSON.stringify(dealFight(run)); };
    assert.strictEqual(fight(), fight(), "beginning a fight again brings the same cards");
    assert.strictEqual(new Set(Array.from({ length: 40 }, (_, seed) => planetOfDay(seed))).size, 4, "every planet has its days");
  });

  it("survives being saved, and refuses runs with things that are gone", () => {
    walk(start(11), (step) => step, (run) => { assert.ok(isRun(JSON.parse(JSON.stringify(run)))); });
    const broken = (change: (run: Run) => void) => { const run = start(11); change(run); return isRun(run); };
    assert.ok(!isRun(null) && !isRun({}));
    assert.ok(!broken((run) => { run.version = 0; }));
    assert.ok(!broken((run) => { run.foe = "gone"; }));
    assert.ok(!broken((run) => { run.charms.push("gone"); }));
    assert.ok(!broken((run) => { run.crew[0].deck.push("gone"); }));
    assert.ok(!broken((run) => { run.crew[0].tasks = [{ kind: "encounter", id: "gone" }]; }));
    assert.ok(!broken((run) => { run.dare = { id: "gone" }; }) && !broken((run) => { run.crew[0].tasks = [{ kind: "dare", foe: "nest", dares: [{ id: "ruled", rule: "gone" }] }]; }));
    assert.ok(broken((run) => { delete run.seen; }), "runs from before there were dares go on");
  });

  it("only goes where a way leads, and only when nothing is left to do", () => {
    const run = start(2);
    assert.ok(travel(run, run.stops[0].steps[0][0].lane));
    settle(run);
    for (const lane of [-1, 3, 0.5, "0", null, undefined, {}]) { assert.ok(travel(run, lane), String(lane)); }
    const [lane] = roads(run);
    assert.strictEqual(travel(run, lane), undefined);
    assert.ok(run.foe && !roads(run).length);
    assert.ok(travel(run, placeOf(run).next[0]), "not past an enemy");
    assert.ok(decide(run, 0, { pick: 0 }), "nothing to decide in a fight");
    endFight(run, true, 2);
    assert.strictEqual(run.light, START_LIGHT - 2);
    assert.ok(travel(run, placeOf(run).next[0]), "the reward comes first");
  });

  it("offers a dare for stardust and one for more before each fight but the first and the last", () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 60; seed++) {
      walk(start(seed), (step) => seed + step, (run) => {
        const place = placeOf(run), [task] = run.crew[0].tasks, plain = (run.stop === 0 && run.way.length === 1) || (run.stop === 2 && place.kind === "boss");
        if (!["fight", "elite", "boss"].includes(place.kind)) { return; }
        assert.deepStrictEqual([!!run.foe, task?.kind === "dare"], [plain, !plain]);
        if (task?.kind !== "dare") { return; }
        const [small, large] = task.dares;
        assert.ok(FOR_DUST.includes(small.id) && FOR_MORE.includes(large.id) && isRun(JSON.parse(JSON.stringify(run))));
        assert.ok(!large.rule || (RULES.includes(large.rule) && !FOES[task.foe].charms.includes(large.rule)), "a rule it doesn't have yet");
        for (const dared of task.dares) { seen.add(dared.id); assert.ok(!/[{}]|undefined/.test(dareText(dared, 1) + dareText(dared, 2))); }
        assert.deepStrictEqual(roads(run), []);
      });
    }
    assert.deepStrictEqual([...seen].sort(), Object.keys(DARES).sort());
  });

  it("makes a fight harder in the way that was dared, and begins it the same again", () => {
    const deal = (dare?: Run["dare"]) => { const run = Object.assign(fighting("nest"), dare ? { dare } : {}), match = dealFight(run); return { run, match, me: match.sides[0], foe: match.sides[1] }; };
    const plain = deal(), dared = (id: string, rule?: string) => { const dealt = deal({ id, ...(rule ? { rule } : {}) }); assert.deepStrictEqual(dealFight(dealt.run), dealt.match); return dealt; };
    assert.strictEqual(dared("charged").foe.pile.length, plain.foe.pile.length - 2);
    assert.strictEqual(dared("awake").foe.hand.length, plain.foe.hand.length + 2);
    assert.strictEqual(new Set(dared("awake").match.sides.flatMap(({ hand }) => hand.map(({ id }) => id))).size, 10);
    assert.strictEqual(dared("dusk").match.dark, plain.match.dark - 4);
    assert.strictEqual(goalOf(dared("long").run), goalOf(plain.run) + 2);
    assert.strictEqual(dared("long").me.goal, plain.me.goal + 2);
    assert.deepStrictEqual(dared("strong").foe.charms, ["foe-strong"]);
    assert.deepStrictEqual(dared("ruled", "foe-plates").foe.charms, ["foe-plates"]);
    const { match } = dared("late");
    assert.strictEqual(match.turn, 1);
    for (let i = 0; i < 60 && match.winner === -1; i++) { startTurn(match); if (match.winner === -1) { playTurn(match); } }
    assert.notStrictEqual(match.winner, -1);
  });

  it("pays what was dared if it was kept, and takes Light if not, but never the last", () => {
    for (const { id, reward, most = 0, round = 1, fine } of Object.values(DARES)) {
      const end = (scored: number, rounds: number, light = START_LIGHT) => { const run = Object.assign(fighting("nest"), { dare: { id }, light }); run.crew[0].dust = 0; endFight(run, true, scored, rounds); return run; };
      const kept = end(Math.max(2, most), round), [who] = kept.crew, [first, ...more] = who.tasks;
      assert.deepStrictEqual([kept.last, kept.dare, first.kind], [{ clean: false, dare: id, kept: true }, undefined, "cards"]);
      assert.ok(who.dust >= 20 + (reward.dust ?? 0) && who.dust <= 30 + (reward.dust ?? 0), id);
      if (reward.dust) { assert.deepStrictEqual(more, []); }
      if (reward.charm) { assert.ok(more[0].kind === "charm" && more[0].charms.length === 2 && more[0].charms.every((charm) => CHARMS[charm].rarity === reward.charm)); }
      if (reward.cards) { assert.ok(more[0].kind === "cards" && !more[0].from && more[0].cards.every((card) => CARDS[card].rarity === reward.cards)); }
      if (reward.deck) { assert.deepStrictEqual(more, [{ kind: "deck", what: reward.deck }]); }
      if (!fine) { continue; }
      const missed = end(most + 2, round + 1);
      assert.deepStrictEqual([missed.last.kept, missed.crew[0].tasks.length, missed.light], [false, 1, START_LIGHT - most - 2 - fine]);
      assert.deepStrictEqual([end(most + 2, round + 1, most + 3).light, end(most + 2, round + 1, most + 3).over], [1, ""]);
    }
  });

  it("brings stardust for a clean win and for taking no card, and other cards or goods for stardust", () => {
    const win = (scored: number) => { const run = fighting("nest"); run.crew[0].dust = 100; endFight(run, true, scored); return run; };
    const run = win(CLEAN.points), [who] = run.crew;
    assert.strictEqual(who.dust - win(CLEAN.points + 1).crew[0].dust, CLEAN.dust);
    const shown = () => (who.tasks[0] as Extract<Task, { kind: "cards" }>).cards, before = shown(), had = who.dust;
    assert.strictEqual(rerollPrice(who, []), 15);
    assert.strictEqual(decide(run, 0, { pick: 0, what: "reroll" }), undefined);
    assert.deepStrictEqual([who.dust, rerollPrice(who, []), shown().length], [had - 15, 25, 3]);
    assert.ok(!shown().some((card) => before.includes(card)), "all others");
    who.dust = 24;
    assert.ok(decide(run, 0, { pick: 0, what: "reroll" }));
    assert.strictEqual(decide(run, 0, { pick: -1 }), undefined);
    assert.strictEqual(who.dust, 24 + SKIP_DUST);

    const gift = facing({ kind: "cards", cards: ["cindra-m1"] }, { dust: 100 });
    assert.ok(decide(gift, 0, { pick: 0, what: "reroll" }), "only what a fight brought");
    decide(gift, 0, { pick: -1 });
    assert.strictEqual(gift.crew[0].dust, 100);

    const shop = facing({ kind: "trader", remove: 60, removed: true, cards: [{ id: "cindra-m2", price: 60, sold: true }], charms: [{ id: "ember", price: 100, sold: false }] }, { dust: 100 });
    assert.strictEqual(decide(shop, 0, { pick: 0, what: "reroll" }), undefined);
    const [task] = shop.crew[0].tasks;
    assert.ok(task.kind === "trader" && task.removed && task.remove === 60 && task.cards.length === 5 && !task.cards.some(({ id, sold }) => id === "cindra-m2" || sold) && !task.charms.some(({ id }) => id === "ember"));
    const boss = win(0);
    boss.crew[0].rolls = 3;
    boss.crew[0].tasks = [];
    endFight(Object.assign(boss, { foe: "enkai" }), true, 0);
    assert.strictEqual(rerollPrice(boss.crew[0], []), 15, "cheap again at the next stop");
  });

  it("begins with a lantern: cards that fit, more or less Light and stardust, and its rule as the first charm", () => {
    const lit = (lantern: string, seed = 3, level = 0) => createRun({ seed, level, crew: [{ planet: PLANET_IDS[seed % 4], own: OWN, lantern }] });
    for (let seed = 1; seed <= 24; seed++) {
      const plain = createRun({ seed, crew: [{ planet: PLANET_IDS[seed % 4], own: OWN }] });
      assert.deepStrictEqual([plain.lanterns, plain.charms], [[CAFE], []]);
      for (const id of LANTERN_IDS) {
        const run = lit(id, seed), [who] = run.crew, { cards, bare, most = 0, dust = 0 } = LANTERNS[id];
        assert.ok(isRun(JSON.parse(JSON.stringify(run))), id);
        assert.deepStrictEqual([run.charms, run.most, run.light, who.dust], [id === CAFE ? [] : [id], START_LIGHT + most, START_LIGHT + most, 40 + dust]);
        const rest = [...who.deck];
        for (const card of plain.crew[0].deck) { const at = rest.indexOf(card); if (at !== -1) { rest.splice(at, 1); } else { assert.ok(bare && ["cafe-m3", "cafe-m5", "cafe-m6"].includes(card), `${id} has no ${card}`); } }
        assert.strictEqual(rest.length, cards ? 2 : 0, id);
        assert.ok(rest.every((card) => cards(CARDS[card])), id);
        assert.deepStrictEqual([who.deck.length, who.deck.at(-2)], [11 + (cards ? 2 : bare ? -2 : 0), plain.crew[0].deck.at(-2)], "the star stays the last one");
      }
    }
    assert.ok(!isRun({ ...lit(CAFE), lanterns: ["lamp-disco"] }));
    const magpie = lit("lamp-magpie"), [who] = magpie.crew;
    assert.deepStrictEqual([rerollPrice(who, magpie.charms), rerollPrice({ rolls: 1 }, magpie.charms), rerollPrice({ rolls: 2 }, magpie.charms)], [0, 15, 25]);
    assert.strictEqual(campfireLight(magpie), CAMPFIRE - 2);
    // two who carry the same one pay its price once
    const same = createRun({ seed: 1, crew: [{ planet: "cindra", lantern: "lamp-moth" }, { planet: "vitrix", lantern: "lamp-moth" }] });
    assert.deepStrictEqual([same.charms, same.most, same.lanterns], [["lamp-moth"], START_LIGHT - 4, ["lamp-moth", "lamp-moth"]]);
    leaveRun(same, 0);
    assert.deepStrictEqual(same.lanterns, ["lamp-moth"]);
  });

  it("opens lanterns: a first boss, three kept dares, 200 stardust and a won run", () => {
    const run = fighting("nest");
    for (let i = 1; i <= 3; i++) { endFight(Object.assign(run, { foe: "nest", dare: { id: "awake" } }), true, 0); run.crew[0].tasks = []; run.crew[0].dust = 0; assert.deepStrictEqual(run.opened, i < 3 ? undefined : ["lamp-paper"]); }
    run.crew[0].dust = 199;
    endFight(Object.assign(run, { foe: "enkai" }), true, 0);
    assert.deepStrictEqual([...run.opened].sort(), ["lamp-magpie", "lamp-moth", "lamp-paper"]);
    const last = fighting("deathskull", { stop: 2 }), profile = freshProfile();
    const won = endFight(last, true, 0);
    assert.deepStrictEqual(LANTERN_IDS.filter((id) => hasLantern(profile.night, id)), [CAFE, "lamp-tinker"]);
    payNight(profile, { ...last, level: 4, lanterns: ["lamp-tinker"] }, won, "2026-12-31");
    payNight(profile, { ...last, level: 2, lanterns: ["lamp-tinker"] }, won, "2026-12-31");
    payNight(profile, { ...last, day: "2026-12-31", lanterns: ["lamp-paper"] }, won, "2026-12-31");
    assert.deepStrictEqual([profile.night.lanterns, profile.night.dawns], [["lamp-moth", "lamp-hollow"], { "lamp-tinker": 4 }], "a daily run's lantern isn't theirs");
  });

  it("lets them pick 1 of 2 charms from a strong enemy, never one that's offered twice, and notes all they've met", () => {
    const run = Object.assign(fighting("siege"), { dare: { id: "ruled", rule: "foe-walls" } });
    endFight(run, true, 0);
    const charms = run.crew[0].tasks.flatMap((task) => (task.kind === "charm" ? task.charms : []));
    assert.deepStrictEqual([charms.length, new Set(charms).size], [4, 4]);
    assert.ok(charms.every((id) => run.seen.includes(`charm:${id}`)));
    const whole = walk(start(4), (step) => step);
    for (const id of whole.met) { assert.ok(whole.seen.includes(`${id in FOES ? "foe" : id in SPIRITS ? "spirit" : "encounter"}:${id}`), id); }
    assert.strictEqual(new Set(whole.seen).size, whole.seen.length);
  });

  it("meets a spirit after the first and the second boss, another one each time, with a boss charm and two blessings", () => {
    const all = Object.values(SPIRITS), blessings = all.flatMap((spirit) => spirit.blessings);
    assert.deepStrictEqual(Object.keys(CHARMS).filter((id) => CHARMS[id].rarity === "spirit").sort(), [...blessings].sort(), "each belongs to one of them");
    for (const { portrait, blessings } of all) { assert.ok(CARDS[portrait]?.type === "monster" && blessings.length > BLESSINGS); }
    const offered = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const met: string[] = [], run = start(seed, seed % 11);
      walk(run, (step) => step, ({ light, most }) => { assert.ok(light <= most); }, ({ crew: [{ tasks }], stop }) => {
        const task = tasks.at(-1);
        if (task?.kind !== "spirit") { return; }
        assert.ok(isRun(JSON.parse(JSON.stringify(run))));
        const [boss, ...gifts] = task.charms;
        assert.deepStrictEqual([CHARMS[boss].rarity, gifts.length, met.length], ["boss", BLESSINGS, stop - 1]);
        assert.ok(gifts.every((id) => SPIRITS[task.id].blessings.includes(id) && run.seen.includes(`charm:${id}`)));
        met.push(task.id);
        gifts.forEach((id) => offered.add(id));
      });
      assert.deepStrictEqual([run.over, met.length, new Set(met).size], ["won", 2, 2], `${seed}: ${met}`);
    }
    assert.strictEqual(offered.size, blessings.length);
    const run = facing({ kind: "spirit", id: "koi", charms: ["crown", "spirit-tide", "spirit-rise"] });
    assert.ok(decide(run, 0, { pick: -1 }) && decide(run, 0, { pick: 3 }), "one of them is without a price, so there's always something to take");
    assert.ok(!isRun({ ...run, crew: [{ ...run.crew[0], tasks: [{ kind: "spirit", id: "ghost", charms: [] }] }] }));
  });

  it("gives what a blessing says at once, and takes its price", () => {
    const take = (id: string, options = {}) => { const run = facing({ kind: "spirit", id: "koi", charms: ["crown", id] }, options), before = structuredClone(run); assert.strictEqual(decide(run, 0, { pick: 1 }), undefined); assert.ok(run.charms.includes(id)); return { run, before, who: run.crew[0] }; };
    /** The same fight with and without it. */
    const fights = (id: string) => [[], [id]].map((charms) => { const run = fighting("nest", { stop: 1 }); run.charms = charms; return { run, match: dealFight(run) }; });

    const glass = take("spirit-glass", { light: 22 });
    assert.deepStrictEqual([glass.run.most, glass.run.light], [START_LIGHT - 10, START_LIGHT - 10]);
    const pearls = take("spirit-pearls", { dust: 5 });
    assert.deepStrictEqual([pearls.who.dust, pearls.run.opened], [205, ["lamp-magpie"]]);
    assert.deepStrictEqual([take("spirit-pack"), take("spirit-bargain")].map(({ who }) => who.tasks), [Array(4).fill({ kind: "deck", what: "remove" }), Array(3).fill({ kind: "deck", what: "polish" })]);
    const quiet = take("spirit-quiet"), kinds = (run: Run, stop: number) => run.stops[stop].steps.flat().map(({ kind }) => kind);
    assert.deepStrictEqual(kinds(quiet.run, quiet.run.stop), kinds(quiet.before, quiet.run.stop).map((kind) => (kind === "elite" ? "treasure" : kind)));
    assert.deepStrictEqual(kinds(quiet.run, 1), kinds(quiet.before, 1), "only at one stop");
    assert.deepStrictEqual([rulesOf(quiet.run, FOES.enkai), rulesOf({ ...quiet.run, stop: 1 }, FOES.enkai)], [[...FOES.enkai.charms, FOES.enkai.second], FOES.enkai.charms]);

    const [bare, tide] = fights("spirit-tide");
    assert.strictEqual(tide.match.dark, bare.match.dark - 3);
    for (const [id, cards] of [["spirit-guest", 2], ["spirit-pearls", 1]] as const) { const [bare, blessed] = fights(id); assert.strictEqual(blessed.match.sides[1].hand.length, bare.match.sides[1].hand.length + cards, id); }
    const [, palm] = fights("spirit-palm"), [mine] = palm.match.sides;
    assert.deepStrictEqual([mine.hand.length, mine.hand.length + mine.deck.length], [3, palm.run.crew[0].deck.length], "the card is still in the deck");

    const rise = facing({ kind: "campfire" }, { charms: ["spirit-rise"] });
    assert.strictEqual(campfireLight(rise), CAMPFIRE - 4);
    assert.strictEqual(campfireLight({ ...rise, level: 10, charms: ["spirit-rise", "lamp-magpie"] }), 0, "never less than nothing");
    const after = (charms: string[], light = START_LIGHT) => { const run = fighting("nest", { stop: 1 }); Object.assign(run, { charms, light }); run.crew[0].dust = 0; endFight(run, true, 2); return run; };
    assert.deepStrictEqual([after(["spirit-sworn"]).light, after(["spirit-sworn"], 3).light], [START_LIGHT - 3, 1], "it never ends a run");
    assert.ok(after(["spirit-bargain"]).crew[0].dust < after([]).crew[0].dust);
    const [less] = after(["spirit-pack"]).crew[0].tasks;
    assert.ok(less.kind === "cards" && less.cards.length === 2);
  });

  it("fills the Night book with all a run has shown, and everything in it can be met", () => {
    const entries = BOOK.flatMap((chapter) => chapter.entries), profile = freshProfile(), wins: Record<string, number> = {};
    assert.strictEqual(new Set(entries).size, BOOK_SIZE);
    const first = walk(start(1), (step) => step);
    keepRun(profile, first);
    assert.deepStrictEqual([metOf(profile.night), profile.night.seen.every((entry) => entries.includes(entry))], [profile.night.seen.length, true], "the rules of enemies have no place in it");
    assert.strictEqual(Object.values(profile.night.felled).reduce((sum, n) => sum + n, 0), first.won.fight + first.won.elite + first.won.boss);
    for (const id of first.met) { if (id in FOES) { wins[id] = (wins[id] ?? 0) + 1; } }
    keepRun(profile, first);
    assert.deepStrictEqual(profile.night.felled, Object.fromEntries(Object.entries(wins).map(([id, n]) => [id, n * 2])));
    assert.strictEqual(metOf(profile.night), new Set(profile.night.seen).size, "each only once");
    for (let seed = 2; seed <= 400 && metOf(profile.night) < BOOK_SIZE; seed++) {
      const run = createRun({ seed, level: seed % 11, crew: [{ planet: PLANET_IDS[seed % 4], own: OWN, lantern: LANTERN_IDS[seed % 6] }] });
      // an engraving on some card, also on a Trick
      const carve = ({ crew: [who], way }: Run) => {
        if (way.length !== 3) { return; }
        who.deck.unshift("nocthra-roast");
        who.tasks.unshift({ kind: "deck", what: "polish" });
        assert.strictEqual(decide(run, 0, { pick: who.deck.findIndex((id, i) => i >= seed % 2 && canEngrave(who, id)) }), undefined);
      };
      keepRun(profile, walk(run, (step) => step * seed, () => {}, carve));
    }
    assert.deepStrictEqual(entries.filter((entry) => !profile.night.seen.includes(entry)), []);
  });

  it("refuses made-up decisions", () => {
    const cards = { kind: "cards" as const, cards: ["cindra-m1", "cindra-m2"] };
    for (const pick of [2, -2, 0.5, "0", null, undefined, NaN, [0]]) {
      const run = facing({ ...cards }), before = JSON.stringify(run);
      assert.ok(decide(run, 0, { pick }), String(pick));
      assert.strictEqual(JSON.stringify(run), before);
    }
    const run = facing({ ...cards });
    assert.ok(decide(run, 1, { pick: 0 }) && decide(run, -1, { pick: 0 }) && decide(run, 0, null));
    assert.strictEqual(decide(run, 0, { pick: 1 }), undefined);
    assert.strictEqual(run.crew[0].deck.at(-1), "cindra-m2");
    assert.ok(decide(run, 0, { pick: 1 }), "once");
  });

  it("sells what's on the shelf once, for stardust", () => {
    const shelf = (): Task => ({ kind: "trader", remove: 60, removed: false, cards: [{ id: "cindra-m2", price: 60, sold: false }], charms: [{ id: "lantern", price: 100, sold: false }] });
    const poor = facing(shelf(), { dust: 59 });
    assert.ok(decide(poor, 0, { pick: 0, what: "cards" }) && decide(poor, 0, { pick: 0, what: "charms" }) && decide(poor, 0, { pick: 0, what: "remove" }));
    assert.strictEqual(poor.crew[0].dust, 59);
    const run = facing(shelf(), { dust: 220 }), [who] = run.crew, size = who.deck.length;
    assert.strictEqual(decide(run, 0, { pick: 0, what: "charms" }), undefined);
    assert.deepStrictEqual([run.charms, run.most, run.light], [["lantern"], START_LIGHT + 10, START_LIGHT + 10]);
    assert.strictEqual(decide(run, 0, { pick: 0, what: "cards" }), undefined);
    assert.ok(decide(run, 0, { pick: 0, what: "cards" }), "sold");
    assert.strictEqual(decide(run, 0, { pick: 0, what: "remove" }), undefined);
    assert.ok(decide(run, 0, { pick: 0, what: "remove" }), "once");
    assert.deepStrictEqual([who.dust, who.deck.length], [0, size]);
    assert.strictEqual(decide(run, 0, { pick: -1 }), undefined);
    assert.strictEqual(who.tasks.length, 0);
  });

  it("rests or engraves at a campfire, and keeps a deck of at least 8 cards", () => {
    const run = facing({ kind: "campfire" }, { light: 5 });
    decide(run, 0, { pick: 0 });
    assert.strictEqual(run.light, 5 + CAMPFIRE);
    const full = facing({ kind: "campfire" });
    decide(full, 0, { pick: 0 });
    assert.strictEqual(full.light, START_LIGHT, "never more than the lantern holds");
    assert.strictEqual(campfireLight(facing({ kind: "campfire" }, { charms: ["jar"], level: 6 })), CAMPFIRE - 3 + 5);

    const smith = facing({ kind: "campfire" }), [who] = smith.crew;
    decide(smith, 0, { pick: 1 });
    assert.deepStrictEqual(who.tasks, [{ kind: "deck", what: "polish" }]);
    decide(smith, 0, { pick: 0 });
    const [task] = who.tasks as Extract<Task, { kind: "engrave" }>[];
    assert.deepStrictEqual([task.kind, task.card, task.options.length, new Set(task.options).size, task.options[0]], ["engrave", who.deck[0], 3, 3, "polished"]);
    assert.ok(isRun(JSON.parse(JSON.stringify(smith))) && !isRun({ ...smith, crew: [{ ...who, tasks: [{ ...task, options: ["shiny"] }] }] }));
    assert.ok(decide(smith, 0, { pick: 3 }), "there are only three");
    decide(smith, 0, { pick: -1 });
    assert.deepStrictEqual(who.tasks, [{ kind: "deck", what: "polish" }], "another card");
    decide(smith, 0, { pick: 0 });
    assert.deepStrictEqual(who.tasks, [task], "the same three when asked again");
    assert.deepStrictEqual(smith.seen.filter((met) => met.startsWith("engraving:")), task.options.map((id) => `engraving:${id}`));
    decide(smith, 0, { pick: 0 });
    assert.deepStrictEqual([who.polished, who.tasks], [[baseOf(who.deck[0])], []]);
    who.tasks = [{ kind: "deck", what: "polish" }];
    assert.ok(decide(smith, 0, { pick: 0 }), "not twice");
    assert.ok(!canEngrave(who, who.deck[0]));

    who.deck.splice(LEAST_CARDS);
    who.tasks = [{ kind: "deck", what: "remove" }];
    assert.ok(decide(smith, 0, { pick: 0 }));
    assert.strictEqual(decide(smith, 0, { pick: -1 }), undefined);
    assert.strictEqual(who.deck.length, LEAST_CARDS);
  });

  it("carries engravings into every fight as they were, for a run that was saved before there were any too", () => {
    const run = facing({ kind: "engrave", card: OWN.card, options: ["polished", "loyal", "keen"] }), [who] = run.crew;
    assert.strictEqual(who.marks, undefined);
    assert.ok(isRun(JSON.parse(JSON.stringify(run))));
    assert.strictEqual(decide(run, 0, { pick: 1 }), undefined);
    assert.deepStrictEqual([who.marks, who.polished], [[`${OWN.card} loyal`], []]);
    travel(run, roads(run)[0]);
    const match = dealFight(run);
    assert.deepStrictEqual([match.sides[0].marks, match.sides[1].marks], [[`${OWN.card} loyal`], []]);
    match.sides[0].marks = [];
    endFight(run, true, 0);
    assert.deepStrictEqual(who.marks, [`${OWN.card} loyal`], "used up in one fight, there again in the next");
    assert.ok(!isRun({ ...run, crew: [{ ...who, marks: [`${OWN.card} shiny`] }] }));
  });

  it("offers one card that fits the deck, from the second fight on", () => {
    let first = 0, fits = 0, others = 0;
    for (let seed = 1; seed <= 30; seed++) {
      walk(start(seed), (step) => step, (run) => {
        const copy = JSON.parse(JSON.stringify(run)) as Run, { fight, elite, boss } = run.won;
        if (copy.crew[0].tasks[0]?.kind === "dare") { decide(copy, 0, { pick: -1 }); }
        if (!copy.foe) { return; }
        endFight(copy, true, 0);
        const task = copy.crew[0].tasks.find(({ kind }) => kind === "cards") as Extract<Task, { kind: "cards" }>;
        if (!task) { return; }
        if (fight + elite + boss === 0) { first++; assert.strictEqual(task.fits, undefined); return; }
        if (!task.fits) { others++; return; }
        fits++;
        assert.ok(themesOf(task.cards[0]).includes(task.fits));
        assert.strictEqual(task.fits, leaning(copy.crew[0].deck, copy.charms));
        copy.crew[0].dust = 99;
        if (copy.crew[0].tasks[0] === task) {
          assert.strictEqual(decide(copy, 0, { pick: 0, what: "reroll" }), undefined);
          const [again] = copy.crew[0].tasks as typeof task[];
          assert.ok(again.from === task.from && again.cards.length === task.cards.length && again.cards.every((card) => !task.cards.includes(card)));
        }
      });
    }
    assert.ok(first === 30 && fits > others, `${fits} fit, ${others} don't`);
  });

  it("carries what's polished into the next fight, also for cards that only get cheaper in Power", () => {
    const run = facing({ kind: "deck", what: "polish" }), [who] = run.crew;
    who.deck.push("vitrix-charts");
    assert.strictEqual(decide(run, 0, { pick: who.deck.length - 1 }), undefined);
    assert.strictEqual(decide(run, 0, { pick: 0 }), undefined);
    who.tasks = [{ kind: "deck", what: "polish" }];
    assert.strictEqual(decide(run, 0, { pick: who.deck.indexOf(OWN.card) }), undefined);
    assert.strictEqual(decide(run, 0, { pick: 0 }), undefined);
    travel(run, roads(run)[0]);
    const match = dealFight(run);
    startTurn(match);
    assert.deepStrictEqual(match.sides[0].polished, ["vitrix-charts", OWN.card]);
    assert.deepStrictEqual(priceOf(match, 0, CARDS["vitrix-charts"]), { cost: 1, recycle: undefined });
    assert.deepStrictEqual(match.sides[1].polished, []);
    const id = match.nextId++;
    match.sides[0].hand.push({ id, card: OWN.card, look: "" });
    match.sides[0].energy = 20;
    act(match, 0, { type: "play", card: id });
    const hound = match.monsters.find(({ card, owner }) => card === OWN.card && owner === 0);
    match.sides[0].polished = [];
    const plain = powerOf(match, hound);
    match.sides[0].polished = [OWN.card];
    assert.strictEqual(powerOf(match, hound), plain + 1);
  });

  it("keeps the promises on the buttons of encounters, and never takes the last Light", () => {
    for (const { id, choices } of Object.values(ENCOUNTERS)) {
      choices.forEach(({ does, else: or }, pick) => {
        const poor = facing({ kind: "encounter", id }, { dust: 0, light: 1 });
        const refused = decide(poor, 0, { pick });
        assert.strictEqual(!!refused, [does, or ?? {}].some(({ light = 0, dust = 0 }) => light < 0 || dust < 0), `${id} ${pick}`);
        assert.ok(poor.light >= 1 && poor.crew[0].dust >= 0);

        const run = facing({ kind: "encounter", id }, { dust: 100, light: 15 });
        assert.strictEqual(decide(run, 0, { pick }), undefined);
        const [task] = run.crew[0].tasks;
        assert.ok(task.kind === "encounter" && task.after);
        const matches = [does, ...(or ? [or] : [])].some(({ light = 0, dust = 0 }) => run.light === 15 + light && run.crew[0].dust === 100 + dust);
        assert.ok(matches, `${id} ${pick}: ${run.light} Light, ${run.crew[0].dust} stardust`);
        decide(run, 0, { pick: 0 });
        settle(run);
        assert.ok(roads(run).length);
      });
    }
  });

  it("offers a required second planet after boss 1, an optional third after boss 2, and deals mana for all needed colors", () => {
    const run = fighting("enkai");
    endFight(run, true, 0);
    // finish card and boss charm tasks to reach the first planet pick
    while (run.crew[0].tasks[0]?.kind !== "planet") { decide(run, 0, { pick: 0 }); }
    assert.ok(decide(run, 0, { pick: -1 }), "first boss planet pick cannot be skipped");
    assert.strictEqual(decide(run, 0, { pick: 0 }), undefined);
    assert.strictEqual(run.crew[0].planets.length, 2);

    // after boss 2, a third planet is offered and can be skipped or taken
    const skip = structuredClone(run);
    skip.foe = "tsurumi";
    endFight(skip, true, 0);
    while (skip.crew[0].tasks[0]?.kind !== "planet") { decide(skip, 0, { pick: 0 }); }
    assert.strictEqual(decide(skip, 0, { pick: -1 }), undefined, "third planet pick can be skipped");
    assert.strictEqual(skip.crew[0].planets.length, 2);

    run.foe = "tsurumi";
    endFight(run, true, 0);
    while (run.crew[0].tasks[0]?.kind !== "planet") { decide(run, 0, { pick: 0 }); }
    assert.strictEqual(decide(run, 0, { pick: 0 }), undefined);
    assert.strictEqual(run.crew[0].planets.length, 3);

    // a 3-color deck with Power costs in all 3 colors gets mana for all 3 and keeps all 3 in side.planets
    run.foe = "deathskull";
    run.crew[0].planets = ["cindra", "vitrix", "nocthra"];
    run.crew[0].deck = ["cindra-ronin", "vitrix-kraken", "nocthra-magpie", "mosshara-m1", "cindra-m1", "vitrix-m1", "nocthra-m1", "cafe-m2"];
    const match = dealFight(run);
    assert.deepStrictEqual([...match.sides[0].planets].sort(), ["cindra", "nocthra", "vitrix"]);
    const dealt = new Set(match.sides[0].energies.map((id) => CARDS[id].planet));
    assert.deepStrictEqual([...dealt].sort(), ["cindra", "nocthra", "vitrix"]);
  });

  it("sets up a fight by stop and level", () => {
    const deal = (foe: string, options = {}) => { const run = fighting(foe, options); return { run, match: dealFight(run) }; };
    const { run, match } = deal("nest", { way: [0] });
    assert.strictEqual(goalOf(run), 3, "the first fight is a short one");
    assert.deepStrictEqual(match.sides.map(({ goal }) => goal), [3, START_LIGHT]);
    assert.deepStrictEqual(match.sides.map(({ pile }) => 12 - pile.length), [2, 3], "who goes second has 1 more, as in every match");
    assert.strictEqual(match.dark, 10);
    startTurn(match);
    assert.strictEqual(match.turn, 0);

    assert.deepStrictEqual([0, 1, 2].map((stop) => goalOf(fighting("nest", { stop }))), [4, 6, 9]);
    assert.strictEqual(goalOf(fighting("siege", { level: 1 })), goalOf(fighting("siege")) + 1);
    assert.strictEqual(goalOf(fighting("enkai", { level: 5 })), goalOf(fighting("enkai", { level: 4 })) + 1);
    assert.strictEqual(start(1, 3).light, START_LIGHT - 4);
    assert.strictEqual(deal("nest", { level: 7 }).match.sides[1].pile.length, deal("nest").match.sides[1].pile.length - 1);
    assert.deepStrictEqual(rulesOf(fighting("siege", { level: 7 })), ["foe-plates"]);
    assert.deepStrictEqual(rulesOf(fighting("siege", { level: 8 })), ["foe-plates", "foe-spores"]);
    assert.deepStrictEqual(rulesOf(fighting("enkai", { level: 9 })), ["foe-furnace"]);
    assert.deepStrictEqual(rulesOf(fighting("enkai", { level: 10 })), ["foe-furnace", "foe-ambush"]);
    assert.deepStrictEqual(rulesOf(fighting("wraiths", { stop: 2 })), ["foe-far"]);
    assert.strictEqual(deal("nest", { level: 9 }).match.dark, 8);
    const cards = (options: object) => { const { sides: [, foe] } = deal("nest", options).match; return foe.deck.length + foe.hand.length; };
    assert.ok(cards({ level: 2 }) > cards({ level: 1 }), "their better cards");
  });

  it("brings a boss's own card in its fourth turn, or before", () => {
    for (const { id, ace } of Object.values(FOES)) {
      if (!ace) { continue; }
      const match = dealFight(fighting(id));
      match.sides[0].goal = match.sides[1].goal = 99;
      let seen = false;
      for (let turn = 0; turn < 8 && !seen && match.winner === -1; turn++) {
        startTurn(match);
        seen = match.sides[1].hand.some(({ card }) => card === ace);
        if (match.winner === -1) { playTurn(match); }
      }
      assert.ok(seen, `${id} never shows ${ace}`);
    }
  });

  it("ends when the Light is gone, and pays nothing for it", () => {
    const run = fighting("nest");
    assert.strictEqual(endFight(run, false, 30), null);
    assert.deepStrictEqual([run.over, run.light, roads(run)], ["lost", 0, []]);
    assert.strictEqual(endFight(run, true, 0), null, "once is all");
    const close = fighting("nest");
    assert.strictEqual(endFight(close, true, START_LIGHT), null, "nobody walks on without Light");
  });

  it("pays for each fight, for the first boss of a day, and with a booster for every boss and each new level", () => {
    const profile = freshProfile(), { coins, packs } = profile;
    const pay = (foe: string, stop: number, day: string, level = 0, daily = "") => {
      const run = Object.assign(fighting(foe, { stop, level }), { day: daily });
      return payNight(profile, run, endFight(run, true, 1), day);
    };
    assert.deepStrictEqual(pay("nest", 0, "2026-12-27"), { coins: 15, firstBoss: 0, boosters: 0 });
    assert.deepStrictEqual(pay("siege", 0, "2026-12-27"), { coins: 25, firstBoss: 0, boosters: 0 });
    assert.deepStrictEqual(pay("enkai", 0, "2026-12-27"), { coins: 40, firstBoss: NIGHT_COINS.firstBoss, boosters: 1 });
    assert.deepStrictEqual(pay("enkai", 1, "2026-12-27"), { coins: 60, firstBoss: 0, boosters: 1 });
    assert.deepStrictEqual(pay("deathskull", 2, "2026-12-28", 0, "2026-12-28"), { coins: 90, firstBoss: NIGHT_COINS.firstBoss, boosters: 1 }, "a daily run gives the boss booster and opens no level");
    assert.deepStrictEqual(pay("deathskull", 2, "2026-12-28"), { coins: 90, firstBoss: 0, boosters: 2 });
    assert.deepStrictEqual(pay("deathskull", 2, "2026-12-28"), { coins: 90, firstBoss: 0, boosters: 1 });
    assert.deepStrictEqual(profile.night, { level: 1, beaten: [0], wins: 3, bonus: "2026-12-28", lanterns: ["lamp-moth", "lamp-hollow"], dawns: { "lamp-cafe": 0 }, seen: [], felled: {} });
    assert.strictEqual(pay("deathskull", 2, "2026-12-28", LEVELS).boosters, 2);
    assert.strictEqual(profile.night.level, LEVELS, "there's no level after the last");
    assert.deepStrictEqual([profile.coins - coins, profile.packs - packs], [15 + 25 + 100 + 60 + 150 + 90 + 90 + 90, 8]);
  });

  it("scores who gets further higher, and takes some for beginning a fight again", () => {
    const at = (change: Partial<Run>) => scoreOf(Object.assign(start(1), change));
    assert.strictEqual(at({ won: { fight: 0, elite: 0, boss: 0 } }), 0);
    assert.ok(at({ won: { fight: 3, elite: 0, boss: 1 } }) > at({ won: { fight: 4, elite: 0, boss: 0 } }));
    const won = { won: { fight: 6, elite: 2, boss: 3 }, over: "won" as const };
    assert.strictEqual(at({ ...won, light: 10 }) - at({ ...won, light: 8 }), 10);
    assert.strictEqual(at({ ...won, light: 10 }) - at({ ...won, light: 10, restarts: 2 }), 30);
    assert.strictEqual(at({ restarts: 5 }), 0);
  });

  it("never shows the seed or who waits on the way", () => {
    const run = start(7);
    run.seed = 987654321;
    settle(run);
    travel(run, roads(run)[0]);
    endFight(run, true, 2);
    for (const seat of [0, -1]) {
      const view = viewOf(run, seat), text = JSON.stringify(view);
      assert.ok(!text.includes("987654321") && !("met" in view) && !("seed" in view));
      assert.deepStrictEqual([view.seat, view.who, view.task.kind], [seat, 0, "cards"], "spectators see what there's to pick from");
      assert.ok(decide(run, -1, { pick: 0 }), "but can't");
      assert.strictEqual(view.crew[0].busy, 1);
      assert.ok(!("tasks" in view.crew[0]));
    }
  });
});

describe("the airlock", () => {
  it("can be reached from everywhere in the café, and nothing else is there", () => {
    assert.deepEqual(clearSpot(GATE), GATE);
    for (const from of [CASHIER, CAFE_LIFT, LESSON, { x: 0, z: 4 }, { x: 5, z: 3.7 }]) {
      const guest: Walker = { ...clearSpot(from), dx: 0, dz: 0, goal: GATE };
      for (let i = 0; i < 400 && guest.goal; i++) { step(guest, 0.05); }
      assert.ok(atGate(guest), `not from ${JSON.stringify(from)}`);
    }
    for (const at of [atCafeLift, atLesson, atTactics, atCoffee, atGrader]) { assert.ok(!at(GATE)); }
  });
});

describe("The Long Night for two", () => {
  const pair = (seed = 5) => createRun({ seed, crew: [{ planet: "cindra", own: OWN }, { planet: "vitrix", own: { card: "vitrix-m2", look: "7g/5" } }] });
  /** Both stand in their first fight. */
  function fighting(change: (run: Run) => void = () => {}) {
    const run = pair();
    settle(run);
    change(run);
    travel(run, roads(run)[0]);
    return { run, match: dealFight(run) };
  }
  const cardsOf = (match: Match, who: number) => { const side = match.lead === who ? match.sides[0] : match.partner; return [...side.hand.map(({ card }) => card), ...side.deck].sort(); };

  it("takes turns: one, the enemy, the other, the enemy, and both draw and flip energy each time", () => {
    const { run, match } = fighting((run) => { run.charms = []; }), decks = run.crew.map(({ deck }) => [...deck].sort());
    assert.strictEqual(goalOf(run), 4, "it takes a point more");
    assert.deepStrictEqual([0, 1, 2].map((stop) => goalOf({ ...run, foe: "nest", stop, way: [0, 0] })), [7, 10, 13], "and later more than that");
    const seen: number[][] = [];
    for (let turn = 0; turn < 8; turn++) {
      startTurn(match);
      seen.push([match.turn, match.lead, match.sides[0].hand.length, match.partner.hand.length, match.sides[0].energy, match.partner.energy]);
      for (const who of [0, 1]) { assert.deepStrictEqual(cardsOf(match, who), decks[who], "everyone keeps their own cards"); }
      finishTurn(match);
    }
    assert.deepStrictEqual(seen.filter(([turn]) => turn === 0).map(([, ...rest]) => rest), [[0, 5, 5, 4, 4], [1, 6, 6, 6, 6], [0, 7, 7, 8, 8], [1, 8, 8, 10, 10]]);
    const ids = [match.sides[0], match.partner, match.sides[1]].flatMap(({ hand }) => hand.map(({ id }) => id));
    assert.strictEqual(new Set(ids).size, ids.length);
  });

  it("shares points, charms and polish, and gives both what's drawn or flipped as a fight begins", () => {
    const { match } = fighting((run) => { run.charms = ["cup", "battery", "key", "seed"]; });
    startTurn(match);
    assert.deepStrictEqual([match.sides[0].hand.length, match.partner.hand.length, match.sides[0].energy, match.partner.energy], [7, 7, 5, 5]);
    assert.deepStrictEqual([match.sides[0].score, match.monsters.length], [1, 1], "the point and the monster come once");
    match.sides[0].score = 2;
    match.sides[0].lost = "cafe-m3";
    finishTurn(match);
    startTurn(match);
    finishTurn(match);
    startTurn(match);
    assert.deepStrictEqual([match.lead, match.sides[0].score, match.sides[0].lost, match.sides[0].charms.length], [1, 2, "cafe-m3", 4]);

    const run = pair();
    settle(run);
    run.crew[1].tasks = [{ kind: "deck", what: "polish" }];
    const [polished] = run.crew[1].deck;
    assert.strictEqual(decide(run, 1, { pick: 0 }), undefined);
    run.crew[0].tasks = [{ kind: "engrave", card: polished, options: ["keen"] }];
    assert.strictEqual(decide(run, 1, { pick: 0 }), undefined);
    assert.deepStrictEqual(run.crew.map(({ polished }) => polished), [[polished], [polished]]);
    assert.deepStrictEqual(run.crew[0].tasks, [{ kind: "deck", what: "polish" }], "they pick another card now");
    run.crew[0].tasks = [{ kind: "engrave", card: "cafe-m5", options: ["keen"] }];
    decide(run, 0, { pick: 0 });
    assert.deepStrictEqual(run.crew.map(({ marks }) => marks), [["cafe-m5 keen"], ["cafe-m5 keen"]]);
    const shared = dealFight(Object.assign(run, { foe: "nest", way: [0, 0] }));
    startTurn(shared); finishTurn(shared); startTurn(shared); finishTurn(shared); startTurn(shared);
    assert.deepStrictEqual([shared.lead, shared.sides[0].marks], [1, ["cafe-m5 keen"]]);
  });

  it("goes on when either of them leaves, also in the middle of a fight", () => {
    for (const leaver of [0, 1]) {
      for (const turns of [1, 2, 3]) {
        const { run, match } = fighting(), own = [...run.crew[1 - leaver].deck].sort();
        for (let i = 0; i < turns; i++) { startTurn(match); if (i < turns - 1) { finishTurn(match); } }
        match.sides[0].score = 2;
        leavePartner(match, leaver);
        leaveRun(run, leaver);
        assert.deepStrictEqual([match.partner, match.lead, match.sides[0].score, run.crew.length], [null, 0, 2, 1]);
        assert.deepStrictEqual(cardsOf(match, 0), own);
        assert.strictEqual(goalOf(run), 3);
        for (let i = 0; i < 60 && match.winner === -1; i++) { playTurn(match); if (match.winner === -1) { startTurn(match); } }
        assert.notStrictEqual(match.winner, -1);
      }
    }
    const run = pair();
    leaveRun(run, 0);
    assert.strictEqual(run.crew[0].tasks[0].kind, "charm", "what was to decide for both comes to who's left");
  });

  it("can be won, gives each of them cards and stardust, and one of them each charm", () => {
    let charms = [0, 0];
    const run = walk(pair(9), (step, ways) => step % ways.length, ({ crew }) => { crew.forEach(({ tasks }, i) => { charms[i] += tasks.filter(({ kind }) => kind === "charm").length; }); });
    assert.deepStrictEqual([run.over, run.pair, run.crew.length], ["won", true, 2]);
    for (const { planets, dust, deck } of run.crew) { assert.ok(planets.length === 3 && dust > 200 && deck.length > 20); }
    const view = viewOf(run, 1, ["Mochi", "Churro"], [2, -1]);
    assert.deepStrictEqual([view.who, view.seat, view.names, view.votes], [1, 1, ["Mochi", "Churro"], [2, -1]]);
  });

  it("shows everyone what each of them has to decide, and says so in words", () => {
    const run = pair(), names = ["Mochi", "Churro"], says = (seat: number, votes: number[] = [], away: boolean[] = []) => { const view = viewOf(run, seat, names, votes, away); return [0, 1].map((who) => `${callOf(view, who)} ${doing(view, who).text}`); };
    for (const seat of [0, 1, -1]) {
      const view = viewOf(run, seat, names);
      assert.deepStrictEqual(view.crew.map(({ doing }) => doing), [run.crew[0].tasks[0], null]);
      assert.ok(!view.crew.some((who) => "tasks" in who));
    }
    assert.strictEqual(viewOf(run, 1).task, null, "it's not theirs to decide");
    assert.deepStrictEqual([says(0), says(1), says(-1)], [["You pick a charm for both", "Churro waits"], ["Mochi picks a charm for both", "You wait"], ["Mochi picks a charm for both", "Churro waits"]]);
    assert.deepStrictEqual(says(0, [], [false, true]), ["You pick a charm for both", "Churro is reconnecting…"]);

    const tasks: Task[] = [
      { kind: "cards", cards: [] }, { kind: "dare", foe: "nest", dares: [] }, { kind: "charm", charms: [] }, { kind: "spirit", id: "koi", charms: [] }, { kind: "planet", planets: [] }, { kind: "deck", what: "remove" }, { kind: "deck", what: "polish" },
      { kind: "deck", what: "copy" }, { kind: "engrave", card: "cafe-m5", options: [] }, { kind: "campfire" }, { kind: "trader", cards: [], charms: [], remove: 50, removed: false }, { kind: "encounter", id: "wreck" }, { kind: "encounter", id: "wreck", after: "Well." },
    ];
    for (const task of tasks) {
      run.crew[1].tasks = [task];
      const [own, theirs] = [viewOf(run, 1, names), viewOf(run, 0, names)].map((view) => doing(view, 1));
      assert.ok(own.text && theirs.text && own.text !== theirs.text && own.state === "busy" && theirs.state === "busy", task.kind);
      assert.strictEqual(/ for both$/.test(theirs.text), forBoth(task) && !("after" in task), task.kind);
    }

    run.crew.forEach((who) => { who.tasks = []; });
    const [{ lane, kind }] = run.stops[0].steps[0];
    assert.strictEqual(kind, "fight");
    assert.deepStrictEqual(says(0, [-1, lane]), ["You pick a way", "Churro wants the fight"]);
  });
});
