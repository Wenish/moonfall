import assert from "assert";
import { existsSync } from "node:fs";
import { join } from "node:path";

import { chatterLevel, counterMix, createAmbience } from "../src/client/ambience.js";
import { AMBIENT_QUIET, CAFE_CHATTER, CAFE_COUNTER, CHANNELS, MUSIC, SOUNDS, type Sound, type SoundId } from "../src/client/soundConfig.js";
import { CAFE_LIFT, CASHIER, COFFEE, GATE, GRADER, LOBBY_CLIENTS } from "../src/shared/lobby.js";

describe("background sounds", () => {
  it("play one at a time with quiet between them, as often as the config says", () => {
    let seed = 1;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const seconds = (id: SoundId) => id === "spaceship" ? 6 : 1.5;
    const ambience = createAmbience(seconds, random);
    const played: { id: SoundId; at: number }[] = [];
    for (let i = 0; i < 4 * 3600 * 20; i++) {
      const id = ambience.tick(0.05);
      if (id) { played.push({ id, at: i * 0.05 }); }
    }
    for (let i = 1; i < played.length; i++) {
      const before = played[i - 1];
      assert.ok(played[i].at - before.at >= seconds(before.id) + AMBIENT_QUIET - 0.1, `${played[i].id} follows ${before.id} too soon`);
    }
    for (const [id, { every }] of Object.entries(SOUNDS) as [SoundId, Sound][]) {
      if (!every) { continue; }
      const times = played.filter((p) => p.id === id).map((p) => p.at);
      const gaps = times.slice(1).map((at, i) => at - times[i]);
      // only ships are always on time; the others can wait for a gap between two ships
      const late = id === "spaceship" ? 0.1 : 60;
      assert.ok(gaps.length > 50, `${id} played ${times.length} times`);
      assert.ok(Math.min(...gaps) >= every[0] - 0.1 && Math.max(...gaps) <= every[1] + late, `${id}: ${Math.min(...gaps)} to ${Math.max(...gaps)} s`);
    }
  });

  it("uses the configured default mixer volumes and ships every ambience and playlist file", () => {
    assert.deepStrictEqual(
      { master: CHANNELS.master.volume, music: CHANNELS.music.volume, ambience: CHANNELS.ambience.volume, sfx: CHANNELS.sfx.volume, ui: CHANNELS.ui.volume },
      { master: 1, music: 0.15, ambience: 0.05, sfx: 0.3, ui: 0.15 },
    );
    const expected = [...SOUNDS.counter.files, CAFE_CHATTER.file, ...MUSIC.playlists.cafe, ...MUSIC.playlists.home];
    for (const file of expected) {
      assert.ok(existsSync(join("public/assets/sound", `${file}.mp3`)), `missing public/assets/sound/${file}.mp3`);
    }
    assert.ok(MUSIC.playlists.home.length >= 2);
    assert.ok(MUSIC.playlists.home.every((t) => !MUSIC.playlists.cafe.includes(t)), "personal room tracks should differ from café tracks");
  });

  it("spatializes behind-the-counter sounds from the café bar based on player position", () => {
    const atCashier = counterMix(CASHIER);
    const atCoffee = counterMix(COFFEE);
    const atGrader = counterMix(GRADER);
    const atLift = counterMix(CAFE_LIFT);
    const atGate = counterMix(GATE);
    const atFront = counterMix({ x: 0, z: 4 });

    // loudest, brightest and centered right at the counter / coffee machine
    assert.strictEqual(atCashier.pan, 0);
    assert.strictEqual(atCoffee.pan, 0);
    assert.strictEqual(atCashier.gain, 1);
    assert.strictEqual(atCoffee.gain, 1);
    assert.strictEqual(atCashier.cutoff, CAFE_COUNTER.cutoffNear);

    // left of counter -> counter is to your right (pan > 0); right of counter -> to your left (pan < 0)
    assert.ok(atGrader.pan > 0.4 && atGrader.pan <= CAFE_COUNTER.maxPan);
    assert.ok(atLift.pan > 0.4 && atLift.pan <= CAFE_COUNTER.maxPan);
    assert.ok(atGate.pan < -0.4 && atGate.pan >= -CAFE_COUNTER.maxPan);
    assert.strictEqual(Math.round((atLift.pan + atGate.pan) * 1e6), 0);

    // quieter and warmer further away from the counter, while remaining softly audible
    assert.ok(atFront.gain < atCashier.gain && atFront.gain > CAFE_COUNTER.minGain);
    assert.ok(atLift.gain < atGrader.gain && atLift.gain > CAFE_COUNTER.minGain);
    assert.ok(atFront.cutoff < atCashier.cutoff && atFront.cutoff >= CAFE_COUNTER.cutoffFar);
  });

  it("scales human chatter with player count and caps at a cozy ceiling", () => {
    assert.strictEqual(chatterLevel(0), 0);
    assert.strictEqual(chatterLevel(1), 0);
    let prev = 0;
    for (let n = 2; n <= CAFE_CHATTER.capPlayers; n++) {
      const level = chatterLevel(n);
      assert.ok(level > prev, `chatter at ${n} players (${level}) should exceed ${n - 1} (${prev})`);
      prev = level;
    }
    assert.strictEqual(chatterLevel(CAFE_CHATTER.capPlayers), CAFE_CHATTER.maxGain);
    for (let n = CAFE_CHATTER.capPlayers + 1; n <= LOBBY_CLIENTS; n++) {
      assert.strictEqual(chatterLevel(n), CAFE_CHATTER.maxGain, `chatter at ${n} players should remain capped`);
    }
  });
});
