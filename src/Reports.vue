<script setup>
import { local } from "./locale";
import { ref, computed } from "vue";
import {
  db,
  money,
  round,
  date,
  products,
  find,
  free,
  printPage,
} from "./ledger";
import { due, exportFile } from "./operations";
import { groups } from "./catalog";
defineProps({ summary: Boolean });
const from = ref(date(-30)),
  to = ref(date()),
  kind = ref("Sales");
const inRange = (d) => d >= from.value && d <= to.value;
const sold = computed(() =>
  db.orders.filter((o) => o.paid && inRange(o.completed)),
);
const returns = computed(() =>
  db.orders.filter((o) => o.refunded && inRange(o.refunded)),
);
const costs = computed(() => db.expenses.filter((e) => inRange(e.day)));
const total = (a, k) => round(a.reduce((v, x) => v + Number(x[k]), 0));
const net = computed(() =>
  round(total(sold.value, "total") - total(returns.value, "total")),
);
const tax = computed(() =>
  round(total(sold.value, "tax") - total(returns.value, "tax")),
);
const gross = computed(() =>
  round(net.value - tax.value - total(sold.value, "cost")),
);
const ledger = computed(() => [
  ["Net receipts", net.value],
  ["Gross profit", gross.value],
  ["After expenses", gross.value - total(costs.value, "amount")],
  ["Supplier balance today", db.purchases.reduce((v, p) => v + due(p), 0)],
]);
function aggregate(rows, key, value) {
  const data = new Map();
  for (const row of rows) {
    const label = key(row);
    data.set(label, round((data.get(label) || 0) + value(row)));
  }
  return Array.from(data, ([label, amount]) => ({ label, amount })).sort(
    (a, b) => b.amount - a.amount,
  );
}
const reports = computed(() => {
  const s = sold.value,
    lines = s.flatMap((o) => o.items);
  const inventory = db.batches.map((b) => ({
    product: find(b.pid).name,
    batch: b.id,
    expiry: b.expiry,
    available: free(b),
    reserved: b.held,
    physical: b.qty,
    value: round(b.qty * b.cost),
    quarantine: !!b.blocked,
  }));
  const orders = (a) =>
    a.map((o) => ({
      invoice: o.id,
      date: o.completed,
      customer: o.customer,
      method: o.method,
      discount: o.discount,
      total: o.total,
      refund: o.refunded || "",
    }));
  return {
    "Customer growth": aggregate(
      db.customers.filter((c) => inRange(c.day)),
      (c) => c.day.slice(0, 7),
      () => 1,
    ),
    "Supplier performance": db.suppliers.map((x) => {
      const orders = db.purchases.filter(
        (p) => p.supplier === x.id && inRange(p.day),
      );
      return {
        name: x.name,
        orders: orders.length,
        received: total(orders, "received"),
        returned: total(orders, "returned"),
        ordered: total(orders, "qty"),
      };
    }),
    "Stock value": products.map((p) => ({
      name: p.name,
      available: p.stock,
      value: round(
        db.batches
          .filter((b) => b.pid === p.id)
          .reduce((sum, b) => sum + b.cost * free(b), 0),
      ),
    })),
    "Reorder forecast": products
      .filter((p) => p.active)
      .map((p) => {
        const sold = db.orders
          .filter((o) => o.paid && !o.refunded && o.completed >= date(-29))
          .reduce(
            (n, o) =>
              n +
              o.items.filter((i) => i.id === p.id).reduce((v, i) => v + i.n, 0),
            0,
          );
        return {
          name: p.name,
          available: p.stock,
          monthly: sold,
          forecast: Math.ceil((sold * 14) / 30),
          reorder: Math.max(0, p.min + Math.ceil((sold * 14) / 30) - p.stock),
        };
      }),
    Tax: s.map((o) => ({
      invoice: o.id,
      day: o.completed,
      tax: o.tax || 0,
      refund: o.refunded || "",
    })),
    Registers: db.shifts.filter((x) => inRange(x.day)),
    Sales: orders(s),
    Daily: aggregate(
      s,
      (o) => o.completed,
      (o) => o.total,
    ),
    Monthly: aggregate(
      s,
      (o) => o.completed.slice(0, 7),
      (o) => o.total,
    ),
    Channels: aggregate(
      s,
      (o) => (o.pos ? "POS" : "Online"),
      (o) => o.total,
    ),
    "P&L": ledger.value
      .slice(0, 3)
      .map(([label, amount]) => ({ label, amount: round(amount) })),
    Payments: aggregate(
      s,
      (o) => o.method,
      (o) => o.total,
    ),
    Employees: aggregate(
      s,
      (o) => o.cashier || o.actor,
      (o) => o.total,
    ),
    Customers: aggregate(
      s,
      (o) => o.customer,
      (o) => o.total,
    ),
    "Best sellers": aggregate(
      lines,
      (i) => i.name,
      (i) => i.n,
    ),
    Categories: aggregate(
      lines,
      (i) => groups[find(i.id).group][0],
      (i) => i.n * i.price,
    ),
    Inventory: inventory,
    Expiry: inventory.filter((b) => b.expiry <= date(60) && b.physical),
    "Low stock": products
      .filter((p) => p.active && p.stock <= p.min)
      .map((p) => ({
        name: p.name,
        available: p.stock,
        reorder: 2 * p.min + 1 - p.stock,
      })),
    Returns: orders(returns.value),
    Expenses: costs.value.map((e) => ({
      day: e.day,
      name: e.name,
      category: e.category,
      amount: e.amount,
    })),
    Purchases: db.purchases
      .filter((p) => inRange(p.day))
      .map((p) => ({
        id: p.id,
        product: find(p.pid).name,
        ordered: p.qty,
        received: p.received,
        paid: p.paid,
        due: due(p),
      })),
    Suppliers: db.suppliers.map((r) => ({
      name: r.name,
      balance: round(
        db.purchases
          .filter((p) => p.supplier === r.id)
          .reduce((a, p) => a + due(p), 0),
      ),
    })),
    Receivables: db.orders
      .filter((o) => !o.paid && !o.cancelled)
      .map((o) => ({ customer: o.customer, order: o.id, pending: o.total })),
  };
});
const localized = computed(() =>
  rows.value.map((r) =>
    Object.fromEntries(
      Object.entries(r).map(([k, v]) => [
        local(k),
        typeof v === "string" ? local(v) : v,
      ]),
    ),
  ),
);
const rows = computed(() => reports.value[kind.value]);
</script>
<template>
  <div class="toolbar">
    <label>{{ $l("From") }}<input type="date" v-model="from" /></label
    ><label>{{ $l("To") }}<input type="date" v-model="to" /></label>
    <select v-if="!summary" v-model="kind">
      <option :value="key" v-for="(_, key) in reports">{{ $l(key) }}</option>
    </select>
    <button @click="exportFile(kind, localized)" :disabled="!rows.length">
      {{ $l("Excel") }}</button><button
      @click="exportFile(kind, localized, true)"
      :disabled="!rows.length"
    >
      {{ $l("CSV") }}</button
    ><button @click="printPage">{{ $l("Print / PDF") }}</button>
  </div>
  <div class="metrics">
    <div v-for="[label, val] in ledger" class="tile">
      {{ $l(label) }}
      <h3>{{ money(val) }}</h3>
    </div>
  </div>
  <p>
    {{
      $l(
        "Completed sales include delivery fees. Refunds deduct receipts on the refund date. Quarantined stock has no cost recovery. Inventory, supplier balances and open orders are current snapshots.",
      )
    }}
  </p>
  <template v-if="!summary">
    <p v-if="kind === 'Reorder forecast'">
      {{
        $l(
          "Based on 30 days of sales. Forecast covers 14 days plus the reorder threshold for replenishment.",
        )
      }}
    </p>
    <h3 class="my-5">{{ $l(kind) }} · {{ $l(rows.length) }}</h3>
    <section v-if="rows[0]?.label" class="tile">
      <div v-for="r in rows.slice(0, 8)" class="row mb-4">
        {{ $l(r.label)
        }}<meter
          min="0"
          :max="Math.max(1, ...rows.map((x) => x.amount))"
          :value="r.amount"
          class="w-1/2"
        ></meter
        >{{ $l(r.amount) }}
      </div>
    </section>
    <div class="tile scroll">
      <table v-if="rows.length">
        <thead>
          <tr>
            <th v-for="(_, k) in rows[0]">{{ $l(k.toUpperCase()) }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows">
            <td v-for="v in row">{{ $l(v) }}</td>
          </tr>
        </tbody>
      </table>
      <p class="p-5" v-else>{{ $l("No matching records.") }}</p>
    </div></template
  >
</template>
<style>
@media print {
  .erp aside,
  .erp .bar,
  .erp button {
    display: none !important;
  }
  .erp {
    display: block;
  }
  .erp .scroll {
    overflow: visible;
  }
  .erp td,
  .erp th {
    padding: 4px;
    white-space: normal;
  }
}
</style>
