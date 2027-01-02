import assert from "assert";
import { loadProfile, playerOf, updateProfile } from "../src/profiles.js";
import { CARDS, PLANET_IDS } from "../src/shared/cards.js";
import { addCopy, freshProfile, isLent, starterDeck, takeCopy, type OwnProfile } from "../src/shared/collection.js";
import { MILESTONES, TRACKS, claimMilestone, isReady, marksAround, readyCount, wearTitle, wornTitle } from "../src/shared/milestones.js";
import { summarizePlayerCard } from "../src/shared/playerCard.js";
import { savePlayer } from "../src/storage.js";
import { colyseus, until } from "./server.js";

const guest = () => ({ ...freshProfile(), starter: true });
const own = (profile: ReturnType<typeof guest>, ids: string[]) => { for (const id of ids) { if (!profile.cards[id]) { addCopy(profile, id, { id: 1, grade: 5, graded: false }); } } };
const first = TRACKS.find(({ century }) => century === 1)!;
const firstPage = Object.values(CARDS).filter((card) => card.century === 1 && card.rarity !== "super" && !isLent(card)).map(({ id }) => id);

describe("milestones", () => {
  it("have ids of their own", () => {
    assert.strictEqual(MILESTONES.size, TRACKS.reduce((sum, { steps }) => sum + steps.length, 0));
  });

  it("pay for a binder page once", () => {
    const profile = guest(), [quarter, , whole] = first.steps;
    assert.ok(claimMilestone(profile, quarter.id));
    own(profile, firstPage.slice(0, quarter.goal));
    const coins = profile.coins;
    assert.strictEqual(claimMilestone(profile, quarter.id), undefined);
    assert.strictEqual(profile.coins, coins + 30);
    assert.ok(claimMilestone(profile, quarter.id), "only once");
    own(profile, firstPage);
    claimMilestone(profile, whole.id);
    assert.strictEqual(profile.packs, 1);
    assert.ok(claimMilestone(profile, "nonsense"));
  });

  it("count what was done before, once there's a starter deck", () => {
    const profile = freshProfile();
    own(profile, starterDeck(PLANET_IDS.slice(0, 2)));
    assert.strictEqual(readyCount(profile), 0);
    profile.starter = true;
    assert.ok(isReady(profile, first.steps[0].id));
    assert.strictEqual(readyCount(profile), 1);
  });

  it("count orders, grades and runs, and give nothing but titles for trades and coffee", () => {
    const profile = guest();
    profile.orders.total = 10;
    profile.night.wins = 1;
    profile.stats.nightPairs = 1;
    profile.stats.matches = 10;
    profile.stats.boosters = 10;
    profile.stats.highGrades = 1;
    for (const id of ["orders-1", "night-1", "pairs-1", "matches-1", "boosters-1", "grades-1"]) { assert.ok(isReady(profile, id), id); }
    for (const id of ["trades", "coffees"]) { assert.ok(TRACKS.find((track) => track.id === id)!.steps.every(({ coins, packs, title }) => !coins && !packs && title)); }
  });

  it("go on counting after the last one, with nothing more to claim", () => {
    const profile = guest(), matches = TRACKS.find(({ id }) => id === "matches")!;
    profile.stats.matches = 200;
    for (const { id } of matches.steps) { assert.strictEqual(claimMilestone(profile, id), undefined); }
    profile.stats.matches = 1234;
    assert.strictEqual(matches.count(profile), 1234);
    assert.strictEqual(matches.most, null);
    assert.strictEqual(readyCount(profile), 0);
    for (const { id, most, steps } of TRACKS) { assert.ok(most === null || most >= steps.at(-1)!.goal, id); }
  });

  it("have a round number ahead at any count", () => {
    const around = (count: number) => { const { from, to } = marksAround(count); return [from, to]; };
    assert.deepStrictEqual([0, 1, 5, 9].map(around), [[0, 1], [1, 2], [5, 10], [5, 10]]);
    assert.deepStrictEqual([199, 200, 249, 250, 750].map(around), [[150, 200], [200, 250], [200, 250], [250, 300], [750, 1000]]);
    assert.deepStrictEqual([1000, 123_456].map(around), [[1000, 1500], [100_000, 150_000]]);
  });

  it("count high grades for good, from what older profiles have or claimed", async () => {
    const copies = [{ id: 1, grade: 9, graded: true }, { id: 2, grade: 8, graded: true }, { id: 3, grade: 7, graded: true }, { id: 4, grade: 10, graded: false }];
    const older = { starter: true, cards: { "cindra-m1": 4 }, copies: { "cindra-m1": copies }, stats: { matches: 3 } };
    const player = `milestones-grades-${Math.random()}`, claimed = `${player}-claimed`;
    await savePlayer(player, older);
    await savePlayer(claimed, { ...older, milestones: { claimed: ["grades-1", "grades-2"], title: "" } });
    assert.strictEqual((await loadProfile(player)).stats.highGrades, 2);
    assert.strictEqual((await loadProfile(claimed)).stats.highGrades, 10);
    await updateProfile(player, (profile) => { takeCopy(profile, "cindra-m1", 1); });
    assert.strictEqual((await loadProfile(player)).stats.highGrades, 2, "selling one takes nothing away");
  });

  it("lend only earned titles, shown on the player card", () => {
    const profile = guest();
    profile.stats.matches = 10;
    assert.ok(wearTitle(profile, "matches-1"));
    claimMilestone(profile, "matches-1");
    assert.ok(wearTitle(profile, "matches-2"));
    assert.strictEqual(wearTitle(profile, "matches-1"), undefined);
    const card = summarizePlayerCard(profile, { guest: "a", name: "Mochi", look: "" });
    assert.deepStrictEqual([card.title, card.milestones], ["Table Regular", 1]);
    wearTitle(profile, "");
    assert.strictEqual(wornTitle(profile), "");
  });

  it("start empty for older profiles", async () => {
    const player = `milestones-old-${Math.random()}`;
    await savePlayer(player, { starter: true });
    assert.deepStrictEqual((await loadProfile(player)).milestones, { claimed: [], title: "" });
  });

  it("are claimed and worn from the floor", async () => {
    await colyseus.cleanup();
    const key = `a milestones key for tests ${Math.random()}`;
    await updateProfile(await playerOf(key), (profile) => { profile.starter = true; profile.stats.matches = 12; });
    const lobby = await colyseus.connectTo(await colyseus.createRoom("lobby", {}) as any, { key }) as any;
    let shown: OwnProfile, denied = 0;
    lobby.onMessage("profile", (profile: OwnProfile) => { shown = profile; });
    lobby.onMessage("denied", () => { denied++; });
    lobby.send("claimMilestone", { id: "matches-1" });
    lobby.send("claimMilestone", { id: "matches-1" });
    lobby.send("wearTitle", { id: "matches-1" });
    await until("it's worn", () => shown?.milestones.title === "matches-1");
    assert.strictEqual(denied, 1);
    assert.deepStrictEqual(shown.milestones.claimed, ["matches-1"]);
  });
});
