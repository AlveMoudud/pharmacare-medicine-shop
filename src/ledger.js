import { reactive, watch, ref } from "vue";
import { seed } from "./catalog";
export const bengali = ref(localStorage.getItem("pc-bn") === "true");
export const money = (n) =>
  "৳" +
  Number(n).toLocaleString(bengali.value ? "bn-BD" : "en-US", {
    maximumFractionDigits: 2,
  });
export function date(offset = 0) {
  return new Date(Date.now() + 21600000 + offset * 86400000)
    .toISOString()
    .slice(0, 10);
}
const key = "pharmacare-ledger-1";
const init = () => ({
  catalog: seed.map((p) => ({
    ...p,
    sku: "PC-" + String(p.id).padStart(4, "0"),
    generic:
      ["Paracetamol", "Paracetamol + caffeine", "Omeprazole"][p.id - 1] || "",
    unit: p.id <= 3 ? "piece" : "unit",
    pack: p.id <= 3 ? 10 : 1,
    min: 10,
    rx: p.id === 8,
    active: true,
    online: true,
    rack: String.fromCharCode(65 + p.group) + "-" + p.id,
  })),
  batches: seed.map((p) => ({
    id: "B-" + (2100 + p.id),
    pid: p.id,
    qty: p.id === 12 ? 0 : p.id === 5 ? 7 : p.stock,
    cost: Math.round(p.price * 70) / 100,
    expiry: date(p.id === 14 ? -1 : p.id === 4 ? 21 : 300 + p.id * 25),
    held: 0,
  })),
  orders: [],
  log: [],
  purchases: [],
  expenses: [],
  suppliers: [],
  team: [],
  customers: [],
  scripts: [],
  settings: {
    coupon: "CARE10",
    percent: 10,
    limit: 15,
    city: 60,
    outside: 120,
  },
  seq: 1000,
});
export const db = reactive(
  JSON.parse(localStorage.getItem(key) || "null") || init(),
);
db.profile ??= {
  name: "Demo customer",
  addresses: ["Sample address · Dhaka"],
  alerts: true,
  newsletter: false,
};
db.settings.tax ??= 0;
db.settings.member ??= 0;
db.profile.city ??= true;
db.tickets ??= [];
db.permissions ??= {};
db.reminders ??= [];
db.brands ??= [...new Set(db.catalog.map((p) => p.brand))];
db.units ??= [...new Set(db.catalog.map((p) => p.unit))];
db.searches ??= [];
db.locations ??= ["Main", "Reserve"];
db.recent ??= [];
db.shifts ??= [];
export const scriptPreview = new Map();
export const role = ref("Owner");
export const warning = ref("");
watch(
  db,
  () => {
    try {
      localStorage.setItem(key, JSON.stringify(db));
    } catch {
      warning.value = "Browser storage full. Changes will not persist.";
    }
  },
  { deep: true, flush: "post" },
);
window.addEventListener("storage", (e) => {
  if (e.key === key && e.newValue) location.reload();
});
const day = ref(date());
setInterval(() => (day.value = date()), 60000);
export function audit(action, detail, actor = role.value) {
  db.log.unshift({ at: new Date().toISOString(), actor, action, detail });
}
export const batches = (id) =>
  db.batches
    .filter((b) => b.pid === id)
    .sort((a, b) => a.expiry.localeCompare(b.expiry));
export const free = (b) =>
  (b.location && b.location !== "Main") || b.expiry <= day.value || b.blocked
    ? 0
    : b.qty - b.held;
export const available = (id) => batches(id).reduce((n, b) => n + free(b), 0);
export const products = db.catalog;
export function link(p) {
  Object.defineProperty(p, "stock", {
    configurable: true,
    enumerable: false,
    get: () => available(p.id),
  });
}
products.forEach(link);
for (const p of products.slice(0, 3))
  if (["নাপা ৫০০", "সেকলো ২০"].includes(p.bn)) p.bn = seed[p.id - 1].bn;
export const find = (id) => products.find((p) => p.id === id);
export const search = (p, q) =>
  [p.name, p.bn, p.brand, p.generic, p.sku, p.barcode, p.rack, p.type]
    .join(" ")
    .toLowerCase()
    .includes(q.toLowerCase().trim());
export function check(ok, text) {
  if (!ok) throw Error(text);
}
export const stages = [
  "Placed",
  "Confirmed",
  "Processing",
  "Packed",
  "Out for delivery",
  "Delivered",
];
export const closed = (o) => o.cancelled || o.stage === 5;
export const round = (n) => Math.round(n * 100) / 100;
export function transfer(b, target, n) {
  check(
    db.locations.includes(target) &&
      target !== (b.location || "Main") &&
      Number.isInteger(n) &&
      n > 0 &&
      n <= b.qty - b.held &&
      !b.blocked &&
      b.expiry > date(),
    "Select a different location and valid available units",
  );
  b.qty -= n;
  db.batches.push({
    ...b,
    id: "TR-" + ++db.seq + "-" + (b.source || b.id),
    source: b.source || b.id,
    qty: n,
    held: 0,
    location: target,
    po: null,
  });
  audit("Stock transfer", b.id + " × " + n + " → " + target);
}
export const taxOn = (base) =>
  round((Math.max(0, base) * db.settings.tax) / 100);
