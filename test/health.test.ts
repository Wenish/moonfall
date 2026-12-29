import assert from "assert";
import type { AddressInfo } from "node:net";
import express from "express";
import { addHealth } from "../src/health.js";
import { keepTrying } from "../src/shop.js";
import { until } from "./server.js";

const main = `http://localhost:${Number(process.env.TEST_PORT) || 2568}`;

describe("health", () => {
  /** A server of its own whose database is `ping`. */
  async function ask(ping: () => Promise<unknown>, job: (get: (path: string) => Promise<{ code: number; body: any }>) => Promise<void>) {
    const app = express();
    addHealth(app, ping, 50);
    const server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    const { port } = server.address() as AddressInfo;
    try {
      await job(async (path) => { const res = await fetch(`http://localhost:${port}${path}`); return { code: res.status, body: await res.json() }; });
    } finally { server.close(); }
  }

  it("asks the real database, and says that nothing is saved when it's in memory", async () => {
    const res = await fetch(`${main}/health`), body = await res.json() as any;
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.headers.get("cache-control"), "no-store");
    assert.ok(Number.isInteger(body.info.database.responseTime));
    const { responseTime, ...database } = body.details.database;
    assert.deepStrictEqual([body.status, body.error, database], ["ok", {}, { status: "up", saves: false }]);
    await until("the server is ready", async () => (await fetch(`${main}/health/live`)).status === 200);
  });

  it("says 503 when the database is away or hangs, without telling why, and doesn't get the server restarted", async () => {
    for (const ping of [() => Promise.reject(new Error("secret-host refused")), () => new Promise(() => {})]) {
      await ask(ping, async (get) => {
        const { code, body } = await get("/health");
        assert.deepStrictEqual([code, body.status, body.info, body.error.database.status], [503, "error", {}, "down"]);
        assert.ok(!JSON.stringify(body).includes("secret"));
        assert.deepStrictEqual(await get("/health/live"), { code: 200, body: { status: "ok" } });
      });
    }
  });

  it("asks the database once however many want to know, and never for the host", async () => {
    let asked = 0;
    await ask(async () => { asked++; }, async (get) => {
      await get("/health/live");
      assert.strictEqual(asked, 0);
      await Promise.all(Array.from({ length: 20 }, () => get("/health")));
      assert.strictEqual(asked, 1);
    });
  });

  it("says which commit runs without asking the database", async () => {
    const before = process.env.RAILWAY_GIT_COMMIT_SHA;
    let asked = 0;
    try {
      await ask(async () => { asked++; }, async (get) => {
        delete process.env.RAILWAY_GIT_COMMIT_SHA;
        assert.deepStrictEqual(await get("/health/version"), { code: 200, body: { commit: "" } });
        process.env.RAILWAY_GIT_COMMIT_SHA = "abc123";
        assert.deepStrictEqual(await get("/health/version"), { code: 200, body: { commit: "abc123" } });
      });
    } finally {
      if (before === undefined) { delete process.env.RAILWAY_GIT_COMMIT_SHA; } else { process.env.RAILWAY_GIT_COMMIT_SHA = before; }
    }
    assert.strictEqual(asked, 0);
  });

  it("starts by itself once the database is back", async () => {
    let tries = 0;
    await keepTrying(async () => { if (++tries < 3) { throw new Error("away"); } }, 1);
    assert.strictEqual(tries, 3);
  });
});
