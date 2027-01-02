import { CARDS, totalCost } from "../../src/shared/cards.js";
import { COPIES, DECK_MAX, DECK_MIN } from "../../src/shared/collection.js";
import { poolOf, type Combo } from "./combos.js";

/**
 * What the search believes about the cards of one combination: a linear model of the win rate, learned from matches of
 * many different decks at once (Bayesian ridge regression). Each card adds its worth per copy, and three bends say how
 * bad it is to be far from a good number of monsters, cheap cards and energy in all.
 */
export interface Model { cards: string[]; /** Precision matrix, row by row. */ a: number[]; b: number[]; }

const BENDS = 3;
/** A match is won or lost, so one result is off by 0.5. */
const NOISE = 0.25;
/** Before any match, a copy of a card is worth about ±2 points. */
const PRIOR = 0.02 ** 2;
/** Old blocks count less, because the opponents get better. */
const DECAY = 0.95;
/** Only the cards that look best are tried in a deck. */
const SHORTLIST = 70;

export function freshModel(combo: Combo): Model {
  const cards = poolOf(combo), size = cards.length + BENDS;
  const a = Array<number>(size * size).fill(0);
  for (let i = 0; i < size; i++) { a[i * size + i] = NOISE / PRIOR; }
  return { cards, a, b: Array<number>(size).fill(0) };
}

interface Shape { monsters: number; cheap: number; cost: number; }
const shapeOf = (id: string): Shape => ({ monsters: CARDS[id].type === "monster" ? 1 : 0, cheap: totalCost(CARDS[id]) <= 3 ? 1 : 0, cost: totalCost(CARDS[id]) });
const bendsOf = ({ monsters, cheap, cost }: Shape) => [((monsters - 18) / 3) ** 2, ((cheap - 7) / 3) ** 2, ((cost - 110) / 15) ** 2];
const shapeOfDeck = (deck: string[]) => deck.map(shapeOf).reduce((sum, each) => ({ monsters: sum.monsters + each.monsters, cheap: sum.cheap + each.cheap, cost: sum.cost + each.cost }), { monsters: 0, cheap: 0, cost: 0 });

/** Results against the same opponents. Only what's better or worse than their average counts, so it doesn't matter how strong the opponents were. */
export interface Lesson { deck: string[]; result: number; }

export function learn(model: Model, groups: Lesson[][]) {
  const { cards, a, b } = model, size = cards.length + BENDS, place = new Map(cards.map((id, i) => [id, i]));
  for (let i = 0; i < a.length; i++) { a[i] *= DECAY; }
  for (let i = 0; i < size; i++) { b[i] *= DECAY; a[i * size + i] += (1 - DECAY) * (NOISE / PRIOR); }
  for (const group of groups) {
    const rows = group.map(({ deck }) => {
      const row = new Float64Array(size);
      for (const id of deck) { row[place.get(id)]++; }
      bendsOf(shapeOfDeck(deck)).forEach((bend, i) => { row[cards.length + i] = bend; });
      return row;
    });
    const mean = new Float64Array(size), average = group.reduce((sum, { result }) => sum + result, 0) / group.length;
    for (const row of rows) { for (let i = 0; i < size; i++) { mean[i] += row[i] / rows.length; } }
    rows.forEach((row, n) => {
      const off = group[n].result - average;
      for (let i = 0; i < size; i++) { row[i] -= mean[i]; }
      for (let i = 0; i < size; i++) {
        const x = row[i];
        if (x === 0) { continue; }
        b[i] += x * off;
        for (let j = 0; j < size; j++) { a[i * size + j] += x * row[j]; }
      }
    });
  }
}

/** The model solved: the most likely worth of everything, and what it takes to draw others that are possible too. */
export interface Belief { model: Model; mean: Float64Array; lower: Float64Array; }

export function solve(model: Model): Belief {
  const { a, b } = model, size = b.length, lower = new Float64Array(size * size);
  for (let i = 0; i < size; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = a[i * size + j];
      for (let k = 0; k < j; k++) { sum -= lower[i * size + k] * lower[j * size + k]; }
      lower[i * size + j] = i === j ? Math.sqrt(sum) : sum / lower[j * size + j];
    }
  }
  const half = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    let sum = b[i];
    for (let k = 0; k < i; k++) { sum -= lower[i * size + k] * half[k]; }
    half[i] = sum / lower[i * size + i];
  }
  return { model, mean: backwards(lower, half), lower };
}

