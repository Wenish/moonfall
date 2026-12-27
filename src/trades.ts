import { loadProfile, swapGoods, type Trader } from "./profiles.js";
import { TRADE_ASK_SECONDS, TRADE_NO_SECONDS, TRADE_PAUSE_MS, givable, givableFurniture, readOffer, type Offer, type TradeCard, type TradeEnd, type TradeView } from "./shared/trading.js";
import { WEAR_LOOKS } from "./shared/grading.js";
import { whatFailed } from "./storage.js";

/** What trades need from the café floor they're on. Guests are named by their session. */
export interface Floor {
  /** Whose profile a guest has, or undefined when they left. */
  player: (guest: string) => string | undefined;
  name: (guest: string) => string;
  /** Whether a guest walks around, so they can be asked. */
  free: (guest: string) => boolean;
  send: (guest: string, type: string, data: unknown) => void;
  /** Shows everyone on the floor who trades. */
  show: (guest: string, trading: boolean) => void;
  /** Tells a guest what they have now. */
  refresh: (guest: string) => Promise<void>;
}

interface Side { guest: string; player: string; offer: Offer; ready: boolean; }
interface Trade { sides: [Side, Side]; rev: number; changedAt: number; }

/**
 * The trades of one floor. Nothing here owns anything: it only holds what each side says it offers. That stays in
 * its owner's profile until `swapGoods` moves it all at once, so a trade that ends in any other way changes nothing.
 * Reading profiles takes a moment, so everything here happens one after the other, in the order it was asked for.
 */
export class Trades {
  /** Who each guest asked last, and until when they can answer. */
  private asks = new Map<string, { to: string; until: number }>();
  /** Until when someone who said no can't be asked again, by who asked and who that was. */
  private refused = new Map<string, number>();
  private trades = new Map<string, Trade>();
  private queue: Promise<void> = Promise.resolve();

  constructor(private floor: Floor) {}

  private inTurn(job: () => void | Promise<void>): Promise<void> {
    this.queue = this.queue.then(job).catch((e) => console.error("trade:", whatFailed(e)));
    return this.queue;
  }

  /** Asks another guest to trade. When they asked first, this is a yes. */
  ask(from: string, to: unknown, now: number) { return this.inTurn(() => this.asked(from, to, now)); }

  private async asked(from: string, to: unknown, now: number) {
    const { floor } = this;
    if (typeof to !== "string" || from === to || !floor.free(from) || this.trades.has(from)) { return; }
    const no = (reason: string) => floor.send(from, "tradeRefused", { guest: to, reason });
    if (!floor.player(to)) { return no("They just left"); }
    if (!floor.free(to) || this.trades.has(to)) { return no(`${floor.name(to)} is busy right now`); }
    if (floor.player(from) === floor.player(to)) { return no("That's you, in another window"); }
    for (const guest of [from, to]) {
      const why = await this.whyNot(floor.player(guest));
      if (why) { return no(guest === from ? `${why} first` : `${floor.name(to)} can't trade yet`); }
    }
    // either can have left or sat down while that was looked up
    if (!floor.free(from)) { return; }
    if (!floor.free(to)) { return no(`${floor.name(to)} is busy right now`); }
    const theirs = this.asks.get(to);
    if (theirs?.to === from && theirs.until > now) { return this.start(from, to, now); }
    if ((this.refused.get(`${from} ${to}`) ?? 0) > now) { return no(`${floor.name(to)} doesn't want to trade now`); }
    const mine = this.asks.get(from);
    if (mine && mine.until > now) {
      if (mine.to === to) { return; }
      floor.send(mine.to, "tradeAskOver", { guest: from });
    }
    this.asks.set(from, { to, until: now + TRADE_ASK_SECONDS * 1000 });
    floor.send(to, "tradeAsk", { guest: from, name: floor.name(from) });
  }

  /** The answer to someone who asked. */
  answer(guest: string, to: unknown, yes: boolean, now: number) { return this.inTurn(() => this.answered(guest, to, yes, now)); }

  private async answered(guest: string, to: unknown, yes: boolean, now: number) {
    if (typeof to !== "string") { return; }
    const ask = this.asks.get(to);
    if (ask?.to !== guest || ask.until <= now) {
      if (yes) { this.floor.send(guest, "tradeRefused", { guest: to, reason: "That was too long ago. Ask them yourself" }); }
      return;
    }
    if (yes) { return this.asked(guest, to, now); }
    this.asks.delete(to);
    this.refused.set(`${to} ${guest}`, now + TRADE_NO_SECONDS * 1000);
    this.floor.send(to, "tradeRefused", { guest, reason: `${this.floor.name(guest)} doesn't want to trade now` });
  }

  /** Puts these cards and pieces of furniture in, in place of what was there before. Then both have to agree again. */
  offer(guest: string, data: unknown, now: number) { return this.inTurn(() => this.offered(guest, data, now)); }

  private async offered(guest: string, data: unknown, now: number) {
    const trade = this.trades.get(guest), offer = readOffer(data);
    if (!trade || !offer) { return; }
    const [mine] = this.sidesFor(trade, guest);
    mine.offer = await this.real(mine, offer);
    this.changed(trade, now);
    const note = mine.offer.cards.length < offer.cards.length ? "Cards in your deck stay with you" : mine.offer.furniture.length < offer.furniture.length ? "That isn't in your inventory anymore" : "";
    await this.tell(trade, note ? { [guest]: note } : {});
  }

  /** Agrees to what's there at `rev`, or takes that back. With both agreed the cards change hands. */
  ready(guest: string, data: any, now: number) { return this.inTurn(() => this.agreed(guest, data, now)); }

