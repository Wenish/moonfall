import assert from "assert";
import { ASK_AGAIN_AFTER, answerFriend, askFriend, blockPlayer, blocked, blockers, bondsOf, otherOf, related, removeFriend, unblock } from "../src/friends.js";
import { MAX_BLOCKS, MAX_FRIENDS, cleanNickname } from "../src/shared/friends.js";
import { db } from "../src/storage.js";

let count = 0;
const someone = () => `friends-store-${++count}`;
const only = async (player: string) => {
  const bonds = await bondsOf(player);
  assert.strictEqual(bonds.length, 1);
  return bonds[0];
};

describe("friends store", () => {
  it("makes friends of two players when the other says yes", async () => {
    const a = someone(), b = someone();
    assert.strictEqual(await related(a, b), "");
    assert.strictEqual(await askFriend(a, b), null);
    const asked = await only(a), got = await only(b);
    assert.deepStrictEqual([asked.other, asked.kind, got.other, got.kind, got.id], [b, "outgoing", a, "incoming", asked.id]);
    assert.ok(!asked.id.includes(a) && !asked.id.includes(b));
    assert.strictEqual(await related(b, a), "incoming");
    assert.ok(await askFriend(a, b));
    assert.ok(await answerFriend(a, asked.id, true), "not one's own request");
    assert.ok(await answerFriend(someone(), asked.id, true), "not a stranger's");
    assert.strictEqual(await answerFriend(b, asked.id, true), null);
    assert.ok(await answerFriend(b, asked.id, true), "only once");
    assert.deepStrictEqual([await related(a, b), await related(b, a)], ["friend", "friend"]);
    assert.ok(await askFriend(b, a));
    assert.strictEqual(await removeFriend(b, asked.id), null);
    assert.strictEqual(await related(a, b), "");
  });

  it("takes asking back as a yes, also at the same time", async () => {
    const a = someone(), b = someone();
    assert.deepStrictEqual(await Promise.all([askFriend(a, b), askFriend(b, a)]), [null, null]);
    assert.strictEqual((await only(a)).kind, "friend");
  });

  it("lets the refused ask again only after a while", async () => {
    const a = someone(), b = someone();
    await askFriend(a, b);
    assert.strictEqual(await answerFriend(b, (await only(b)).id, false), null);
    assert.strictEqual(await related(a, b), "");
    assert.ok(await askFriend(a, b));
    const now = Date.now;
    Date.now = () => now() + ASK_AGAIN_AFTER + 1;
    try {
      assert.strictEqual(await askFriend(a, b), null);
    } finally { Date.now = now; }
  });

  it("lets a sender take back a request", async () => {
    const a = someone(), b = someone();
    await askFriend(a, b);
    const { id } = await only(a);
    assert.ok(await removeFriend(b, id), "the other answers instead");
    assert.strictEqual(await removeFriend(a, id), null);
    assert.deepStrictEqual(await bondsOf(b), []);
  });

  it("ends friendships when blocking and holds blocks each way", async () => {
    const a = someone(), b = someone();
    await askFriend(a, b);
    await askFriend(b, a);
    const { id } = await only(a);
    assert.strictEqual(await blockPlayer(a, b), null);
    assert.ok(await blockPlayer(a, b));
    assert.strictEqual(await otherOf(b, id), null);
    const mine = await only(a);
    assert.strictEqual(mine.kind, "blocked");
    assert.deepStrictEqual(await bondsOf(b), []);
    assert.strictEqual(await otherOf(b, mine.id), null);
    assert.ok(await unblock(b, mine.id));
    assert.ok(await removeFriend(a, mine.id));
    assert.deepStrictEqual([await blocked(a, b), await blocked(b, a)], [true, true]);
    assert.deepStrictEqual([await related(a, b), await related(b, a)], ["blocked", "blockedBy"]);
    assert.deepStrictEqual([...await blockers(a)], [b]);
    assert.strictEqual((await blockers(b)).size, 0);
    assert.ok(await askFriend(b, a));
    assert.ok(await askFriend(a, b));
    assert.strictEqual(await blockPlayer(b, a), null);
    assert.strictEqual(await unblock(a, mine.id), null);
    assert.strictEqual(await related(a, b), "blockedBy");
    assert.strictEqual(await unblock(b, (await only(b)).id), null);
    assert.strictEqual(await blocked(a, b), false);
  });

  it("names the other only to the two of a bond", async () => {
    const a = someone(), b = someone();
    assert.ok(await askFriend(a, a));
    assert.ok(await blockPlayer(a, a));
    await askFriend(a, b);
    const { id } = await only(a);
    assert.deepStrictEqual([await otherOf(a, id), await otherOf(b, id), await otherOf(someone(), id), await otherOf(a, 5)], [b, a, null, null]);
    assert.ok(await removeFriend(a, {}));
  });

  it("keeps to the limits", async () => {
    const fill = (player: string, kind: string, n: number) => db.bond.createMany({
      data: Array.from({ length: n }, (_, i) => i % 2 || kind === "block"
        ? { id: `${player}-${kind}-${i}`, from: player, to: someone(), kind }
        : { id: `${player}-${kind}-${i}`, from: someone(), to: player, kind }),
    });
    const a = someone(), b = someone(), c = someone();
    await fill(a, "friend", MAX_FRIENDS - 1);
    assert.strictEqual(await askFriend(b, a), null);
    assert.strictEqual(await askFriend(c, a), null);
    const requests = (await bondsOf(a)).filter(({ kind }) => kind === "incoming");
    assert.strictEqual(await answerFriend(a, requests[0].id, true), null);
    assert.ok(await answerFriend(a, requests[1].id, true));
    assert.ok(await askFriend(a, someone()));
    assert.ok(await askFriend(someone(), a));
    assert.strictEqual(await answerFriend(a, requests[1].id, false), null, "a no still works");

    const d = someone();
    await fill(d, "block", MAX_BLOCKS);
    assert.ok(await blockPlayer(d, someone()));
  });
});

describe("nicknames", () => {
  it("takes 3 to 16 letters and digits with spaces inside", () => {
    assert.strictEqual(cleanNickname("  Moon   Pie7 "), "Moon Pie7");
    assert.strictEqual(cleanNickname("Zoë"), "Zoë");
    for (const bad of ["ab", "a".repeat(17), "Moon-Pie", "<b>Me</b>", "Moon_1", "\u3164\u3164\u3164", 12, null]) {
      assert.strictEqual(cleanNickname(bad), null);
    }
  });
});
