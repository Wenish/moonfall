import assert from "assert";
import { loadProfile } from "../src/profiles.js";
import type { CafeRoom } from "../src/rooms/CafeRoom.js";
import { TRACKS } from "../src/shared/milestones.js";
import { readRecap } from "../src/shared/recap.js";
import { colyseus, until } from "./server.js";
import { nextAction, type BotStyle } from "../src/shared/bot.js";
import { CARDS } from "../src/shared/cards.js";
import { COPIES, autoEnergy, isCard, planetsOf, starterDeck, whyNotDeck } from "../src/shared/collection.js";
import { TABLE_TALK, isTableTalk } from "../src/shared/emotes.js";
import { BOT_NAME, CHAT_LENGTH, GUEST_NAMES, cleanChat, cleanName } from "../src/shared/lobby.js";
import { cleanLook, packLook, readLook } from "../src/shared/look.js";
import { chance, shuffled } from "../src/shared/night.js";
import { CHAMPION_IDS, REGULAR_IDS, REGULAR_NAMES, REGULARS, isChampion, isRegular, pickRegular, type Level, type RegularId } from "../src/shared/regulars.js";
import { act, activeSeat, clash, createMatch, finishTurn, startTurn, whyNot, type Match } from "../src/shared/rules.js";

const owned = Object.fromEntries(Object.keys(CARDS).map((id) => [id, COPIES]));
const PLAIN: BotStyle = { moons: 1, board: 1, hand: 1, energy: 1, attack: 1, mistakes: 0, deep: false };
const level = (id: RegularId) => REGULARS[id].level;
const EVERYONE = [...REGULAR_IDS, ...CHAMPION_IDS];

function dealt(id: RegularId, seed = 1): Match {
  const random = chance(seed, id), decks = [REGULARS[id].deck, starterDeck(["cindra", "vitrix"])];
  return createMatch(decks.map(planetsOf), decks.map((deck) => shuffled(deck, random)), 0, decks.map((deck) => shuffled(autoEnergy(deck, {}), random)));
}

/** Plays a whole match, with a look at each decision. */
function played(match: Match, see: (match: Match, seat: number) => ReturnType<typeof nextAction>) {
  while (match.winner === -1 && match.round < 40) {
    startTurn(match);
    if (match.winner !== -1) { break; }
    for (let n = 0; ; n++) {
      assert.ok(n < 300, "the turn ends");
      if (match.showdown?.done) { clash(match, match.showdown.moon); }
      const seat = activeSeat(match), action = see(match, seat);
      if (!action) {
        assert.equal(match.showdown, null, "a showdown isn't ended like a turn");
        break;
      }
      assert.equal(whyNot(match, seat, action), null);
      act(match, seat, action);
    }
    finishTurn(match);
  }
}