  private async agreed(guest: string, data: any, now: number) {
    const trade = this.trades.get(guest);
    if (!trade) { return; }
    const [mine, theirs] = this.sidesFor(trade, guest);
    const yes = data?.ready === true;
    // agreeing to something that changed in the meantime doesn't count
    const counts = !yes || (data.rev === trade.rev && now - trade.changedAt >= TRADE_PAUSE_MS && mine.offer.cards.length + mine.offer.furniture.length + theirs.offer.cards.length + theirs.offer.furniture.length > 0);
    if (counts) { mine.ready = yes; }
    if (mine.ready && theirs.ready) { await this.swap(trade, now); } else { await this.tell(trade); }
  }

  /** Ends a guest's trade, and forgets who they asked and who asked them. */
  leave(guest: string, reason = "The trade was called off") {
    const name = this.floor.name(guest); // they can be gone when it's their turn
    return this.inTurn(() => this.left(guest, name, reason));
  }

  private left(guest: string, name: string, reason: string) {
    for (const [from, { to }] of this.asks) {
      if (from !== guest && to !== guest) { continue; }
      this.asks.delete(from);
      if (from === guest) { this.floor.send(to, "tradeAskOver", { guest }); } else { this.floor.send(from, "tradeRefused", { guest, reason: `${name} is busy right now` }); }
    }
    const trade = this.trades.get(guest);
    if (trade) { this.end(trade, () => ({ reason })); }
  }

  /** Someone is gone for good. */
  forget(guest: string, reason: string) {
    this.leave(guest, reason);
    return this.inTurn(() => { for (const pair of this.refused.keys()) { if (pair.split(" ").includes(guest)) { this.refused.delete(pair); } } });
  }

  private async whyNot(player: string): Promise<string | null> {
    const { starter, unopened } = await loadProfile(player);
    return !starter ? "Take your free starter deck" : unopened ? "Open your booster" : null;
  }

  private async start(a: string, b: string, now: number) {
    const side = (guest: string): Side => ({ guest, player: this.floor.player(guest), offer: { cards: [], furniture: [] }, ready: false });
    // whoever else waits for one of them hears that they're busy
    this.asks.delete(a);
    this.asks.delete(b);
    for (const guest of [a, b]) { this.left(guest, this.floor.name(guest), "The trade was called off"); }
    const trade: Trade = { sides: [side(a), side(b)], rev: 1, changedAt: now };
    for (const guest of [a, b]) { this.trades.set(guest, trade); this.floor.show(guest, true); }
    await this.tell(trade);
  }

  private sidesFor({ sides }: Trade, guest: string): [Side, Side] {
    return sides[0].guest === guest ? sides : [sides[1], sides[0]];
  }

  /** What of an offer they really have to give. */
  private async real({ player }: Side, { cards, furniture }: Offer): Promise<Offer> {
    const profile = await loadProfile(player);
    return { cards: givable(profile, cards).map(({ card, copy }) => ({ card, id: copy.id })), furniture: givableFurniture(profile, furniture) };
  }

  private changed(trade: Trade, now: number) {
    trade.rev++;
    trade.changedAt = now;
    for (const side of trade.sides) { side.ready = false; }
  }

  private async swap(trade: Trade, now: number) {
    const [a, b] = trade.sides;
    // who someone is can only change by ending the trade, but their things are at stake
    const same = trade.sides.every(({ guest, player }) => this.floor.player(guest) === player);
    let got: [TradeCard[], TradeCard[]] | null;
    try {
      got = same ? await swapGoods([a, b].map(({ player, offer }) => ({ player, gives: offer.cards, furniture: offer.furniture })) as [Trader, Trader]) : null;
    } catch (e) {
      this.end(trade, () => ({ reason: "The café couldn't write that down. Try again" }));
      throw e;
    }
    if (!got) {
      // sold or put in a deck meanwhile, in another window
      for (const side of trade.sides) { side.offer = await this.real(side, side.offer); }
      this.changed(trade, now);
      await this.tell(trade, Object.fromEntries(trade.sides.map(({ guest }) => [guest, "Something isn't there anymore. Look again"])));
      return;
    }
    // told first what they have now. It's all swapped, whether that works or not
    await Promise.allSettled(trade.sides.map(({ guest }) => this.floor.refresh(guest)));
    this.end(trade, ({ guest }) => (guest === a.guest ? { got: got[0], gave: got[1], furniture: [b.offer.furniture, a.offer.furniture] } : { got: got[1], gave: got[0], furniture: [a.offer.furniture, b.offer.furniture] }));
  }

  private end(trade: Trade, how: (side: Side) => TradeEnd) {
    for (const side of trade.sides) { this.trades.delete(side.guest); }
    for (const side of trade.sides) {
      this.floor.show(side.guest, false);
      this.floor.send(side.guest, "tradeEnd", how(side));
    }
  }

  /** Shows both what's on the table now. */
  private async tell(trade: Trade, notes: Record<string, string> = {}) {
    const [a, b] = await Promise.all(trade.sides.map(async ({ player, offer }) => {
      const profile = await loadProfile(player);
      return { cards: givable(profile, offer.cards), furniture: givableFurniture(profile, offer.furniture) };
    }));
    const hide = (cards: TradeCard[]) => cards.map(({ card, copy }) => ({ card, copy: { ...copy, id: copy.id % WEAR_LOOKS } }));
    trade.sides.forEach(({ guest }, i) => {
      const other = trade.sides[1 - i], [mine, theirs] = i ? [b, a] : [a, b];
      const view: TradeView = {
        guest: other.guest, name: this.floor.name(other.guest), rev: trade.rev, mine: mine.cards, theirs: hide(theirs.cards), furniture: [mine.furniture, theirs.furniture],
        ready: [trade.sides[i].ready, other.ready], note: notes[guest],
      };
      this.floor.send(guest, "trade", view);
    });
  }
}
