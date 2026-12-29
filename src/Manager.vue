<script setup>
import {ask,confirmAction,bengali,local} from './locale'
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import {
  LayoutDashboard,
  ScanLine,
  Boxes,
  ClipboardList,
  History,
  ShoppingBag,
  ArrowUpRight,
  Menu,
  Search,
  Plus,
  ArrowLeft,
  PackageCheck,
  Bell,
} from "lucide-vue-next";
import {
  transfer,
  db,
  products,
  role,
  money,
  date,
  audit,
  available,
  search,
  batches,
  free,
  find,
  check,
  adjust,
  link,
  sell,
  round,
  advance,
  closed,
  stages,
} from "./ledger";
import { groups } from "./catalog";
import Receipt from "./Receipt.vue";
import "./manager.css";
import { rights, allowed, refund, readFile, exportFile } from "./operations";
import Review from "./Review.vue";
import CatalogTools from "./CatalogTools.vue";
import Office from "./Office.vue";
import {
  Users,
  Truck,
  Wallet,
  ChartColumn,
  SlidersHorizontal,
  Contact,
  FileText,
  Building2,
} from "lucide-vue-next";
const pages = [
  ["overview", "Overview", LayoutDashboard],
  ["pos", "Point of sale", ScanLine],
  ["inventory", "Inventory", Boxes],
  ["catalog", "Catalog settings", Building2],
  ["batches", "Batch register", PackageCheck],
  ["orders", "Orders", ShoppingBag],
  ["scripts", "Prescriptions", FileText],
  ["delivery", "Deliveries", Truck],
  ["suppliers", "Suppliers", Truck],
  ["purchases", "Purchases", ClipboardList],
  ["accounts", "Accounts", Wallet],
  ["reports", "Reports", ChartColumn],
  ["team", "Employees", Users],
  ["customers", "Customers", Contact],
  ["settings", "Settings", SlidersHorizontal],
  ["alerts", "Alerts", Bell],
  ["activity", "Activity log", History],
];
const route = useRoute(),
  page = route.params.id || "overview",
  title = pages.find((x) => x[0] === page)?.[1];
const move = ref(null);
const alerts = computed(() =>
  [
    ...db.scripts
      .filter((r) => r.state === "Pending")
      .map((r) => ["scripts", "Review sample #" + r.id]),
    ...queue.value.map((o) => [
      "orders",
      "Order #" + o.id + " · " + stages[o.stage],
    ]),
    ...db.orders
      .filter((o) => o.request && !o.refunded)
      .map((o) => ["orders", "Return request #" + o.id]),
    ...low.value.map((p) => ["inventory", p.name + " · " + p.stock + " left"]),
    ...expiring.value.map((b) => [
      "batches",
      b.id + " · " + find(b.pid).name + " · expiry " + b.expiry,
    ]),
    ...db.purchases
      .filter((p) => p.paid < (p.received - p.returned) * p.cost)
      .map((p) => ["purchases", "Outstanding payment · PO #" + p.id]),
  ].filter((a) => allowed(a[0])),
);
const visible = computed(() => pages.filter((p) => allowed(p[0])));
async function upload(e) {
  try {
    await readFile(e.target.files[0]);
    success.value =
      "Imported as archived. Review each product before enabling.";
  } catch (err) {
    error.value = err.message;
  } finally {
    e.target.value = "";
  }
}
const customer = ref("Walk-in"),
  employee = ref("Counter 1");
const menu = ref(false),
  q = ref(""),
  filter = ref("All"),
  error = ref(""),
  success = ref(""),
  edit = ref(),
  batch = ref(),
  reason = ref(""),
  delta = ref(),
  receipt = ref(),
  cart = ref({}),
  discount = ref(0),
  cash = ref(),
  method = ref("Cash");
