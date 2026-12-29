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
const catalog = () =>
  db
    ? db
        .collection("products")
        .find({}, { projection: { _id: 0 } })
        .sort({ id: 1 })
        .toArray()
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
  res.json({ items: await catalog(), demo: !db }),
);
if(db)await auth(app,db)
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
  const fee = zone === "Dhaka" ? 60 : 120;
  const order = {
    _id: requestId || randomUUID(),
    customer:req.user?._id||null, at: new Date(),
    lines,
    zone,
    fee,
    total: lines.reduce((sum, i) => sum + i.price * i.n, fee),
    status: "Placed",
  };
  const retry = (existing) => {
    if (
      existing.customer!==order.customer||existing.zone !== zone ||
      JSON.stringify(existing.lines) !== JSON.stringify(lines)
    )
      fail(409, "Checkout reference already in use");
    return res.json(existing);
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
          for (const i of lines) {
            const r = await db
              .collection("products")
              .updateOne(
                { _id: i.id, rx: false, price: i.price, stock: { $gte: i.n } },
                { $inc: { stock: -i.n } },
                { session },
              );
            if (!r.modifiedCount) fail(409, "Stock changed");
          }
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
  res.status(201).json(order);
});
app.get("/api/orders/:id",signed, async (req, res) => {
  const o = db
    ? await db.collection("orders").findOne({ _id: req.params.id })
    : orders.find((o) => o._id === req.params.id);
  if (!o||o.customer!==(req.user?._id||null)) fail(404, "Order unavailable");
  res.json(o);
});
app.use('/api/admin',testing?(req,res,next)=>req.get('authorization')==='Bearer test'?next():res.sendStatus(401):guard('Owner','Admin','Shopkeeper','Cashier','Courier','Accountant'))
app.get("/api/admin", async (req, res) =>
  res.json(
    db
      ? await db.collection("orders").find().sort({ at: -1 }).toArray()
      : orders,
  ),
);
app.patch("/api/admin/:id", async (req, res) => {
  if(!testing&&!["Owner","Admin","Shopkeeper","Courier"].includes(req.user.role))fail(403,"Forbidden");const status = req.body?.status,
    next = { Placed: "Packed", Packed: "Dispatched", Dispatched: "Delivered" }[
      status
    ];
  if (typeof next !== "string") fail(400, "Invalid stage");
  const query = { _id: req.params.id, status };
  const changed = db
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
