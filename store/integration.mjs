import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const mongo = process.argv.includes("--memory")
  ? null
  : await MongoMemoryReplSet.create({ replSet: { count: 1 } });
const server = spawn(process.execPath, ["server.js"], {
  env: {
    ...process.env,
    NODE_ENV: "test",
    MONGODB_URI: mongo?.getUri("shop") || "",
    ADMIN_KEY: "test",
    PORT: "4298",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  await new Promise((ok, no) => {
    server.stdout.once("data", ok);
    server.once("exit", () => no(Error("startup failed")));
  });
  const api = (path, opt) => fetch("http://127.0.0.1:4298/api/" + path, opt);
  const post = (cart) =>
    api("orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cart, zone: "Dhaka", total: 1 }),
    });
  assert.equal((await api("admin")).status, 401);
  assert.equal((await post({ 8: 1 })).status, 400);
  assert.equal((await post({ 1: -1 })).status, 400);
  const responses = await Promise.all([post({ 9: 24 }), post({ 9: 24 })]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
  const o = await responses.find((r) => r.ok).json();
  assert.equal(o.total, 24 * 320 + 60);
  assert.equal((await post({ 1: 1, 9: 1 })).status, 409);
  const { items } = await (await api("products")).json();
  assert.equal(items[8].stock, 0);
  assert.equal(items[0].stock, 200);
  console.log(
    "Checkout, pricing, admin denial and stock tests passed",
    mongo ? "MongoDB" : "memory",
  );
} finally {
  server.kill();
  await mongo?.stop();
}
