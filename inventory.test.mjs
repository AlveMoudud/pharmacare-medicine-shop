import { createServer } from "vite";
import assert from "node:assert/strict";
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
globalThis.window = { addEventListener: () => {} };
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
});
try {
  const { db, sell, find, advance, date, adjust, transfer } =
    await vite.ssrLoadModule("/src/ledger.js");
  assert.equal(find(14).stock, 0);
  assert.throws(() => sell({ 14: 1 }));
  assert.throws(() => sell({ 1: 201 }));
  assert.throws(() => sell({ 8: 1 }));
  assert.throws(() => sell({ 1: 2 }, { pos: true, tender: 1 }));
  assert.equal(find(1).stock, 200);
  const early = {
    pid: 1,
    id: "early",
    expiry: date(2),
    cost: 1,
    qty: 1,
    held: 0,
  };
  db.batches.push(early);
  const o = sell({ 1: 201 });
  assert.equal(o.alloc[0].batch, "early");
  assert.equal(find(1).stock, 0);
  assert.throws(() => sell({ 1: 1 }));
  assert.throws(() => adjust(early, -1, "recount"));
  advance(o, true);
  assert.equal(find(1).stock, 201);
  assert.throws(() => advance(o, true));
  const next = sell({ 1: 2 });
  for (let i = 0; i < 5; i++) advance(next);
  assert.equal(find(1).stock, 199);
  assert.equal(early.qty, 0);
  const { purchase, deliver, returnLot, settle, due, refund, importRows } =
    await vite.ssrLoadModule("/src/operations.js");
  db.suppliers.push({ id: 1, active: true });
  purchase({ supplier: 1, pid: 1, qty: 10, cost: 2 });
  const po = db.purchases[0];
  assert.throws(() => deliver(po, "Z", 4, date(100)));
  po.approved = true;
  deliver(po, "Z", 4, date(100));
  assert.equal(find(1).stock, 203);
  assert.equal(due(po), 8);
  assert.throws(() => deliver(po, "ZX", 7, date(100)));
  settle(po, 2);
  returnLot(po, db.batches.at(-1), 1);
  assert.equal(due(po), 4);
  assert.equal(find(1).stock, 202);
  refund(next, "demo");
  assert.equal(find(1).stock, 202);
  assert.throws(() => refund(next, "twice"));
  importRows([
    { sku: "Y001", name: "demo", brand: "Demo", type: "Tube", price: 100 },
  ]);
  assert.equal(find(17).stock, 0);
  const lot = db.batches.find((b) => b.id === "Z");
  transfer(lot, "Reserve", 2);
  assert.equal(find(1).stock, 200);
  transfer(db.batches.at(-1), "Main", 2);
  assert.equal(find(1).stock, 202);

  assert.equal(next.timeline.length, 6);
  assert.equal(o.timeline.at(-1).cancel, true);
  db.settings.tax = 10;
  const ticket = sell({ 1: 10 }, { discount: 2, fee: 60 });
  assert.equal(ticket.tax, 1.8);
  assert.equal(ticket.total, 79.8);
  assert.throws(() => sell({ 1: 10 }, { discount: 4 }));
  const { allowed } = await vite.ssrLoadModule("/src/operations.js");
  const { role, bengali, money } = await vite.ssrLoadModule("/src/ledger.js");
  role.value = "Cashier";
  assert.equal(allowed("reports"), false);
  db.permissions.Cashier = ["inventory"];
  assert.equal(allowed("inventory"), true);
  assert.equal(allowed("pos"), false);
  globalThis.document = { documentElement: {} };
  const { local, asciiDigits } = await vite.ssrLoadModule("/src/locale.js");
  bengali.value = true;
  assert.equal(asciiDigits("১২৩৪৫৬৭৮৯০"), "1234567890");
  assert.equal(local("Stock adjustment"), "মজুত সমন্বয়");
  assert.equal(local("B-2101"), "B-2101");
  assert.equal(local(100), "১০০");
  assert.equal(money(98), "৳৯৮");
  assert.equal(local("Napa 500mg"), find(1).bn);
  console.log("Inventory, finance, language and role scenarios passed");
} finally {
  await vite.close();
}
process.exit(0);
