<script setup>
import { computed, ref } from "vue";
import {
  db,
  products,
  money,
  date,
  round,
  closed,
  stages,
  find,
} from "./ledger";
import { bengali, local } from "./locale";
import { groups } from "./catalog";
import { due } from "./operations";
import {
  Wallet,
  ShoppingBag,
  Boxes,
  Users,
  ArrowUpRight,
  ArrowRight,
  PackageX,
  CalendarClock,
  FileCheck2,
  Truck,
  CalendarDays,
  ChevronRight,
  Store,
  ShoppingCart,
} from "lucide-vue-next";
const t = (en, bn) => (bengali.value ? bn : en);
const period = ref(7),
  mode = ref("sales"),
  hover = ref(null),
  segment = ref("Categories");
const format = (d) =>
  new Date(d + "T12:00Z").toLocaleDateString(t("en-GB", "bn-BD"), {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
const active = computed(() => products.filter((p) => p.active));
const empty = computed(() => active.value.filter((p) => !p.stock));
const low = computed(() =>
  active.value.filter((p) => p.stock && p.stock <= p.min),
);
const expiry = computed(() =>
  db.batches.filter((b) => b.qty && b.expiry <= date(60)),
);
const queue = computed(() => db.orders.filter((o) => !closed(o)));
const paid = computed(() => db.orders.filter((o) => o.paid));
const sum = (rows, key) =>
  round(rows.reduce((a, b) => a + Number(b[key] || 0), 0));
const range = computed(() =>
  Array.from({ length: period.value }, (_, i) => {
    const day = date(i + 1 - period.value),
      completed = paid.value.filter((o) => o.completed === day),
      sales = round(
        sum(completed, "total") -
          sum(
            paid.value.filter((o) => o.refunded === day),
            "total",
          ),
      );
    return {
      day,
      sales,
      profit: round(
        sales -
          sum(completed, "tax") +
          sum(
            paid.value.filter((o) => o.refunded === day),
            "tax",
          ) -
          sum(completed, "cost") -
          sum(
            db.expenses.filter((e) => e.day === day),
            "amount",
          ),
      ),
    };
  }),
);
const today = computed(() => range.value.at(-1));
const metrics = computed(() => [
  [
    Wallet,
    "Sales today",
    money(today.value.sales),
    t("Month to date", "চলতি মাস") +
      " · " +
      money(
        round(
          sum(
            paid.value.filter((o) =>
              o.completed.startsWith(date().slice(0, 7)),
            ),
            "total",
          ) -
            sum(
              paid.value.filter((o) =>
                o.refunded?.startsWith(date().slice(0, 7)),
              ),
              "total",
            ),
        ),
      ),
    "reports",
  ],
  [
    ShoppingBag,
    "Open orders",
    queue.value.length,
    t("Online orders", "অনলাইন অর্ডার") +
      " · " +
      db.orders.filter((o) => !o.pos).length,
    "orders",
  ],
  [
    Boxes,
    "Inventory",
    active.value.length,
    t("Available", "পাওয়া যাচ্ছে") +
      " · " +
      (active.value.length - empty.value.length),
    "inventory",
  ],
  [
    Users,
    "Customers",
    db.customers.filter((c) => c.active).length,
    t("Employees", "কর্মী") + " · " + db.team.filter((e) => e.active).length,
    "customers",
  ],
]);
const health = computed(() => [
  [
    t("Healthy", "পর্যাপ্ত"),
    active.value.length - low.value.length - empty.value.length,
    "#0e9480",
    "Healthy",
  ],
  ["Low stock", low.value.length, "#efb354", "Low"],
  ["Out of stock", empty.value.length, "#e47871", "Out of stock"],
]);
const ring = computed(() => {
  let x = 0;
  return active.value.length
    ? "conic-gradient(" +
        health.value
          .map(([, n, color]) => {
            const start = x;
            x += (100 * n) / active.value.length;
            return color + " " + start + "% " + x + "%";
          })
          .join(",") +
        ")"
    : "#eee";
});
const tasks = computed(() => [
  [
    PackageX,
    t("Replenish stock", "মজুত পূরণ"),
    empty.value.length + low.value.length,
    "inventory?filter=Low",
  ],
  [
    CalendarClock,
    t("Expiry within 60 days or past", "মেয়াদ শেষ বা বাকি ৬০ দিন"),
    expiry.value.length,
    "batches?expiry=1",
  ],
  [
    FileCheck2,
    t("Pending prescriptions", "যাচাই বাকি"),
    db.scripts.filter((x) => x.state === "Pending").length,
    "scripts",
  ],
  [
    Truck,
    t("Supplier dues", "সরবরাহকারীর বকেয়া"),
    money(db.purchases.reduce((a, p) => a + Math.max(0, due(p)), 0)),
    "purchases",
  ],
]);
const sample = ref(!db.orders.length && !db.expenses.length);
const values = computed(() =>
  range.value.map((d, i) =>
    sample.value
      ? Math.round(
          (mode.value === "sales" ? 3200 : 710) *
            (1 +
              Math.sin(i * 1.62) * 0.23 +
              Math.cos(i * 2.5) * 0.15 +
              i / period.value),
        )
      : d[mode.value],
  ),
);
const max = computed(() => Math.max(...values.value, 1));
const min = computed(() => Math.min(...values.value, 0));
const y = (v) => 170 - (150 * (v - min.value)) / (max.value - min.value);
const pts = computed(() =>
  values.value.map((v, i) => [(i * 540) / (period.value - 1), y(v)]),
);
const line = computed(() =>
  pts.value
    .map(([x, y], i) => (i ? "L" + x + " " + y : "M" + x + " " + y))
    .join(" "),
);
const breakdown = computed(() => {
  const map = new Map();
  const add = (k, n) => map.set(k, (map.get(k) || 0) + n);
  for (const o of paid.value.filter((o) => o.completed >= range.value[0].day)) {
    if (segment.value === "Categories" || segment.value === "Best sellers")
      for (const i of o.items)
        add(
          segment.value === "Categories" ? groups[find(i.id).group][0] : i.name,
          i.n * i.price,
        );
    else
      add(
        segment.value === "Payments"
          ? o.method
          : segment.value === "Employees"
            ? o.cashier || o.actor
            : o.pos
              ? "POS"
              : "Online",
        o.total,
      );
  }
  return [...map].sort((a, b) => b[1] - a[1]).slice(0, 5);
});
</script>
<template>
  <div class="overview">
    <div class="kpis">
      <RouterLink
        v-for="[icon, label, value, note, link] in metrics"
        :key="label"
        :to="'/admin/' + link"
        class="stat"
      >
        <div class="row">
          <i><component :is="icon" /></i>{{ $l(label)
          }}<ArrowUpRight class="ml-auto" />
        </div>
        <h2>{{ $l(value) }}</h2>
        <small>{{ $l(note) }}</small></RouterLink
      >
    </div>
    <div class="panes">
      <section class="sheet">
        <div class="row">
          <h3>{{ t("Financial overview", "আর্থিক সারসংক্ষেপ") }}</h3>
          <div class="period">
            <CalendarDays /><select
              v-model="period"
              @change="hover = null"
              :aria-label="t('Date range', 'সময়সীমা')"
            >
              <option v-for="n in [7, 14, 30]" :value="n">
                {{ t("Last " + n + " days", "গত " + local(n) + " দিন") }}
              </option>
            </select>
          </div>
        </div>
        <div class="row mt-4">
          <div class="tabs">
            <button
              v-for="k in ['sales', 'profit']"
              :aria-pressed="mode === k"
              @click="mode = k"
            >
              {{
                k === "sales"
                  ? t("Net receipts", "নিট প্রাপ্তি")
                  : t("Profit", "লাভ")
              }}
            </button>
          </div>
          <label class="sample"
            ><input type="checkbox" v-model="sample" />
            {{ t("Sample chart", "নমুনা চার্ট") }}</label
          >
        </div>
        <div class="row mt-4">
          <b>{{
            money(
              hover == null ? values.reduce((a, b) => a + b, 0) : values[hover],
            )
          }}</b
          ><small
            >{{ sample ? t("Illustrative only · ", "শুধু উদাহরণ · ") : ""
            }}{{
              hover == null
                ? format(range[0].day) + " – " + format(today.day)
                : format(range[hover].day)
            }}</small
          >
        </div>
        <div class="plot" @mouseleave="hover = null">
          <svg
            viewBox="0 0 540 184"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="wash" x1="0" x2="0" y1="0" y2="1">
                <stop stop-color="#12a18d" stop-opacity=".26" />
                <stop offset="1" stop-color="#12a18d" stop-opacity=".01" />
              </linearGradient>
            </defs>
            <path
              v-for="y0 in [20, 70, 120, 170]"
              :d="'M0 ' + y0 + 'H540'"
              stroke="#dde8e6"
              stroke-dasharray="4 4"
            />
            <path
              :d="line + ' L540 ' + y(0) + ' L0 ' + y(0) + ' Z'"
              fill="url(#wash)"
              stroke="none"
            />
            <path
              :d="line"
              stroke="#008774"
              fill="none"
              stroke-width="3"
              stroke-linejoin="round"
            />
            <circle
              v-for="([x, h], i) in pts"
              :cx="x"
              :cy="h"
              :r="hover === i ? 6 : period === 7 ? 4 : 2"
              stroke="#008774"
              fill="white"
              stroke-width="2"
            />
          </svg>
          <button
            v-for="(d, i) in range"
            :aria-label="format(d.day) + ' ' + money(values[i])"
            :style="{
              left: (100 * i) / (period - 1) + '%',
              width: 100 / period + '%',
            }"
            @focus="hover = i"
            @blur="hover = null"
            @click="hover = i"
            @mouseenter="hover = i"
          ></button>
        </div>
        <div class="row axis">
          <small
            v-for="d in range.filter(
              (d, i) =>
                i === period - 1 ||
                (i % Math.ceil(period / 5) === 0 && i < period - 2),
            )"
            >{{ format(d.day) }}</small
          >
        </div>
      </section>
      <section class="sheet">
        <div class="row">
          <h3>{{ t("Stock health", "মজুতের অবস্থা") }}</h3>
          <RouterLink to="/admin/inventory" :aria-label="$l('Inventory')"
            ><ArrowUpRight
          /></RouterLink>
        </div>
        <div class="ring" :style="{ background: ring }">
          <div>
            <b>{{ $l(active.length) }}</b
            ><small>{{ t("Products", "পণ্য") }}</small>
          </div>
        </div>
        <RouterLink
          v-for="[label, n, color, filter] in health"
          class="row legend"
          :to="{ path: '/admin/inventory', query: { filter } }"
          ><i :style="{ background: color }"></i>{{ $l(label)
          }}<span class="ml-auto">{{ $l(n) }}</span
          ><ChevronRight
        /></RouterLink>
      </section>
      <section class="sheet">
        <div class="row">
          <h3>{{ t("Recent transactions", "সাম্প্রতিক লেনদেন") }}</h3>
          <RouterLink to="/admin/orders"
            >{{ t("View all", "সব দেখুন") }} <ArrowRight
          /></RouterLink>
        </div>
        <div v-if="!db.orders.length" class="quick">
          <p>
            {{
              t(
                "No transactions yet. Start with a counter sale or a stock receipt.",
                "এখনো লেনদেন হয়নি। বিক্রয় করুন বা মজুত গ্রহণ করুন।",
              )
            }}
          </p>
          <div class="flex flex-wrap gap-3">
            <RouterLink to="/admin/pos" class="outline"
              ><Store />{{ $l("New sale") }}</RouterLink
            ><RouterLink to="/admin/batches" class="outline"
              ><Boxes />{{ $l("Receive stock") }}</RouterLink
            >
          </div>
        </div>
        <RouterLink
          v-for="o in db.orders.slice(0, 4)"
          class="row task"
          to="/admin/orders"
          ><i><component :is="o.pos ? Store : ShoppingCart" /></i>#{{ $l(o.id)
          }}<small>{{
            $l(
              o.refunded
                ? "Refunded"
                : o.cancelled
                  ? "Cancelled"
                  : stages[o.stage],
            )
          }}</small
          ><span class="ml-auto">{{ money(o.total) }}</span></RouterLink
        >
      </section>
      <section class="sheet">
        <h3>{{ t("Action center", "করণীয়") }}</h3>
        <RouterLink
          v-for="[icon, label, n, id] in tasks"
          class="row task"
          :to="'/admin/' + id"
          ><i><component :is="icon" /></i>{{ label
          }}<span class="ml-auto">{{ $l(n) }}</span></RouterLink
        >
      </section>
      <section class="sheet">
        <div class="row">
          <h3>{{ t("Sales breakdown", "বিক্রয় বিশ্লেষণ") }}</h3>
          <select v-model="segment" :aria-label="t('Group by', 'গ্রুপ')">
            <option
              v-for="x in [
                'Categories',
                'Best sellers',
                'Payments',
                'Employees',
                'Channels',
              ]"
              :value="x"
            >
              {{ $l(x) }}
            </option>
          </select>
        </div>
        <p>
          {{ format(range[0].day) }} – {{ format(today.day) }} ·
          {{ t("Completed sales before returns", "ফেরতের আগের সম্পন্ন বিক্রয়") }}
        </p>
        <div v-for="[name, value] in breakdown" class="mt-4">
          <div class="row">
            {{ $l(name) }}<b>{{ money(value) }}</b>
          </div>
          <progress :value="value" :max="breakdown[0][1] || 1" />
        </div>
        <p v-if="!breakdown.length" class="quick">
          {{ $l("Completed orders will appear here.") }}
        </p>
      </section>
      <section class="sheet">
        <div class="row">
          <h3>{{ $l("Recent activity") }}</h3>
          <RouterLink to="/admin/activity">{{ $l("View log →") }}</RouterLink>
        </div>
        <p v-if="!db.log.length" class="quick">
          {{ $l("Start a sale or receive stock to see activity here.") }}
        </p>
        <p v-for="l in db.log.slice(0, 4)" class="line">
          {{ $l(l.action) }} · {{ $l(l.detail) }}
        </p>
      </section>
    </div>
  </div>