const low = computed(() =>
  products.filter((p) => p.active && p.stock <= p.min),
);
const expiring = computed(() =>
  db.batches.filter((b) => b.qty && b.expiry <= date(60)),
);
const queue = computed(() => db.orders.filter((o) => !closed(o)));
const sales = computed(() => db.orders.filter((o) => o.paid && !o.refunded));
const sum = (rows, key) => round(rows.reduce((n, r) => n + r[key], 0));
const days = computed(() =>
  Array.from({ length: 7 }, (_, i) => {
    const day = date(i - 6);
    return {
      day,
      value: sum(
        sales.value.filter((o) => o.completed === day),
        "total",
      ),
    };
  }),
);
const metrics = computed(() => [
  ["Sales today", money(days.value[6].value), "pos"],
  ["Open orders", queue.value.length, "orders"],
  ["Low stock", low.value.length, "inventory"],
  ["Expiry alerts", expiring.value.length, "batches"],
]);
const filtered = computed(() =>
  products.filter(
    (p) =>
      search(p, q.value) &&
      (page !== "pos" || p.active) &&
      (filter.value === "All" ||
        (filter.value === "Low" && low.value.includes(p)) ||
        (filter.value === "Archived" && !p.active) ||
        (filter.value === "Available" && p.stock > 0 && p.active)),
  ),
);
function run(fn) {
  error.value = success.value = "";
  try {
    fn();
    success.value = "Saved locally";
  } catch (e) {
    error.value = e.message;
  }
}
async function photos(e) {
  const files = Array.from(e.target.files);
  if (
    files.length > 3 ||
    files.some(
      (f) =>
        !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
        f.size > 150000,
    )
  ) {
    error.value = "Choose up to three images under 150 KB each";
    return;
  }
  const target = edit.value;
  target.images = await Promise.all(
    files.map(
      (f) =>
        new Promise((resolve) => {
          const r = new FileReader();
          r.onload = () => resolve(r.result);
          r.readAsDataURL(f);
        }),
    ),
  );
}
function open(p) {
  window.scrollTo(0, 0);
  edit.value = p
    ? { ...p }
    : {
        id: products.length + 1,
        group: 0,
        active: true,
        online: true,
        min: 10,
        unit: "piece",
        pack: 1,
      };
  error.value = "";
}
function save() {
  const p = edit.value;
  check(
    p.name.trim() &&
      p.sku.trim() &&
      p.brand.trim() &&
      p.type.trim() &&
      !products.some(
        (x) =>
          x.id !== p.id &&
          [x.sku, x.barcode].some((c) => c && (c === p.sku || c === p.barcode)),
      ),
    "Check required fields and unique codes",
  );
  if (!db.brands.includes(p.brand)) db.brands.push(p.brand);
  if (!db.units.includes(p.unit)) db.units.push(p.unit);
  if (find(p.id)) Object.assign(find(p.id), p);
  else {
    link(p);
    products.push(p);
  }
  audit("Product saved", p.name);
  edit.value = null;
}
function receive() {
  const b = batch.value;
  check(
    !db.batches.some((x) => x.id === b.id) &&
      b.id.trim() &&
      b.expiry > date() &&
      (!b.made || b.made <= date()),
    "Use a unique lot and valid dates",
  );
  db.batches.push({ ...b, held: 0 });
  audit("Stock in", b.id + " +" + b.qty);
  batch.value = null;
}
const lines = computed(() => products.filter((p) => cart.value[p.id]));
const total = computed(() =>
  round(
    lines.value.reduce((n, p) => n + p.price * cart.value[p.id], 0) -
      discount.value,
  ),
);
function add(p, n = 1) {
  check(p && p.active, "No matching product");
  const count = (cart.value[p.id] || 0) + n;
  check(count <= p.stock, "Not enough stock");
  cart.value[p.id] = Math.max(0, count);
  receipt.value = null;
}
function pay() {
  check(
    typeof discount.value === "number" && discount.value >= 0,
    "Enter a valid discount",
  );
  receipt.value = sell(cart.value, {
    pos: true,
    customer: customer.value,
    discount: discount.value,
    method: method.value,
    tender: method.value === "Cash" ? (cash.value ?? 0) : null,
  });
  db.orders[0].cashier = employee.value;
  cart.value = {};
  discount.value = 0;
  cash.value = undefined;
}
function topOfPage() {
  window.scrollTo(0, 0);
}
function closeTill() {
  const sales = db.orders.filter(
    (o) => o.pos && !o.shift && o.cashier === employee.value,
  );
  check(sales.length, "No unsettled receipts");
  const expected = round(
    sum(
      sales.filter((o) => o.method === "Cash" && !o.refunded),
      "total",
    ),
  );
  const counted = ask("Counted cash in taka. Expected " + expected);
  check(counted?.trim() && Number(counted) >= 0, "Provide counted cash");
  const id = ++db.seq;
  db.shifts.push({
    id,
    day: date(),
    cashier: employee.value,
    expected,
    counted: Number(counted),
    difference: round(Number(counted) - expected),
  });
  sales.forEach((o) => (o.shift = id));
  audit(
    "Closed register",
    employee.value + " · difference " + round(Number(counted) - expected),
  );
}
</script>
<template>
  <div class="erp">
    <aside :class="{ opened: menu }">
      <RouterLink class="logo" to="/"><i>+</i>{{ $l("PharmaCare") }}</RouterLink>
      <small>{{ $l("WORKSPACE") }}</small>
      <RouterLink
        v-for="[id, label, icon] in visible"
        @click="menu = false"
        :key="id"
        :to="'/admin/' + id"
        :class="{ selected: page === id }"
        ><component :is="icon" />{{ $l(label) }}<span v-if="id === 'orders' && queue.length">{{ $l(queue.length) }}</span></RouterLink
      >
      <RouterLink to="/" class="backshop"><ArrowLeft />{{ $l("Storefront") }}</RouterLink>
    </aside>
    <div class="workspace">
      <div class="bar row">
        <button :aria-label="$l(menu?'Close menu':'Open menu')" class="hamburger" @click="menu = !menu"><Menu /></button
        ><span>{{ $l("Pharmacy manager /") }} {{ $l(title) }}</span>
        <div class="flex items-center gap-4">
          <button class="lang" @click="bengali=!bengali">{{bengali?"English":"বাংলা"}}</button><RouterLink to="/admin/alerts"><Bell />{{ $l(alerts.length) }}</RouterLink
          ><select v-model="role" :aria-label="$l('Preview role')">
            <option :value="r" v-for="r in Object.keys(rights)">{{ $l(r) }}</option>
          </select>
        </div>
      </div>
      <div class="surface" v-if="!allowed(page)">
        <h2>{{ $l("Role preview") }}</h2>
        <p>{{ $l("This screen is unavailable for") }} {{ $l(role) }}.</p>
        <RouterLink class="primary" :to="'/admin/' + visible[0][0]"
          >{{ $l("Open") }} {{ $l(visible[0][1]) }}</RouterLink
        >
      </div>
      <div class="surface" v-else>
        <small
          >{{ $l("Role switcher simulates permissions. Use only fictional records.") }}</small
        >
        <div class="row mb-6">
          <div>
            <small>{{ $l("MAIN BRANCH · LOCAL DEMO") }}</small>
            <h2>{{ $l(title) }}</h2>
          </div>
          <RouterLink v-if="page === 'overview'" class="primary" to="/admin/pos"
            ><ScanLine />{{ $l("New sale") }}</RouterLink
          >
          <button v-if="page === 'inventory'" class="primary" @click="open()">
            <Plus />{{ $l("New product") }} </button>
          <button
            v-if="page === 'batches' && role !== 'Pharmacist'"
            class="primary"
            @click="batch = { pid: 1 }"
          >
            <Plus />{{ $l("Receive stock") }} </button>
        </div>
        <div
          v-if="error || success"
          role="status"
          class="notice row"
          :class="{ bad: error }"
        >
          {{ $l(error || success) }}<button @click="success = error = ''">×</button>
        </div>
        <section v-if="page === 'alerts'" class="tile">
          <h3>{{ $l("Needs attention ·") }} {{ $l(alerts.length) }}</h3>
          <RouterLink
            class="row line"
            v-for="[to, label] in alerts"
            :to="'/admin/' + to"
            >{{ $l(label) }}<ArrowUpRight
          /></RouterLink>
          <p v-if="!alerts.length">{{ $l("Nothing pending for this role.") }}</p>
        </section>
        <CatalogTools v-if="page === 'catalog'" :run="run" /><Review
          v-if="page === 'scripts'"
        /><Office
          v-if="
            [
              'suppliers',
              'purchases',
              'accounts',
              'reports',
              'team',
              'customers',
              'settings',
              'delivery',
            ].includes(page)
          "
          :page="page"
          :run="run"
        />
        <template v-if="page === 'overview'">
          <div class="metrics">
            <RouterLink
              v-for="[label, value, id] in metrics"
              :key="id"
              :to="'/admin/' + id"
              class="tile"
              ><div class="row">{{ $l(label) }}<ArrowUpRight /></div>
              <h2>{{ $l(value) }}</h2></RouterLink
            >
          </div>
          <div class="split">
            <section class="tile">
              <h3>{{ $l("Sales trend") }}</h3>
              <p>{{ $l("Last seven days ·") }} {{ money(sum(days, "value")) }}</p>
              <div v-if="!sum(days, 'value')" class="emptytrend">
                <ScanLine /><b>{{ $l("Ready for your first sale") }}</b>
                <p>{{ $l("Completed orders will appear here.") }}</p>
                <RouterLink class="outline" to="/admin/pos"
                  >{{ $l("Open register →") }}</RouterLink
                >
              </div>
              <div v-else class="trend">
                <div v-for="d in days" :key="d.day">
                  <small>{{ $l(d.value || "–") }}</small
                  ><i
                    :style="{
                      height:
                        Math.max(
                          3,
                          (d.value / Math.max(1, ...days.map((x) => x.value))) *
                            145,
                        ) + 'px',
                    }"
                  ></i
                  ><small>{{ $l(d.day.slice(5)) }}</small>
                </div>
              </div>
            </section>
            <section class="tile">
              <h3>{{ $l("Reorder soon") }}</h3>
              <RouterLink
                v-for="p in low.slice(0, 5)"
                :key="p.id"
                class="line row"
                to="/admin/inventory"
                >{{ $l(p.name) }}<mark>{{ $l(p.stock) }} {{ $l("left") }}</mark></RouterLink
              >
              <p v-if="!low.length">{{ $l("All products above threshold.") }}</p>
            </section>
          </div>
          <section class="tile">
            <div class="row">
              <h3>{{ $l("Recent activity") }}</h3>
              <RouterLink to="/admin/activity">{{ $l("View log →") }}</RouterLink>
            </div>
            <p v-if="!db.log.length"> {{ $l("Start a sale or receive stock to see activity here.") }} </p>
            <div v-for="l in db.log.slice(0, 4)" class="row line">
              {{ $l(l.action) }}
              <p>{{ $l(l.detail) }}</p>
            </div>
          </section>
        </template>
        <form v-if="edit" class="tile fields" @submit.prevent="run(save)">
          <h3>{{ $l(find(edit.id) ? "Edit" : "New") }} {{ $l("product") }}</h3>
          <label
            v-for="key in [
              'name',
              'sku',
              'barcode',
              'brand',
              'generic',
              'type',
              'rack',
              'unit',
              'bn',
              'strength',
              'storage',
              'description',
            ]"
            >{{ $l(key) }}<input
              v-model.trim="edit[key]"
              :list="key + '-options'"
              :required="
                ['name', 'sku', 'brand', 'type', 'unit'].includes(key)
              "
          /></label>
          <datalist id="brand-options">
            <option :value="b" v-for="b in db.brands">{{ $l(b) }}</option></datalist
          ><datalist id="unit-options">
            <option :value="u" v-for="u in db.units">{{ $l(u) }}</option></datalist
          ><label
            >{{ $l("Images · up to 3 × 150 KB") }}<input
              multiple
              type="file"
              accept="image/png,image/jpeg,image/webp"
              @change="photos" /></label
          ><label
            >{{ $l("Category") }}<select v-model="edit.group">
              <option v-for="(g, i) in groups" :value="i">{{ $l(g[0]) }}</option>
            </select></label
          >
          <label v-for="key in ['price', 'min', 'pack']"
            >{{ $l(key === "min"
                ? "Reorder at"
                : key === "pack"
                  ? "Units per pack"
                  : key) }}<input
              type="number"
              :min="key === 'price' ? 0.01 : key === 'pack' ? 1 : 0"
              :step="key === 'price' ? 0.01 : 1"
              v-model="edit[key]"
              required
          /></label>
          <label v-for="key in ['active', 'online', 'rx']"
            >{{ $l(key) }} <input type="checkbox" v-model="edit[key]"
          /></label>
          <button class="primary">{{ $l("Save product") }}</button
          ><button type="button" @click="edit = null">{{ $l("Cancel") }}</button>
        </form>
        <form v-if="batch" class="tile fields" @submit.prevent="run(receive)">
          <h3>{{ $l("Receive a batch") }}</h3>
          <label
            >{{ $l("Product") }}<select v-model="batch.pid">
              <option v-for="p in products" :value="p.id">{{ $l(p.name) }}</option>
            </select></label
          >
          <label>{{ $l("Lot") }}<input v-model.trim="batch.id" required /></label
          ><label
            >{{ $l("Units") }}<input
              type="number"
              min="1"
              v-model="batch.qty"
              required /></label
          ><label
            >{{ $l("Unit cost") }}<input
              type="number"
              min="0"
              step=".01"
              v-model="batch.cost"
              required /></label
          ><label>{{ $l("Manufactured") }}<input type="date" v-model="batch.made" /></label
          ><label
            >{{ $l("Expiry") }}<input type="date" v-model="batch.expiry" required
          /></label>
          <button class="primary">{{ $l("Receive") }}</button
          ><button type="button" @click="batch = null">{{ $l("Cancel") }}</button>
        </form>
        <div
          class="toolbar"
          v-if="['inventory', 'pos', 'batches'].includes(page)"
        >
          <input
            type="search"
            :placeholder="$l('Name, generic, SKU, rack or barcode')"
            v-model="q"
            @keydown.enter.prevent="
              page === 'pos' &&
              run(() => {
                add(
                  filtered.find((p) => p.sku === q || p.barcode === q) ||
                    (filtered.length === 1 ? filtered[0] : null),
                );
                q = '';
              })
            "
          />
          <select v-if="page === 'inventory'" v-model="filter">
            <option :value="f" v-for="f in ['All', 'Available', 'Low', 'Archived']">
              {{ $l(f) }}
            </option>
          </select>
        </div>
        <details v-if="page === 'inventory'" class="tile">
          <summary>{{ $l("Catalog import & export") }}</summary>
          <p> {{ $l("Use columns sku, name, brand, type, price, unit. Imported items start archived and offline.") }} </p>
          <div class="toolbar">
            <input type="file" accept=".csv,.xlsx" @change="upload" /><button
              @click="
                exportFile(
                  'catalog',
                  products.map(({ sku, name, brand, type, price, unit }) => ({
                    sku,
                    name,
                    brand,
                    type,
                    price,
                    unit,
                  })),
                )
              "
            > {{ $l("Export Excel") }} </button>
          </div>
        </details>
        <div class="tile scroll" v-if="page === 'inventory'">
          <table>
            <thead>
              <tr>
                <th>{{ $l("Product") }}</th>
                <th>{{ $l("Location") }}</th>
                <th>{{ $l("Price") }}</th>
                <th>{{ $l("Available") }}</th>
                <th>{{ $l("Held") }}</th>
                <th>{{ $l("Status") }}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in filtered" :key="p.id">
                <td>
                  {{ $l(p.name) }} {{ $l(p.rx ? "· Rx" : "") }}
                  <p>{{ $l(p.sku) }} · {{ $l(p.brand) }}</p>
                </td>
                <td>{{ $l(p.rack) }}</td>
                <td>{{ money(p.price) }}</td>
                <td>{{ $l(p.stock) }} {{ $l(p.unit) }}</td>
                <td>{{ $l(sum(batches(p.id), "held")) }}</td>
                <td>
                  <mark :class="{ ok: p.active && p.stock > p.min }">{{ $l(!p.active
                      ? "Archived"
                      : !p.stock
                        ? "Out of stock"
                        : p.stock <= p.min
                          ? "Low"
                          : "Available") }}</mark>
                </td>
                <td><button @click="open(p)">{{ $l("Edit") }}</button></td>
              </tr>
            </tbody>
          </table>
        </div>
        <form
          v-if="move"
          class="fields tile"
          @submit.prevent="
            run(() => {
              transfer(move.b, move.target, move.qty);
              move = null;
            })
          "
        >
          <h3>{{ $l("Transfer ·") }} {{ $l(move.b.id) }}</h3>
          <label
            >{{ $l("Destination") }}<select required v-model="move.target">
              <option :value="l"
                v-for="l in db.locations.filter(
                  (l) => l !== (move.b.location || 'Main'),
                )"
              >
                {{ $l(l) }}
              </option>
            </select></label
          ><label
            >{{ $l("Units") }}<input
              type="number"
              min="1"
              required
              v-model="move.qty" /></label
          ><button class="primary">{{ $l("Transfer units") }}</button
          ><button type="button" @click="move = null">{{ $l("Cancel") }}</button>
        </form>
        <div v-if="page === 'batches'" class="tile scroll">
          <table>
            <thead>
              <tr>
                <th>{{ $l("Batch") }}</th>
                <th>{{ $l("Expiry") }}</th>
                <th>{{ $l("On hand") }}</th>
                <th>{{ $l("Reserved") }}</th>
                <th>{{ $l("Sellable") }}</th>
                <th>{{ $l("Cost") }}</th>
                <th>{{ $l("Reconcile") }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="b in [...db.batches]
                  .sort((a, b) => a.expiry.localeCompare(b.expiry))
                  .filter((b) => search(find(b.pid), q) || b.id.includes(q))"
                :key="b.id"
              >
                <td>
                  {{ $l(find(b.pid).name) }}
                  <p>
                    {{ $l(b.id) }} · {{ $l(b.location || "Main") }}
                    {{ $l(b.blocked ? "· Quarantined" : "") }}
                  </p>
                </td>
                <td>
                  <mark :class="{ ok: b.expiry > date(60) }"
                    >{{ $l(b.expiry) }}
                    {{ $l(b.expiry <= date() ? "Expired" : "") }}</mark
                  >
                </td>
                <td>{{ $l(b.qty) }}</td>
                <td>{{ $l(b.held) }}</td>
                <td>{{ $l(free(b)) }}</td>
                <td>{{ money(b.cost) }}</td>
                <td>
                  <button
                    v-if="role !== 'Pharmacist'"
                    @click="
                      run(() =>
                        adjust(
                          b,
                          Number(
                            ask('Signed change in units, e.g. -2 or 5'),
                          ),
                          ask('Reason, e.g. damage or recount') || '',
                        ),
                      )
                    "
                  > {{ $l("Adjust") }}</button
                  ><button
                    class="ml-4"
                    v-if="role !== 'Pharmacist' && !b.blocked"
                    @click="
                      move = { b };
                      topOfPage();
                    "
                  > {{ $l("Transfer") }} </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="page === 'pos'" class="split">
          <div class="picker">
            <button
              v-for="p in filtered"
              :disabled="!p.stock"
              class="tile"
              @click="run(() => add(p))"
            >
              {{ $l(p.name) }} {{ $l(p.rx ? "· Rx" : "") }}
              <p>{{ $l(p.stock) }} {{ $l("left ·") }} {{ $l(p.rack) }}</p>
              <b>{{ money(p.price) }}</b>
            </button>
          </div>
          <div>
            <section class="tile">
              <h3>{{ $l("Current sale") }}</h3>
              <p v-if="!lines.length">{{ $l("Select products or scan a barcode.") }}</p>
              <div v-for="p in lines" class="line">
                <div class="row">
                  {{ $l(p.name) }}<b>{{ money(cart[p.id] * p.price) }}</b>
                </div>
                <div class="row">
                  <button @click="run(() => add(p, -1))">−</button
                  >{{ $l(cart[p.id]) }}<button @click="run(() => add(p))">+</button
                  ><button v-if="p.pack > 1" @click="run(() => add(p, p.pack))"> {{ $l("+ Pack (") }}{{ $l(p.pack) }})
                  </button>
                </div>
              </div>
              <label
                >{{ $l("Customer") }}<select v-model="customer">
                  <option :value="&quot;Walk-in&quot;">{{ $l("Walk-in") }}</option>
                  <option :value="c.name" v-for="c in db.customers.filter((x) => x.active)">
                    {{ $l(c.name) }}
                  </option>
                </select></label
              ><label
                >{{ $l("Cashier") }}<select v-model="employee">
                  <option :value="&quot;Counter 1&quot;">{{ $l("Counter 1") }}</option>
                  <option :value="c.name" v-for="c in db.team.filter((x) => x.active)">
                    {{ $l(c.name) }}
                  </option>
                </select></label
              ><label
                >{{ $l("Discount (৳)") }}<input
                  type="number"
                  min="0"
                  step=".01"
                  v-model="discount"
              /></label>
              <label
                >{{ $l("Method") }}<select v-model="method">
                  <option :value="m"
                    v-for="m in [
                      'Cash',
                      'Card',
                      'bKash',
                      'Nagad',
                      'Rocket',
                      'Bank transfer',
                    ]"
                  >
                    {{ $l(m) }}
                  </option>
                </select></label
              >
              <label v-if="method === 'Cash'"
                >{{ $l("Cash received") }}<input type="number" v-model="cash" min="0"
              /></label>
              <p v-if="cash && method === 'Cash'"> {{ $l("Change") }} {{ money(Math.max(0, cash - total)) }}
              </p>
              <button
                class="primary w-full mt-4"
                :disabled="!lines.length"
                @click="run(pay)"
              > {{ $l("Complete sale ·") }} {{ money(total) }}</button
              ><button class="mt-4" @click="run(closeTill)"> {{ $l("Close register") }} </button>
            </section>
            <Receipt v-if="receipt" :order="receipt" />
          </div>
        </div>
        <template v-if="page === 'orders'"
          ><p v-if="!db.orders.length">{{ $l("No transactions yet.") }}</p>
          <section class="tile" v-for="o in db.orders" :key="o.id">
            <div class="row">
              <h3>
                #{{ $l(o.id) }} · {{ $l(o.pos ? "POS" : "Online") }} ·
                {{ money(o.total) }}
              </h3>
              <mark>{{ $l(o.cancelled ? "Cancelled" : stages[o.stage]) }}</mark>
            </div>
            <mark v-if="o.request && !o.refunded"
              >{{ $l("Return requested ·") }} {{ $l(o.request) }}</mark
            >
            <p>{{ $l(o.day) }} · {{ $l(o.customer) }} · {{ $l(o.method) }}</p>
            <p v-for="i in o.items">{{ $l(i.name) }} × {{ $l(i.n) }}</p>
            <div class="toolbar">
              <button @click="receipt = receipt === o ? null : o"> {{ $l("Invoice") }}</button
              ><button
                v-if="o.paid && !o.refunded && role !== 'Pharmacist'"
                @click="
                  run(() =>
                    refund(
                      o,
                      ask(
                        'Reason for full refund? All units will be quarantined.',
                      ),
                    ),
                  )
                "
              > {{ $l("Refund & quarantine") }}</button
              ><mark v-if="o.refunded">{{ $l("Refunded") }}</mark
              ><template v-if="!closed(o)"
                ><button class="primary" @click="run(() => advance(o))"> {{ $l("Move to") }} {{ $l(stages[o.stage + 1]) }}</button
                ><button @click="run(() => advance(o, true))"> {{ $l("Cancel") }} </button></template
              >
            </div>
            <Receipt v-if="receipt === o" :order="o" /></section
        ></template>
        <div class="tile scroll" v-if="page === 'activity'">
          <table>
            <thead>
              <tr>
                <th>{{ $l("When") }}</th>
                <th>{{ $l("Role") }}</th>
                <th>{{ $l("Action") }}</th>
                <th>{{ $l("Details") }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="l in db.log">
                <td>{{ new Date(l.at).toLocaleString(bengali?"bn-BD":"en-GB") }}</td>
                <td>{{ $l(l.actor) }}</td>
                <td>{{ $l(l.action) }}</td>
                <td>{{ $l(l.detail) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