export function sell(
  cart,
  {
    pos = false,
    discount = 0,
    fee = 0,
    method = "Cash on delivery",
    customer = "Guest",
    script = null,
    address = "",
    tender,
  } = {},
) {
  const items = [],
    alloc = [],
    approvals = [];
  let gross = 0,
    cost = 0;
  for (const [id, n] of Object.entries(cart)) {
    if (n === 0) continue;
    const p = find(+id);
    check(
      p?.active &&
        (pos || p.online) &&
        Number.isInteger(n) &&
        n > 0 &&
        n <= available(p.id),
      "Check availability: " + (p?.name || id),
    );
    if (p.rx) {
      const approval = db.scripts.find(
        (x) =>
          x.pid === p.id &&
          x.state === "Approved" &&
          !x.used &&
          n <= x.qty &&
          x.day === date(),
      );
      check(approval, "Approved demo prescription required for " + p.name);
      approvals.push(approval);
    }
    items.push({ id: p.id, name: p.name, n, price: p.price });
    gross += n * p.price;
    let left = n;
    for (const b of batches(p.id)) {
      const take = Math.min(left, free(b));
      if (take > 0) {
        alloc.push({ batch: b.id, n: take });
        cost += take * b.cost;
        left -= take;
      }
      if (!left) break;
    }
    check(!left, "Insufficient stock");
  }
  check(
    items.length &&
      discount >= 0 &&
      discount <= round((gross * db.settings.limit) / 100),
    "Check cart and discount limit",
  );
  const tax = taxOn(gross - discount);
  const total = round(gross - discount + fee + tax);
  if (tender != null) check(Number(tender) >= total, "Insufficient cash");
  check(
    typeof discount === "number" &&
      Number.isFinite(total) &&
      total >= 0 &&
      Number.isFinite(discount) &&
      fee >= 0,
    "Invalid price or fee",
  );
  const order = {
    id: ++db.seq,
    day: date(),
    items,
    alloc,
    method,
    customer,
    address,
    pos,
    discount,
    fee,
    total,
    tax,
    cost: round(cost),
    stage: pos ? 5 : 0,
    paid: pos,
    actor: pos ? role.value : "Customer",
    change: tender ? round(tender - total) : 0,
    completed: pos ? date() : null,
  };
  for (const a of alloc) {
    const b = db.batches.find((b) => b.id === a.batch);
    if (pos) b.qty -= a.n;
    else b.held += a.n;
  }
  for (const approval of approvals) approval.used = order.id;
  order.timeline = [{ stage: order.stage, at: Date.now() }];
  db.orders.unshift(order);
  audit(
    pos ? "POS sale" : "Stock reserved",
    "#" + order.id + " · " + alloc.map((a) => a.batch + " × " + a.n).join(", "),
    order.actor,
  );
  return order;
}
export function advance(o, cancel = false) {
  check(!closed(o), "Order already closed");
  const rows = o.alloc.map((a) => [
    db.batches.find((b) => b.id === a.batch),
    a.n,
  ]);
  if (!cancel)
    check(
      o.items.every((i) => find(i.id).active) &&
        rows.every(
          ([b, n]) =>
            b.expiry > date() && !b.blocked && b.held >= n && b.qty >= n,
        ),
      "Batch unavailable. Cancel and rebook.",
    );
  if (cancel || o.stage === 4)
    for (const [b, n] of rows) {
      b.held -= n;
      if (!cancel) b.qty -= n;
    }
  if (cancel) o.cancelled = true;
  else if (++o.stage === 5) {
    o.paid = true;
    o.completed = date();
  }
  (o.timeline ??= []).push({ stage: o.stage, cancel, at: Date.now() });
  audit(
    cancel ? "Cancelled" : stages[o.stage],
    "#" + o.id,
    globalThis.location?.hash.includes("/admin") ? role.value : "Customer",
  );
}
export function adjust(b, delta, reason) {
  check(
    Number.isInteger(delta) &&
      delta !== 0 &&
      b.qty + delta >= b.held &&
      reason.trim(),
    "Enter whole units and a reason. Reserved stock is protected.",
  );
  b.qty += delta;
  audit(
    "Stock adjustment",
    b.id + " " + (delta > 0 ? "+" : "") + delta + " · " + reason,
  );
}
export const printPage = () => window.print();