</template>
<style scoped>
.kpis,
.panes {
  display: grid;
  gap: 18px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin-bottom: 18px;
}
.panes {
  grid-template-columns: minmax(0, 1.9fr) minmax(300px, 1fr);
}
.sheet,
.stat {
  display: block;
  background: white;
  border-radius: 19px;
  border: 1px solid #e2eae9;
  box-shadow: 0 5px 12px #152f3704;
  padding: 22px;
  min-width: 0;
}
.stat {
  position: relative;
  overflow: hidden;
  padding: 19px;
  font-size: 13px;
}
.stat:hover,
.task:hover {
  transform: translateY(-2px);
  border-color: #9ad3c8;
}
.stat:first-child {
  background: linear-gradient(115deg, #075c52, #008575);
  color: white;
  border: 0;
}
.stat:first-child:after {
  content: "";
  position: absolute;
  right: -85px;
  bottom: -112px;
  width: 200px;
  height: 200px;
  border: 1px solid #ffffff26;
  border-radius: 50%;
  box-shadow:
    0 0 0 20px #ffffff0b,
    0 0 0 44px #ffffff08;
}
.stat:first-child small {
  color: #d0f8eb;
}
.overview .row {
  gap: 9px;
  flex-wrap: wrap;
}
.stat i,
.task i {
  display: grid;
  place-items: center;
  width: 35px;
  height: 35px;
  border-radius: 11px;
  background: #e1f4f0;
  color: #087969;
}
.stat:first-child i {
  color: white;
  background: #ffffff25;
}
.stat:nth-child(2) i {
  color: #5860c3;
  background: #f0efff;
}
.stat:nth-child(3) i,
.task:nth-child(2) i {
  color: #bc7122;
  background: #fff2db;
}
.stat h2 {
  margin: 12px 0 4px;
  font-size: 30px;
  font-variant-numeric: tabular-nums;
}
.sheet h3 {
  font-size: 17px;
  letter-spacing: -0.03em;
}
.sheet a {
  font-size: 13px;
  color: #096c61;
}
.overview .period {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #456363;
  font-size: 12px;
}
.period select {
  border: none;
  padding: 4px;
}
.tabs {
  display: flex;
  background: #f0f5f5;
  border-radius: 10px;
  padding: 4px;
}
.tabs button {
  padding: 7px 12px;
  font-size: 12px;
  border-radius: 8px;
}
.tabs [aria-pressed="true"] {
  background: white;
  box-shadow: 0 2px 4px #03272213;
}
.erp label.sample {
  display: flex;
  gap: 7px;
  align-items: center;
  text-transform: none;
  font-size: 12px;
  margin: 0;
  accent-color: #008774;
}
.plot {
  position: relative;
  margin: 8px 6px 0;
}
.plot svg {
  width: 100%;
  height: 166px;
  overflow: visible;
}
.plot button {
  position: absolute;
  top: 0;
  bottom: 0;
  transform: translateX(-50%);
  max-width: 36px;
}
.ring {
  display: grid;
  width: 158px;
  height: 158px;
  border-radius: 50%;
  margin: 20px auto;
  place-items: center;
}
.ring div {
  background: white;
  width: 126px;
  height: 126px;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.ring b {
  font-size: 30px;
}
.sheet .legend,
.sheet .task {
  color: #364e53;
  padding: 9px 0;
}
.legend i {
  width: 9px;
  height: 9px;
  border-radius: 4px;
}
.legend svg {
  width: 14px;
  color: #96aaa7;
}
.sheet .task {
  border-bottom: 1px solid #edf2f1;
}
.task:last-child {
  border: none;
}
.task i {
  width: 29px;
  height: 29px;
  border-radius: 8px;
}
.task svg {
  width: 16px;
}
.quick {
  padding: 24px 18px;
  background: #f4f9f8;
  border-radius: 14px;
  margin-top: 16px;
}
.quick p {
  margin-bottom: 20px;
}
@media (max-width: 1150px) {
  .kpis {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 800px) {
  .panes {
    grid-template-columns: 100%;
  }
  .kpis,
  .panes {
    gap: 10px;
  }
  .stat,
  .sheet {
    padding: 15px;
  }
  .stat .row > svg {
    display: none;
  }
  .stat h2 {
    font-size: 23px;
  }
  .overview .axis {
    gap: 3px;
  }
  .axis small {
    font-size: 10px;
  }
  .plot button {
    max-width: 20px;
  }
}
</style>
