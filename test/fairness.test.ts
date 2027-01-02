import assert from "assert";
import { CARDS, type Card, type CardAction } from "../src/shared/cards.js";

/** Nobody wants a card that another one beats at everything. This only finds those with the same words: see "No card is simply worse" in GAME.md for the rest. */
describe("cards compared with each other", () => {
  const cards = Object.values(CARDS).filter((card) => card.type !== "energy" && !card.altOf);
  const paid = (power: Card["recycle"]) => Object.values(power ?? {}).reduce((sum, count) => sum + count, 0);
  const words = (text: string) => text.replace(/\d+/g, "X"), numbers = (text: string) => (text.match(/\d+/g) ?? []).map(Number);
  /** Whether a text does all that another does: the same words, and no number smaller. With a limit in it, only the very same text counts. */
  const covers = (text: string, other: string) => !other || text === other
    || (words(text) === words(other) && !/ or less| or more|at least/.test(other) && numbers(text).every((n, i) => n >= numbers(other)[i]));
  const asCheap = (a: { cost: number; recycle?: Card["recycle"] }, b: typeof a) => a.cost <= b.cost && paid(a.recycle) <= paid(b.recycle);
  const actsAsWell = (a: CardAction | undefined, b: CardAction | undefined) => !b || (!!a && asCheap(a, b) && (!a.exhaust || !!b.exhaust) && (!a.sacrifice || a.sacrifice === b.sacrifice)
    && (!!a.showdown || !b.showdown) && a.aim === b.aim && (a.times ?? 1) >= (b.times ?? 1) && covers(a.effect, b.effect));
  /** Whether `a` fits every deck that `b` fits, costs no more and does at least the same. */
  const replaces = (a: Card, b: Card) => a !== b && a.type === b.type && (!a.planet || a.planet === b.planet) && asCheap(a, b) && a.power >= b.power
    && Object.entries(b.abilities ?? {}).every(([ability, value]) => (a.abilities?.[ability as keyof Card["abilities"]] ?? 0) >= value)
    && (b.type !== "gear" || (!!a.equip === !!b.equip && (!b.equip || asCheap(a.equip, b.equip))))
    && (b.type !== "trick" || ((!!a.showdown || !b.showdown) && a.aim === b.aim))
    // what a Gear gives while worn is its Power and abilities in words
    && (b.trigger === "worn" && /^Gives /.test(b.effect) || !b.effect || (a.trigger === b.trigger && covers(a.effect, b.effect)))
    && actsAsWell(a.action, b.action);

  it("has none that another one replaces: no more expensive, no weaker, and with the same effect or a better one", () => {
    assert.deepStrictEqual(cards.flatMap((worse) => cards.filter((better) => replaces(better, worse)).map((better) => `${worse.name}: ${better.name}`)), []);
  });

  it("notices one", () => {
    const fox = CARDS["cindra-m2"], akita = { ...CARDS["cindra-akita"], recycle: undefined as Card["recycle"] };
    assert.ok(replaces(akita, fox) && !replaces(fox, akita));
    assert.ok(!replaces(CARDS["cindra-akita"], fox), "it costs Power");
    const flare = CARDS["cindra-t2"], meteor = CARDS["cindra-meteor"];
    assert.ok(replaces({ ...meteor, cost: flare.cost }, flare) && !replaces(meteor, flare));
  });
});
