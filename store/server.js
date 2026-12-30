import {erp,stock,debit,round} from './erp.js';
import {auth,guard} from './auth.js';
﻿import express from "express";
import { MongoClient } from "mongodb";
import { randomUUID } from "node:crypto";
import { seed } from "./catalog.js";
const app = express(),
  uri = process.env.MONGODB_URI;
const client = uri ? await new MongoClient(uri).connect() : null;
const db = client?.db();
let items = seed.map((p) => ({ ...p, rx: p.id === 8 })),
  orders = [];
if (db)
  for (const p of items)
    await db
      .collection("products")
      .updateOne({ _id: p.id }, { $setOnInsert: p }, { upsert: true });
const config=async()=>db?(await db.collection("records").findOne({type:"settings"},{sort:{at:-1},projection:{actor:0}}))||{}:{}; const catalog = async () =>
  db
    ? (await db
        .collection("products")
        .find({}, { projection: { _id: 0 } })
        .sort({ id: 1 })
        .toArray()).filter(p=>!p.archived).map(p=>{const {lots, ...publicFields}=p;return {...publicFields,stock:stock(p)}})
    : items;
const fail = (status, message) => {
  throw Object.assign(Error(message), { status });
};
app.use(express.json({ limit: "8kb" }));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.get("/api/products", async (req, res) =>
  res.json({ items: await catalog(), demo: !db,settings:await config() }),
);
if(db){await auth(app,db);erp(app,db,client)}
else if(process.env.NODE_ENV!=='test'||process.env.VERCEL)app.use('/api',(req,res)=>res.status(503).json({error:'Catalog preview only. Database not connected.'}))
const testing=!db&&process.env.NODE_ENV==='test'
const signed=testing?(req,res,next)=>next():guard()
app.post("/api/orders",signed, async (req, res) => {
  const { cart, zone, requestId } = req.body || {};
  if (!cart || !["Dhaka", "Outside Dhaka"].includes(zone))
    fail(400, "Invalid checkout");
  if (
    requestId !== undefined &&
    (typeof requestId !== "string" ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
        requestId,
      ))
  )
    fail(400, "Invalid checkout reference");
  const products = await catalog();
  const lines = Object.entries(cart).map(([id, n]) => {
    const p = products.find((x) => String(x.id) === id);
    if (!p || p.rx || !Number.isInteger(n) || n < 1 || n > 99)
      fail(400, "Invalid product or quantity");
    return { id: p.id, name: p.name, n, price: p.price };
  });
  if (!lines.length) fail(400, "Empty cart");
const pos=req.body.pos===true
if(pos&&!['Cashier','Shopkeeper','Admin','Owner'].includes(req.user?.role))fail(403,'Forbidden')
const settings=await config()
const fee=pos?0:zone==='Dhaka'?settings.city??60:settings.outside??120
const gross=lines.reduce((sum,i)=>sum+i.price*i.n,0)
if(req.body.coupon&&req.body.coupon!==settings.coupon)fail(400,'Invalid coupon')
const discount=req.body.coupon?round(gross*settings.percent/100):0,tax=round((gross-discount)*(settings.tax||0)/100)
const total=round(gross-discount+tax+fee)
if(pos&&(!Number.isFinite(req.body.tender)||req.body.tender<total))fail(400,'Insufficient cash')
const clean=o=>({...o,lines:o.lines.map(({batches,...line})=>line)})

  const order = {
    _id: requestId || randomUUID(),
    customer:req.user?._id||null, at: new Date(),
    lines,
    zone,
    fee,
    total,discount,tax,pos,change:pos?round(req.body.tender-total):0,
    status:pos?"Delivered":"Placed",
  };
  const retry = (existing) => {
    if (
      existing.customer!==order.customer||existing.zone !== zone ||
      existing.pos!==pos||JSON.stringify(clean(existing).lines)!==JSON.stringify(clean(order).lines)
    )
      fail(409, "Checkout reference already in use");
    return res.json(clean(existing));
  };
  try {
    if (db)
      await client.withSession((session) =>
        session.withTransaction(async () => {
          if (
            requestId &&
            (await db
              .collection("orders")
              .findOne({ _id: requestId }, { session }))
          )
            fail(409, "Already submitted");
          for(const i of lines)await debit(db,session,i);
          await db.collection("orders").insertOne(order, { session });
        }),
      );
    else {
      const existing = orders.find((o) => o._id === requestId);
      if (existing) return retry(existing);
      for (const i of lines)
        if (items[i.id - 1].stock < i.n) fail(409, "Stock changed");
      for (const i of lines) items[i.id - 1].stock -= i.n;
      orders.unshift(order);
    }
  } catch (e) {
    if (db && requestId) {
      const existing = await db
        .collection("orders")
        .findOne({ _id: requestId });
      if (existing) return retry(existing);
    }
    throw e;
  }
  res.status(201).json(clean(order));
});
app.get("/api/orders/:id",signed, async (req, res) => {
  const o = db
    ? await db.collection("orders").findOne({ _id: req.params.id },{projection:{"lines.batches":0}})
    : orders.find((o) => o._id === req.params.id);
  if (!o||o.customer!==(req.user?._id||null)) fail(404, "Order unavailable");
  res.json(o);
});
app.use('/api/admin',testing?(req,res,next)=>req.get('authorization')==='Bearer test'?next():res.sendStatus(401):guard('Owner','Admin','Shopkeeper','Cashier','Courier','Accountant','Pharmacist'))
app.get("/api/admin", async (req, res) =>
  res.json(
    db
      ? await db.collection("orders").find(req.user.role==="Courier"?{driver:req.user._id}:["Cashier","Pharmacist"].includes(req.user.role)?{customer:req.user._id}:{},{projection:{"lines.batches":0}}).sort({ at: -1 }).toArray()
      : orders,
  ),
);
app.patch("/api/admin/:id", async (req, res) => {
  if(!testing&&!["Owner","Admin","Shopkeeper","Courier"].includes(req.user.role))fail(403,"Forbidden");const status = req.body?.status,
    next = { Placed: "Packed", Packed: "Dispatched", Dispatched: "Delivered" }[
      status
    ];
  if (typeof status !== "string" || typeof next !== "string") fail(400, "Invalid stage");
  const query = { _id: req.params.id, status };
  if(req.user?.role==="Courier"){if(status!=="Dispatched") fail(403,"Forbidden");query.driver=req.user._id}const changed = db
    ? (
        await db
          .collection("orders")
          .updateOne(query, { $set: { status: next } })
      ).modifiedCount
    : orders.find((o) => o._id === query._id && o.status === status);
  if (!changed) fail(409, "Refresh orders");
  if (!db) changed.status = next;
  res.json({ status: next });
});
app.use(express.static("dist"));
app.use((err, req, res, next) =>
  res
    .status(err.status || 500)
    .json({ error: err.status ? err.message : "Service unavailable" }),
);
export default app; if(!process.env.VERCEL)app.listen(process.env.PORT || 4200, "127.0.0.1", () =>
  console.log("PharmaCare local server ready"),
);
