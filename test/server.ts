import assert from "assert";
import { ColyseusTestServer } from "@colyseus/testing";

import appConfig from "../src/app.config.js";
import { opened } from "../src/shop.js";

/**
 * One server for every test file: a second one in the same process answers each request twice.
 * Test runs at the same time, in processes of their own, each need their own TEST_PORT.
 */
export let colyseus: ColyseusTestServer<typeof appConfig>;

before(async function () {
  this.timeout(60_000);
  await opened; // the database takes a moment to start, which isn't the first test's fault
  // what boot() does, which always takes port 2568
  await appConfig.listen(Number(process.env.TEST_PORT) || 2568);
  colyseus = new ColyseusTestServer(appConfig);
});
after(async () => colyseus.shutdown());

export async function until(what: string, check: () => unknown) {
  for (let i = 0; i < 1000; i++) {
    if (await check()) { return; }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  assert.fail(`timed out waiting until ${what}`);
}