describe("regulars", () => {
  it("are eight, two easy, three fair and three hard, and four champions", () => {
    assert.equal(REGULAR_IDS.length, 8);
    assert.equal(CHAMPION_IDS.length, 4);
    assert.deepEqual(Object.keys(REGULARS), EVERYONE);
    for (const id of EVERYONE) { assert.equal(REGULARS[id].id, id); assert.equal(isChampion(id), CHAMPION_IDS.includes(id)); }
    const count = (of: Level) => REGULAR_IDS.filter((id) => level(id) === of).length;
    assert.deepEqual([count("easy"), count("fair"), count("hard")], [2, 3, 3]);
    assert.ok(isRegular(REGULAR_IDS[0]));
    for (const other of ["", "toString", "constructor", "__proto__", 3, null, undefined]) { assert.equal(isRegular(other), false); assert.equal(isChampion(other), false); }
  });

  it("have names nobody else has", () => {
    assert.deepEqual(REGULAR_NAMES, EVERYONE.map((id) => REGULARS[id].name));
    const taken = new Set([...GUEST_NAMES, BOT_NAME].map((name) => name.toLowerCase()));
    assert.equal(new Set(REGULAR_NAMES.map((name) => name.toLowerCase())).size, 12);
    for (const name of REGULAR_NAMES) {
      assert.ok(!taken.has(name.toLowerCase()), name);
      assert.equal(cleanName(name), name);
    }
  });

  it("play legal decks of two planets without super rares", () => {
    for (const id of REGULAR_IDS) {
      const { deck, level, about } = REGULARS[id];
      assert.ok(about.length > 10, id);
      for (const card of deck) {
        assert.ok(isCard(card), `${id}: ${card}`);
        assert.notEqual(CARDS[card].rarity, "super", card);
        assert.equal(CARDS[card].altOf, undefined, card);
      }
      assert.equal(whyNotDeck(deck, owned), null, id);
      assert.equal(planetsOf(deck).length, 2, id);
      const rares = deck.filter((card) => CARDS[card].rarity === "rare").length;
      if (level === "easy") { assert.equal(rares, 0, id); }
      if (level === "fair") { assert.ok(rares >= 2 && rares <= 5, `${id} has ${rares} rares`); }
      if (level === "hard") { assert.ok(rares >= 3, id); }
    }
  });

  it("leave the strongest decks to champions, who play them without a mistake", () => {
    for (const id of CHAMPION_IDS) {
      const { deck, about, style } = REGULARS[id];
      assert.ok(about.length > 10, id);
      for (const card of deck) { assert.ok(isCard(card), `${id}: ${card}`); assert.equal(CARDS[card].altOf, undefined, card); }
      assert.equal(whyNotDeck(deck, owned), null, id);
      assert.deepEqual([style.deep, style.mistakes], [true, 0], id);
    }
    assert.equal(new Set(CHAMPION_IDS.map((id) => planetsOf(REGULARS[id].deck).join())).size, 4, "each with other colors");
  });

  it("look different from each other", () => {
    const looks = EVERYONE.map((id) => REGULARS[id].look);
    for (const look of looks) {
      assert.deepEqual(cleanLook(look), look);
      assert.deepEqual(readLook(packLook(look)), look);
    }
    assert.equal(new Set(looks.map((look) => look.wear.top.id)).size, 12);
    assert.equal(new Set(looks.map((look) => look.wear.hair?.id)).size, 12);
  });

  it("talk at the table in their own words", () => {
    for (const id of EVERYONE) {
      const { lines } = REGULARS[id];
      assert.ok(Object.keys(lines).length > 0, id);
      for (const [talk, line] of Object.entries(lines)) {
        assert.ok(isTableTalk(talk), talk);
        assert.notEqual(line, TABLE_TALK[talk]);
        assert.ok(line.length <= CHAT_LENGTH);
        assert.equal(cleanChat(line), line);
      }
    }
  });

  it("are matched to the deck they're up against and prefer unbeaten ones", () => {
    const random = chance(7, "pick");
    const many = (...rest: [boolean, string[], string?]) => Array.from({ length: 200 }, () => pickRegular(rest[0], rest[1], random, rest[2]));
    assert.ok(many(false, []).every((id) => level(id) === "easy"));
    const strong = new Set(many(true, []));
    assert.deepEqual(new Set([...strong].map(level)), new Set(["fair"]));
    assert.equal(strong.size, 3);
    const later = new Set(many(true, ["bruno"]));
    assert.deepEqual(new Set([...later].map(level)), new Set(["fair", "hard"]));
    assert.equal(later.size, 5);

    const [one, two] = REGULAR_IDS.filter((id) => level(id) === "easy");
    assert.ok(many(false, [one]).every((id) => id === two));
    assert.ok(many(false, [one, two]).every((id) => level(id) === "fair"), "on to the next ones");
    assert.ok(many(false, [], one).every((id) => id === two));

    const left: RegularId = "juniper";
    assert.ok(many(true, REGULAR_IDS.filter((id) => id !== left)).every((id) => id === left));
    assert.ok(many(true, [...REGULAR_IDS], left).every((id) => id !== left));
    assert.ok(isRegular(pickRegular(true, [], () => 1)));
    assert.ok(isRegular(pickRegular(false, [], () => 0)));
  });

  it("never send a champion to someone who didn't ask for one", () => {
    const random = chance(11, "champion");
    for (let i = 0; i < 4000; i++) {
      const beaten = EVERYONE.filter(() => random() < 0.6), except = EVERYONE[Math.floor(random() * EVERYONE.length)];
      for (const strong of [false, true]) { assert.ok(!isChampion(pickRegular(strong, beaten, random, except))); }
    }
    for (const strong of [false, true]) { assert.ok(!isChampion(pickRegular(strong, EVERYONE, random))); }
  });
});