/** Solves Lᵀx = y. */
function backwards(lower: Float64Array, y: Float64Array): Float64Array {
  const size = y.length, x = new Float64Array(size);
  for (let i = size - 1; i >= 0; i--) {
    let sum = y[i];
    for (let k = i + 1; k < size; k++) { sum -= lower[k * size + i] * x[k]; }
    x[i] = sum / lower[i * size + i];
  }
  return x;
}

/** Another set of worths that fits what was seen (Thompson sampling). `spread` is how far from the most likely one it may be, normally 1. */
export function imagine({ mean, lower }: Belief, random: () => number, spread = 1): Float64Array {
  const noise = Float64Array.from(mean, () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()) * Math.sqrt(NOISE) * spread);
  return backwards(lower, noise).map((each, i) => each + mean[i]);
}

/** What a deck is worth, compared to others of its combination. */
export function worthOf({ cards }: Model, worth: Float64Array, deck: string[]): number {
  const bends = bendsOf(shapeOfDeck(deck));
  return deck.reduce((sum, id) => sum + worth[cards.indexOf(id)], 0) + bends.reduce((sum, bend, i) => sum + bend * worth[cards.length + i], 0);
}

/** The best legal deck for these worths: the best cards first, then better ones in, out or swapped for as long as that helps. */
export function bestDeck({ cards }: Model, worth: Float64Array, combo: Combo): string[] {
  const order = cards.map((_, i) => i).sort((x, y) => worth[y] - worth[x] || x - y);
  const planet = (i: number) => combo.planets.indexOf(CARDS[cards[i]].planet);
  // the best ones of each color have to be among them
  const list = order.filter((i, n) => n < SHORTLIST || order.filter((other) => planet(other) === planet(i)).indexOf(i) < 5);
  const shapes = new Map(list.map((i) => [i, shapeOf(cards[i])]));
  const has = new Map(list.map((i) => [i, 0])), colors = combo.planets.map(() => 0);
  const shape: Shape = { monsters: 0, cheap: 0, cost: 0 };
  let size = 0;
  const change = (i: number, by: 1 | -1) => {
    const each = shapes.get(i);
    has.set(i, has.get(i) + by);
    if (planet(i) >= 0) { colors[planet(i)] += by; }
    shape.monsters += by * each.monsters; shape.cheap += by * each.cheap; shape.cost += by * each.cost;
    size += by;
  };
  const bent = (out: number, into: number) => {
    const less = shapes.get(out), more = shapes.get(into);
    const bends = bendsOf({
      monsters: shape.monsters - (less?.monsters ?? 0) + (more?.monsters ?? 0), cheap: shape.cheap - (less?.cheap ?? 0) + (more?.cheap ?? 0), cost: shape.cost - (less?.cost ?? 0) + (more?.cost ?? 0),
    });
    return bends[0] * worth[cards.length] + bends[1] * worth[cards.length + 1] + bends[2] * worth[cards.length + 2];
  };
  combo.planets.forEach((_, color) => change(list.find((i) => planet(i) === color), 1));
  for (const i of list) { while (has.get(i) < COPIES && size < DECK_MIN) { change(i, 1); } }
  const NONE = -1;
  for (let round = 0; round < 200; round++) {
    const now = bent(NONE, NONE);
    let best = 1e-9, swap: [number, number] = null;
    const outs = [...(size < DECK_MAX ? [NONE] : []), ...list.filter((i) => has.get(i) > 0)];
    const ins = [...(size > DECK_MIN ? [NONE] : []), ...list.filter((i) => has.get(i) < COPIES)];
    for (const out of outs) {
      for (const into of ins) {
        if (out === into) { continue; }
        if (out !== NONE && planet(out) >= 0 && colors[planet(out)] === 1 && (into === NONE || planet(into) !== planet(out))) { continue; }
        const gain = (into === NONE ? 0 : worth[into]) - (out === NONE ? 0 : worth[out]) + bent(out, into) - now;
        if (gain > best) { best = gain; swap = [out, into]; }
      }
    }
    if (!swap) { break; }
    if (swap[0] !== NONE) { change(swap[0], -1); }
    if (swap[1] !== NONE) { change(swap[1], 1); }
  }
  return list.flatMap((i) => Array<string>(has.get(i)).fill(cards[i])).sort();
}
