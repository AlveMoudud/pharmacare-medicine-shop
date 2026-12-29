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
 if(mongo){
 const action=async(type,data,status=200)=>{
 const r=await api('erp/'+type,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)})
 assert.equal(r.status,status,type+' '+await r.text())
 }
 const snapshot=async()=> (await api('erp')).json()
 await action('supplier',{name:'Example',contact:'Example'})
 const supplier=(await snapshot()).rows.find(r=>r.type==='supplier')._id
 await action('purchase',{supplier,pid:9,qty:10,cost:2})
 const po=(await snapshot()).rows.find(r=>r.type==='purchase')._id
 await action('receive',{po,qty:5,code:'A',expiry:'2090-01-01'})
 await action('receive',{po,qty:6,code:'B',expiry:'2090-01-01'},400)
 await action('payment',{po,amount:11},400)
 await action('payment',{po,amount:5})
 await action('transfer',{pid:9,qty:1,code:'A',site:'Reserve',reason:'test'})
 await action('adjust',{pid:9,qty:1,code:'A',reason:'test'})
 assert.equal((await snapshot()).catalog.find(p=>p.id===9).stock,3)
 await action('expense',{amount:2,reason:'Test'})
 await action('settings',{city:60,outside:120,coupon:'TEST',tax:5,percent:10})
 const sale=await api('orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({pos:true,tender:500,zone:'Dhaka',cart:{9:1}})})
 assert.equal(sale.status,201)
 const ticket=await sale.json()
 assert.equal(ticket.change,164)
 await action('reconcile',{id:ticket._id})
 await action('refund',{id:ticket._id,reason:'sample'})
 await action('refund',{id:ticket._id,reason:'twice'},400)
 await action('review',{id:'example'},403)
 assert.equal((await snapshot()).catalog.find(p=>p.id===9).stock,2)
 console.log('ERP checks passed')
 }
 console.log(
    "Checkout, pricing, admin denial and stock tests passed",
    mongo ? "MongoDB" : "memory",
  );
} finally {
  server.kill();
  await mongo?.stop();
}
