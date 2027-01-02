import assert from "assert";

import type { CafeRoom } from "../src/rooms/CafeRoom.js";
import { loadProfile, updateProfile } from "../src/profiles.js";
import { CHOOSE_SECONDS } from "../src/shared/constants.js";
import { addCopy, autoEnergy, planetsOf, putDeck, starterDeck } from "../src/shared/collection.js";
import { readLook } from "../src/shared/grading.js";
import type { HandCard } from "../src/shared/rules.js";
import { colyseus, until } from "./server.js";

describe("CafeRoom", () => {
  beforeEach(async () => { await colyseus.cleanup(); });

  /** Two players at a table, each with the last hand they were sent. */
  async function seatTwo() {
    const room = await colyseus.createRoom("cafe", {}) as unknown as CafeRoom;
    room.pace = 0.02;
    const hands: { seat: number; cards: HandCard[]; looking: HandCard[] }[] = [];
    const clients = [];
    for (const planets of [["cindra", "vitrix"], ["mosshara", "nocthra"]]) {
      const i = clients.length;
      const client = await colyseus.connectTo(room as any, { planets });
      client.onMessage("hand", (hand: any) => { hands[i] = hand; });
      client.onMessage("events", () => {});
      client.onMessage("refused", () => {});
      client.send("ready");
      clients.push(client);
    }
    await until("both hands arrive", () => hands[0]?.cards.length && hands[1]?.cards.length);
    return { room, clients, hands };
  }

  it("starts when two players sit down, with the planets they picked", async () => {
    const { room, clients, hands } = await seatTwo();
    await until("the match shows", () => clients[1].state.phase === "playing");
    assert.deepStrictEqual([...room.state.sides[0].planets], ["cindra", "vitrix"]);
    assert.deepStrictEqual([...room.state.sides[1].planets], ["mosshara", "nocthra"]);
    assert.deepStrictEqual(hands[0].cards, room.match.sides[0].hand);
    assert.deepStrictEqual(hands[1].cards, room.match.sides[1].hand);
    assert.ok(!/"cindra-(?!e\d)/.test(JSON.stringify(clients[1].state.toJSON())), "hands stay out of the shared state");
  });

  it("plays a card and passes the turn, only for the player whose turn it is", async () => {
    const { room, clients, hands } = await seatTwo();
    const turn = room.match.turn;
    const hand = room.match.sides[turn].hand;
    hand[0].card = turn === 0 ? "cindra-m1" : "vitrix-m1"; // both cost the 2 energy there is
    const waiting = clients[1 - turn];
    waiting.send("endTurn");
    waiting.send("act", { type: "play", card: hands[1 - turn].cards[0].id });
    clients[turn].send("act", { type: "nonsense" });
    clients[turn].send("act", { type: "play", card: hand[0].id });
    await until("the monster lands", () => waiting.state.monsters.size === 1);
    await until("everyone sees the energy it took", () => waiting.state.sides[turn].energy === room.match.sides[turn].energy);
    assert.deepStrictEqual([...waiting.state.sides[turn].pile], [...room.match.sides[turn].pile].sort((a, b) => a - b), "in order, so nobody learns what flips next");
    assert.deepStrictEqual([...waiting.state.sides[turn].energies], room.match.sides[turn].energies);
    assert.strictEqual(room.match.turn, turn);
    assert.deepStrictEqual(waiting.state.plays.map(({ seat, card, round, action, lost }: any) => ({ seat, card, round, action, lost })), [{ seat: turn, card: turn === 0 ? "cindra-m1" : "vitrix-m1", round: 1, action: false, lost: false }], "the log has what was played, and not what was refused");
    clients[turn].send("endTurn");
    await until("the turn passes", () => waiting.state.turn === 1 - turn && waiting.state.phase === "playing");
  });

  it("shows everyone the condition of a card once it's played, and the owner before", async () => {
    const room = await colyseus.createRoom("cafe", {}) as unknown as CafeRoom;
    const player = "tester-with-worn-cards";
    await updateProfile(player, (profile) => {
      const cards = starterDeck(["cindra", "vitrix"]);
      putDeck(profile, { id: 1, name: "Worn", cards, energy: [] });
      cards.forEach((card, id) => addCopy(profile, card, { id, grade: 1 + (id % 10), graded: id % 2 === 1 }));
    });
    room.pace = 0.02;
    const owner = await colyseus.connectTo(room as any, { player });
    const other = await colyseus.connectTo(room as any, {});
    let hand: HandCard[] = [];
    owner.onMessage("hand", (data: any) => { hand = data.cards; });
    for (const client of [owner, other]) { client.onMessage("*", () => {}); }
    owner.send("ready");
    await until("the hand arrives", () => hand.length > 0);
    assert.ok(hand.every((c) => readLook(c.look)), "each has a condition");
    if (room.match.turn !== 0) {
      other.send("endTurn");
      await until("it's the owner's turn", () => room.match.turn === 0 && room.state.phase === "playing");
    }
    const side = room.match.sides[0];
    side.energy = 9;
    side.hand[0].card = "vitrix-m1";
    const [{ id, look }] = side.hand;
    owner.send("act", { type: "play", card: id });
    await until("the other player sees it", () => [...other.state.monsters.values()].some((m: any) => m.look === look));
  });

  it("shows the Stacked Coffee cards only to who played it, and adds the pick to their hand", async () => {
    const { room, clients, hands } = await seatTwo();
    const { turn } = room.match;
    const [played] = room.match.sides[turn].hand;
    played.card = "cafe-t1";
    clients[turn].send("act", { type: "play", card: played.id });
    await until("the three cards show", () => hands[turn].looking.length === 3);
    assert.strictEqual(hands[1 - turn].looking.length, 0);
    const { id } = hands[turn].looking[2];
    clients[turn].send("act", { type: "pick", card: id });
    await until("the pick is in hand", () => hands[turn].cards.some((c) => c.id === id));
    assert.strictEqual(hands[turn].looking.length, 0);
  });

  it("stops the turn for a showdown, passes back and forth, and gives the turn back", async () => {
    const { room, clients } = await seatTwo();
    const { match } = room;
    const { turn } = match;
    const monster = { zone: -1, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, bounty: 0, quick: 0 };
    match.monsters.push(
      { ...monster, id: 901, owner: turn, card: "cindra-m4", order: 901 },
      { ...monster, id: 902, owner: 1 - turn, card: "nocthra-m1", order: 902, zone: 0, bonus: 2 },
    );
    for (const side of match.sides) {
      side.energy = 5;
      side.hand[0].card = "mosshara-t2";
    }
    const boost = match.sides[1 - turn].hand[0].id;
    clients[turn].send("act", { type: "move", monster: 901, to: 0 });
    await until("the showdown shows", () => clients[1 - turn].state.showdown.moon === 0);
    clients[turn].send("endTurn"); // not now
    clients[turn].send("act", { type: "pass" });
    await until("the defender has focus", () => clients[1 - turn].state.showdown.focus === 1 - turn);
    clients[1 - turn].send("act", { type: "play", card: boost, monster: 902 });
    await until("the Trick is on the chain", () => clients[turn].state.showdown.chain.length === 1);
    clients[turn].send("act", { type: "pass" });
    await until("the Trick resolves", () => clients[turn].state.showdown.chain.length === 0 && clients[turn].state.showdown.focus === turn);
    clients[turn].send("act", { type: "pass" });
    await until("the defender has focus again", () => clients[1 - turn].state.showdown.focus === 1 - turn);
    clients[1 - turn].send("act", { type: "pass" });
    await until("the clash is over", () => clients[turn].state.showdown.moon === -1 && clients[turn].state.phase === "playing");
    assert.strictEqual(room.match.turn, turn, "still the attacker's turn");
    assert.ok(!match.monsters.some((m) => m.id === 901), "2 damage on arrival, then 5 Power into 6");
  });

  it("uses an Action for its price, and puts one on the chain of a showdown", async () => {
    const { room, clients } = await seatTwo();
    const { match } = room;
    const { turn } = match;
    const monster = { zone: -1, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, bounty: 0, quick: 0 };
    match.monsters.push(
      { ...monster, id: 901, owner: turn, card: "cindra-gecko", order: 901, bonus: 3 },
      { ...monster, id: 902, owner: 1 - turn, card: "cindra-wombat", order: 902, zone: 0 },
    );
    for (const side of match.sides) { side.energy = 2; side.hand.length = 0; }
    const refused: string[] = [];
    clients[turn].onMessage("refused", (reason: string) => { refused.push(reason); });
    clients[1 - turn].send("act", { type: "activate", monster: 902 }); // not their turn
    clients[turn].send("act", { type: "activate", monster: 902 });
    await until("only your own", () => refused.length === 1);
    clients[turn].send("act", { type: "activate", monster: 901, target: 902 });
    await until("the damage and the price show", () => clients[1 - turn].state.monsters.get("902")?.damage === 1 && clients[1 - turn].state.sides[turn].energy === 1);
    assert.strictEqual(clients[turn].state.monsters.get("901").acts, 1);
    clients[turn].send("act", { type: "activate", monster: 901, target: 902 });
    await until("once per turn", () => refused.length === 2);
    clients[turn].send("act", { type: "move", monster: 901, to: 0 });
    // the room passes for the attacker, who has nothing left, but not for who has an Action
    await until("the defender has focus", () => clients[1 - turn].state.showdown.moon === 0 && clients[1 - turn].state.showdown.focus === 1 - turn);
    clients[1 - turn].send("act", { type: "activate", monster: 902 });
    await until("it resolved", () => match.monsters.find((m) => m.id === 902)?.surge === 2);
    await until("the clash is over", () => clients[turn].state.showdown.moon === -1 && clients[turn].state.phase === "playing");
    assert.strictEqual(match.sides[1 - turn].energy, 1);
  });

  it("syncs Gear objects across dock, Equip, and Dock Gear Actions", async () => {
    const { room, clients } = await seatTwo();
    const { match } = room, { turn } = match;
    const ally = { id: 910, owner: turn, card: "cindra-m1", zone: -1, order: 0, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, bounty: 0, quick: 0, look: "" };
    const foe = { ...ally, id: 911, owner: 1 - turn, card: "nocthra-m6", zone: 0 };
    match.monsters.push(ally, foe);
    match.sides[turn].energies = Array(12).fill("cindra-e1");
    match.sides[turn].pile = [];
    match.sides[turn].energy = 15;
    match.sides[turn].hand.push({ id: 920, card: "cindra-g" }, { id: 921, card: "cindra-cannon" });
    (room as any).publish([]);

    // Play Equipment to dock, then Equip it onto ally
    clients[turn].send("act", { type: "play", card: 920 });
    await until("Equipment stands in dock", () => [...clients[turn].state.gears.values()].some((g) => g.card === "cindra-g" && g.on === -1));
    const kettle = [...clients[turn].state.gears.values()].find((g) => g.card === "cindra-g");
    clients[turn].send("act", { type: "equip", gear: kettle.id, monster: 910 });
    await until("Equipment attaches to ally", () => clients[turn].state.gears.get(String(kettle.id))?.on === 910);

    // Play standalone Dock Gear and activate its Action targeting enemy on moon
    clients[turn].send("act", { type: "play", card: 921 });
    await until("Mortar stands in dock", () => [...clients[turn].state.gears.values()].some((g) => g.card === "cindra-cannon" && g.on === -1));
    const mortar = [...clients[turn].state.gears.values()].find((g) => g.card === "cindra-cannon");
    clients[turn].send("act", { type: "activate", gear: mortar.id, target: 911 });
    await until("Mortar damaged foe", () => clients[turn].state.monsters.get("911")?.damage === 1);
  });

  it("seats a bot when nobody comes, and plays a whole match and a rematch", async () => {
    const room = await colyseus.createRoom("cafe", {}) as unknown as CafeRoom;
    room.pace = 0.002;
    const client = await colyseus.connectTo(room as any, {});
    let hand: HandCard[] = [];
    client.onMessage("hand", (data: any) => { hand = data.cards; });
    for (const type of ["events", "refused"]) { client.onMessage(type, () => {}); }
    room.state.seconds = 1;
    await until("a bot sits down", () => room.state.sides[1].bot && room.match);
    const play = async () => {
      await until("the match ends", () => {
        if (room.state.phase === "playing" && room.match.turn === 0) { client.send("endTurn"); }
        return room.state.phase === "over";
      });
    };
    await play();
    assert.strictEqual(room.state.winner, 1, "the bot beats someone who only passes");
    const used = room.match.nextId, old = room.match;
    client.send("rematch");
    await until("the rematch starts", () => room.match !== old && room.state.phase === "playing");
    const dealt = room.match.sides[0].hand[0].id;
    assert.ok(dealt >= used, "no card has the id of one from the last match, or the client would keep showing that one");
    await until("the new hand arrives", () => hand.some((c) => c.id === dealt));
    await play();
  });

  it("waits for a player instead of a bot when asked to, until that player comes or a bot is asked over", async () => {
    const wait = async () => {
      const room = await colyseus.createRoom("cafe", {}) as unknown as CafeRoom;
      const client = await colyseus.connectTo(room as any, {});
      client.onMessage("*", () => {});
      client.send("wait", { bot: "no" });
      client.send("wait", { bot: false });
      await until("the player sees that it waits", () => client.state.patient);
      return { room, client };
    };
    const { room, client } = await wait();
    room.state.seconds = 1;
    const { elapsedTime } = room.clock;
    await until("the bot would have come", () => room.clock.elapsedTime > elapsedTime + 2500);
    assert.deepStrictEqual([room.state.phase, room.state.seconds, room.state.sides[1].bot], ["waiting", 1, false]);
    room.pace = 0.02;
    const other = await colyseus.connectTo(room as any, {});
    other.onMessage("*", () => {});
    await until("the match of two starts", () => client.state.phase === "playing");
    assert.ok([...room.state.sides].every((side) => !side.bot));
    other.send("wait", { bot: true });
    other.send("endTurn");
    client.send("endTurn");
    await until("a turn is played", () => room.match.turn !== room.match.first || room.match.round > 1 || room.state.phase !== "playing");
    assert.ok([...room.state.sides].every((side) => !side.bot), "nobody gets replaced by a bot during a match");

    const second = await wait();
    second.client.send("wait", { bot: true });
    await until("the bot sits down at once", () => second.client.state.sides[1].bot && second.client.state.phase === "playing");
  });

  /** A player with a deck of each pair of planets, the second one used last. */
  async function withDecks(player: string) {
    await updateProfile(player, (profile) => {
      profile.starter = true;
      ([["cindra", "vitrix"], ["mosshara", "nocthra"]] as const).forEach((planets, i) => {
        // the café's own monsters are in both, so there are two pairs of them
        const cards = starterDeck([...planets]);
        cards.forEach((card, n) => addCopy(profile, card, { id: 100 * i + n, grade: 5, graded: false }));
        putDeck(profile, { id: i + 1, name: `Number ${i + 1}`, cards, energy: autoEnergy(cards, {}) });
      });
    });
    return player;
  }

  it("counts down once two players sit there, and plays with the decks they switched to until then", async () => {
    const [one, two] = [await withDecks("switches-decks"), await withDecks("keeps-the-last-deck")];
    const room = await colyseus.createRoom("cafe", {}) as unknown as CafeRoom;
    const a = await colyseus.connectTo(room as any, { player: one }), b = await colyseus.connectTo(room as any, { player: two });
    for (const client of [a, b]) { client.onMessage("*", () => {}); }
    await until("both see the countdown", () => [a, b].every((c) => c.state.phase === "choosing" && c.state.seconds <= CHOOSE_SECONDS && c.state.seconds > 0));
    assert.strictEqual(room.match, null);
    a.send("pickDeck", { id: 2 });
    a.send("pickDeck", { id: 1 });
    b.send("pickDeck", { id: 5 }); // there's none
    b.send("pickDeck", { id: "1" });
    await until("the match starts", () => b.state.phase === "playing");
    assert.deepStrictEqual(room.match.sides.map(({ planets }) => planets), [["cindra", "vitrix"], ["mosshara", "nocthra"]]);
    await until("it's the deck they used last now", async () => (await loadProfile(one)).current === 1);
    assert.deepStrictEqual(planetsOf((await loadProfile(one)).decks[0].cards), ["cindra", "vitrix"]);
    assert.ok(!JSON.stringify(b.state.toJSON()).includes("Number"), "nobody else learns the names of their decks");
  });

  it("goes back to waiting when someone leaves during the countdown", async () => {
    const room = await colyseus.createRoom("cafe", {}) as unknown as CafeRoom;
    const a = await colyseus.connectTo(room as any, {}), b = await colyseus.connectTo(room as any, {});
    for (const client of [a, b]) { client.onMessage("*", () => {}); }
    await until("the countdown runs", () => a.state.phase === "choosing");
    await b.leave();
    await until("the other one waits again", () => a.state.phase === "waiting" && a.state.sides[1].name === "");
    assert.strictEqual(room.locked, false, "someone else can sit down");
    const { elapsedTime } = room.clock;
    await until("the countdown would be over", () => room.clock.elapsedTime > elapsedTime + CHOOSE_SECONDS * 1000 + 500);
    assert.strictEqual(room.match, null);
    room.pace = 0.02;
    const c = await colyseus.connectTo(room as any, {});
    c.onMessage("*", () => {});
    await until("the match starts with the next one", () => c.state.phase === "playing");
  });

  it("gives a leaver's seat to a bot", async () => {
    const { room, clients } = await seatTwo();
    await clients[0].leave();
    await until("the bot takes over", () => room.state.sides[0].bot);
    assert.ok(!room.state.sides[1].bot);
    assert.notStrictEqual(room.state.phase, "waiting");
  });

  it("keeps the seat and the hand of a player who drops", async () => {
    const { room, clients, hands } = await seatTwo();
    clients[0].reconnection.minUptime = 0; // the SDK gives up on rooms this young otherwise
    clients[0].connection.close(4010);
    await until("the drop shows", () => !room.state.sides[0].connected);
    hands[0] = undefined;
    await until("they're back with their hand", () => room.state.sides[0].connected && hands[0]?.cards.length);
    assert.ok(!room.state.sides[0].bot);
  });

  it("has no turn or showdown clock against a bot", async () => {
    const room = await colyseus.createRoom("cafe", {}) as unknown as CafeRoom;
    room.pace = 0.02;
    const client = await colyseus.connectTo(room as any, {});
    client.onMessage("*", () => {});
    client.send("wait", { bot: true });
    await until("it's the player's turn", () => room.state.phase === "playing" && room.match?.turn === 0);

    room.state.seconds = 1;
    const turnStart = room.clock.elapsedTime;
    await until("the clock would have run out on the turn", () => room.clock.elapsedTime > turnStart + 2200);
    assert.deepStrictEqual([room.state.phase, room.match.turn, room.state.seconds], ["playing", 0, 1]);

    const monster = { zone: -1, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, bounty: 0, quick: 0 };
    room.match.monsters.push(
      { ...monster, id: 901, owner: 0, card: "cindra-m2", order: 901 },
      { ...monster, id: 902, owner: 1, card: "nocthra-m6", order: 902, zone: 0 },
    );
    room.match.sides[0].energy = 5;
    room.match.sides[0].hand[0].card = "mosshara-t2"; // or the room passes for them
    client.send("act", { type: "move", monster: 901, to: 0 });
    await until("the showdown begins", () => room.match.showdown?.moon === 0 && room.state.phase === "playing");

    room.state.seconds = 1;
    const showdownStart = room.clock.elapsedTime;
    await until("the clock would have run out on the showdown", () => room.clock.elapsedTime > showdownStart + 2200);
    assert.deepStrictEqual([room.match.showdown?.moon, room.match.showdown?.focus, room.match.showdown?.passes, room.state.seconds], [0, 0, 0, 1]);
  });

  it("times out turns and showdowns between players, then stops the clock if a bot takes over", async () => {
    const { room, clients } = await seatTwo();
    const { turn } = room.match;
    room.state.seconds = 1;
    await until("the turn times out", () => room.match.turn === 1 - turn && room.state.phase === "playing");

    const active = 1 - turn;
    const monster = { zone: -1, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, bounty: 0, quick: 0 };
    room.match.monsters.push(
      { ...monster, id: 901, owner: active, card: "cindra-m2", order: 901 },
      { ...monster, id: 902, owner: turn, card: "nocthra-m6", order: 902, zone: 0 },
    );
    for (const side of room.match.sides) { side.energy = 5; side.hand[0].card = "mosshara-t2"; } // or the room passes for them
    clients[active].send("act", { type: "move", monster: 901, to: 0 });
    await until("the showdown begins", () => room.match.showdown?.moon === 0 && room.state.phase === "playing");

    room.state.seconds = 1;
    await until("the attacker's focus times out", () => room.match.showdown?.focus === turn);

    await clients[active].leave();
    await until("a bot takes over", () => room.state.sides[active].bot);
    room.state.seconds = 1;
    const afterBot = room.clock.elapsedTime;
    await until("the clock would have run out after takeover", () => room.clock.elapsedTime > afterBot + 2200);
    assert.deepStrictEqual([room.match.showdown?.moon, room.match.showdown?.focus, room.state.seconds], [0, turn, 1]);
  });

  /** The player at `seat` attacks, with energy and a card that can't be played in a showdown. */
  function attackWithNothingToPlay({ match }: CafeRoom, seat: number, client: any) {
    const monster = { zone: -1, bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, bounty: 0, quick: 0 };
    match.monsters.push(
      { ...monster, id: 901, owner: seat, card: "cindra-m2", order: 901 },
      { ...monster, id: 902, owner: 1 - seat, card: "nocthra-m6", order: 902, zone: 0 },
    );
    const side = match.sides[seat];
    side.energy = 5;
    side.hand.length = 1;
    side.hand[0].card = "cindra-m1";
    let clashed = false;
    client.onMessage("events", (events: any[]) => { clashed ||= events.some(({ type }) => type === "clash"); });
    client.send("act", { type: "move", monster: 901, to: 0 });
    return () => clashed;
  }

  it("passes against a bot for who has cards, but none to play in a showdown", async () => {
    const room = await colyseus.createRoom("cafe", {}) as unknown as CafeRoom;
    room.pace = 0.02;
    const client = await colyseus.connectTo(room as any, {});
    client.onMessage("*", () => {});
    client.send("wait", { bot: true });
    await until("it's the player's turn", () => room.state.phase === "playing" && room.match?.turn === 0);
    const clashed = attackWithNothingToPlay(room, 0, client);
    await until("the monsters clash without a pass from the player", clashed);
    await until("the turn goes on", () => room.state.phase === "playing" && !room.match.showdown);
    assert.strictEqual(room.match.turn, 0, "only the showdown is passed, not the turn");
  });

  it("doesn't give away between two players that someone has nothing to play, until a bot takes over", async () => {
    const { room, clients } = await seatTwo();
    const { turn } = room.match;
    const clashed = attackWithNothingToPlay(room, turn, clients[turn]);
    await until("the showdown begins", () => room.match.showdown?.moon === 0);
    const { elapsedTime } = room.clock;
    await until("the room would have passed", () => room.clock.elapsedTime > elapsedTime + 500);
    assert.deepStrictEqual([room.match.showdown?.focus, room.match.showdown?.passes], [turn, 0]);
    await clients[1 - turn].leave();
    await until("the monsters clash without a pass from who stayed", clashed);
  });

  it("ends the match when a player starts their turn holding both moons at 7 points", async () => {
    const { room, clients } = await seatTwo();
    const { match } = room, holder = 1 - match.turn;
    const monster = { bonus: 0, grown: 0, surge: 0, shielded: false, armor: 0, dazed: false, fate: 0, damage: 0, tired: false, used: 0, pinned: false, acts: 0, bounty: 0, quick: 0 };
    match.sides[holder].score = 7;
    match.monsters.push(
      { ...monster, id: 901, owner: holder, card: "cindra-m1", zone: 0, order: 901 },
      { ...monster, id: 902, owner: holder, card: "cindra-m1", zone: 1, order: 902 },
    );
    match.moons[0].holder = match.moons[0].heldAtStart = holder;
    match.moons[1].holder = match.moons[1].heldAtStart = holder;
    clients[match.turn].send("endTurn");
    await until("the double-hold wins the match", () => clients[0].state.phase === "over");
    assert.deepStrictEqual([clients[0].state.winner, clients[0].state.winMoon, clients[0].state.sides[holder].score], [holder, -1, 8]);
  });
});
