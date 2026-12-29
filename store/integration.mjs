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
    BOOTSTRAP_KEY:"test-bootstrap-key-123456789",
    PORT: "4298",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  await new Promise((ok, no) => {
    server.stdout.once("data", ok);
    server.once("exit", () => no(Error("startup failed")));
  });
  let cookie=''
const api=(path,opt={})=>fetch("http://127.0.0.1:4298/api/"+path,{...opt,headers:{...opt.headers,cookie}})

  const post = (cart) =>
    api("orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cart, zone: "Dhaka", total: 1 }),
    });
  assert.equal((await api("admin")).status, 401);
  if(mongo){
 const signup=async(mode,email)=>api('auth',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({mode,email,password:'local-only-sample',bootstrap:'test-bootstrap-key-123456789'})})
 cookie=(await signup('register','customer@example.test')).headers.get('set-cookie').split(';')[0]
 assert.equal((await api('admin')).status,403)
 cookie=(await signup('owner','owner@example.test')).headers.get('set-cookie').split(';')[0]
 assert.equal((await api('admin')).status,200)
 }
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
  const requestId = crypto.randomUUID();
  const attempt = (n) =>
    api("orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cart: { 1: n }, zone: "Dhaka", requestId }),
    });
  assert.equal((await attempt(2)).status, 201);
  assert.equal((await attempt(2)).status, 200);
  assert.equal((await attempt(3)).status, 409);
  assert.equal((await (await api("products")).json()).items[0].stock, 198);
  const advance = (status) =>
    api("admin/" + requestId, {
      method: "PATCH",
      headers: {
        authorization: "Bearer test",
        "content-type": "application/json",
      },
      body: JSON.stringify({ status }),
    });
  assert.equal((await advance("Packed")).status, 409);
  for (const status of ["Placed", "Packed", "Dispatched"])
    assert.equal((await advance(status)).status, 200);
  assert.equal(
    (await (await api("orders/" + requestId)).json()).status,
    "Delivered",
  );
  console.log(
    "Checkout, pricing, admin denial and stock tests passed",
    mongo ? "MongoDB" : "memory",
  );
} finally {
  server.kill();
  await mongo?.stop();
}