describe("a bot with a style", () => {
  it("plays like the plain bot when nothing is changed", () => {
    played(dealt("bruno"), (match, seat) => {
      const plain = nextAction(match, seat);
      assert.deepEqual(nextAction(match, seat, PLAIN, 42), plain);
      return plain;
    });
  });

  it("makes the same mistakes with the same seed, and others with another", () => {
    const clumsy = { ...PLAIN, mistakes: 0.8 };
    let differs = 0;
    played(dealt("pip"), (match, seat) => {
      const first = nextAction(match, seat, clumsy, 1);
      assert.deepEqual(nextAction(match, seat, clumsy, 1), first);
      if (JSON.stringify(nextAction(match, seat, clumsy, 2)) !== JSON.stringify(first)) { differs++; }
      return first;
    });
    assert.ok(differs > 0);
  });

  it("leaves the match as it was and ignores hidden cards", () => {
    const style = { ...PLAIN, mistakes: 0.5, deep: true };
    played(dealt("sable"), (match, seat) => {
      const before = JSON.stringify(match), action = nextAction(match, seat, style, 5);
      assert.equal(JSON.stringify(match), before);
      const hidden: Match = structuredClone(match);
      hidden.sides.forEach((side, s) => {
        side.deck.reverse();
        if (s !== seat) { side.hand = side.hand.map((card) => ({ ...card, card: "cafe-m2" })); }
      });
      assert.deepEqual(nextAction(hidden, seat, style, 5), action);
      return action;
    });
  });

  it("plays whole matches for every regular", () => {
    for (const id of EVERYONE) {
      const match = dealt(id, 3);
      played(match, (now, seat) => (seat === 0 ? nextAction(now, seat, REGULARS[id].style, 9) : nextAction(now, seat)));
      assert.notEqual(match.winner, -1, id);
    }
  });
});

describe("café regulars at the table", () => {
  beforeEach(async () => { await colyseus.cleanup(); });

  async function alone(player: string) {
    const room = await colyseus.createRoom("cafe", {}) as unknown as CafeRoom;
    room.pace = 0.02;
    const client = await colyseus.connectTo(room as any, { player, name: GUEST_NAMES[0] });
    const heard: { type: string; data: any }[] = [];
    client.onMessage("*", (type: string | number, data: any) => heard.push({ type: String(type), data }));
    client.send("ready");
    return { room, client, heard };
  }
  async function win(room: CafeRoom, heard: { type: string; data: any }[]) {
    // a bot in the middle of its turn would go on after the end, and the match would never be over
    await until("it's the player's move", () => room.state.phase === "playing" && activeSeat(room.match) === 0 && !room.match.showdown);
    const before = heard.filter(({ type }) => type === "reward").length;
    (room as any).actions = [50, 50];
    room.match.winner = 0;
    (room as any).end([]);
    await until("it's over", () => room.state.phase === "over");
    await until("it paid", () => heard.filter(({ type }) => type === "reward").length > before);
  }

  it("holds the countdown while choosing, calls the chosen one and saves each win once", async () => {
    const player = `regular-player-${Math.random()}`, { room, client, heard } = await alone(player);
    client.send("regular", { browse: true });
    await until("they browse", () => client.state.browsing);
    const { seconds } = room.state;
    (room as any).everySecond();
    assert.strictEqual(room.state.seconds, seconds);
    client.send("regular", { browse: false });
    await until("the countdown goes on", () => !client.state.browsing);
    client.send("regular", { id: "nobody" });
    client.send("regular", { id: "bruno" });
    await until("bruno sits down", () => client.state.phase === "playing");
    assert.strictEqual(client.state.sides[1].regular, "bruno");
    assert.strictEqual(client.state.sides[1].name, REGULARS.bruno.name);

    client.send("talk", { line: "nice" });
    client.send("talk", { line: "wow" });
    await until("talk is heard", () => heard.some(({ type, data }) => type === "talk" && data.from === 0));
    assert.strictEqual(heard.filter(({ type, data }) => type === "talk" && data.from === 0).length, 1);

    await win(room, heard);
    assert.deepStrictEqual((await loadProfile(player)).regulars, ["bruno"]);
    await until("the recap shows", () => !!readRecap(client.state.recap));
    client.send("rematch");
    await until("the rematch begins", () => room.state.phase === "playing");
    assert.strictEqual(room.state.sides[1].regular, "bruno");
    await win(room, heard);
    assert.deepStrictEqual((await loadProfile(player)).regulars, ["bruno"]);
    client.send("nextRegular");
    await until("another regular comes", () => room.state.phase === "playing");
    assert.ok(isRegular(room.state.sides[1].regular));
    assert.notStrictEqual(room.state.sides[1].regular, "bruno");
    assert.strictEqual(room.state.recap, "");
  });

  it("calls a champion only by name, keeps them for the rematch, and doesn't count them as a regular", async () => {
    const player = `champion-player-${Math.random()}`, { room, client, heard } = await alone(player), [champion] = CHAMPION_IDS;
    client.send("regular", { id: champion });
    await until("the champion sits down", () => client.state.phase === "playing");
    assert.strictEqual(client.state.sides[1].regular, champion);
    await win(room, heard);
    const profile = await loadProfile(player);
    assert.deepStrictEqual(profile.regulars, [champion]);
    assert.strictEqual(TRACKS.find(({ id }) => id === "regulars").count(profile), 0, "champions are no regulars");
    client.send("rematch");
    await until("the rematch begins", () => room.state.phase === "playing");
    assert.strictEqual(room.state.sides[1].regular, champion);
    await win(room, heard);
    client.send("nextRegular");
    await until("a regular comes", () => room.state.phase === "playing");
    assert.ok(isRegular(room.state.sides[1].regular) && !isChampion(room.state.sides[1].regular));
  });

  it("leaves a takeover to Barista Bot, and that doesn't count", async () => {
    const a = `takeover-a-${Math.random()}`, { room, heard } = await alone(a);
    const other = await colyseus.connectTo(room as any, { player: `takeover-b-${Math.random()}` });
    other.onMessage("*", () => {});
    await until("they play", () => room.state.phase === "playing");
    await other.leave();
    await until("a bot takes over", () => room.state.sides[1].bot);
    assert.strictEqual(room.state.sides[1].regular, "");
    await win(room, heard);
    assert.deepStrictEqual((await loadProfile(a)).regulars, []);
  });

  it("shows the regular at the table in the café", async () => {
    const lobby = await colyseus.createRoom("lobby", {});
    const guest = await colyseus.connectTo(lobby, { key: `regular watch key ${Math.random()}` });
    let seat: any;
    guest.onMessage("*", (type: string | number, data: any) => { if (type === "seat") { seat = data; } });
    guest.send("sit", { ticket: 1, table: 0 });
    await until("a seat is given", () => seat);
    const match = await colyseus.sdk.consumeSeatReservation<any>(seat.reservation);
    match.onMessage("*", () => {});
    match.send("regular", { id: "kiko" });
    await until("the café shows kiko", () => (guest.state as any).tables[0]?.regular === "kiko");
  });

  it("keeps lessons with Barista Bot and quiet", async () => {
    const room = await colyseus.createRoom("lesson", {}) as unknown as CafeRoom;
    room.pace = 0.02;
    const client = await colyseus.connectTo(room as any, { player: `lesson-player-${Math.random()}` });
    const heard: string[] = [];
    client.onMessage("*", (type: string | number) => heard.push(String(type)));
    client.send("ready");
    await until("the lesson begins", () => client.state.phase === "playing");
    assert.strictEqual(room.state.sides[1].name, BOT_NAME);
    assert.strictEqual(room.state.sides[1].regular, "");
    client.send("talk", { line: "luck" });
    client.send("ready");
    await until("the room answered", () => heard.filter((type) => type === "hand").length >= 2);
    assert.ok(!heard.includes("talk"));
    room.match.winner = 0;
    (room as any).end([]);
    assert.strictEqual(room.state.recap, "");
  });
});
