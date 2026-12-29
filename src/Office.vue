<script setup>
import { computed, ref } from "vue";
import {
  printPage as print,
  db,
  date,
  round,
  products,
  find,
  money,
  audit,
  check,
  advance,
  role,
  closed,
} from "./ledger";
import {
  rights,
  saveRow,
  purchase,
  deliver,
  due,
  returnLot,
  settle,
} from "./operations";
import Reports from "./Reports.vue";
const { page, run } = defineProps({ page: String, run: Function });
const fields = {
  team: ["name", "role", "shift", "salary"],
  customers: ["name", "contact", "area"],
  suppliers: ["name", "contact", "area"],
  expenses: ["name", "category", "amount"],
};
const key = page === "accounts" ? "expenses" : page;
const entry = ref(null),
  po = ref({ pid: 1 }),
  lot = ref({}),
  settings = ref({ ...db.settings });
const management = computed(() => ["Owner", "Admin"].includes(role.value));
const supplier = (id) => db.suppliers.find((s) => s.id === id)?.name;
function attendance(r) {
  r.present = !r.present;
  (r.times ??= []).unshift({
    in: r.present,
    time: new Date().toLocaleString(),
  });
  audit(r.present ? "Clock in" : "Clock out", r.name);
}
function configure() {
  const s = settings.value;
  check(
    s.percent <= s.limit && s.limit <= 100 && s.coupon.trim(),
    "Check coupon code and discount cap",
  );
  Object.assign(db.settings, s);
  audit("Settings", "Updated promotions and delivery fees");
}
</script>
<template>
  <Reports
    v-if="page === 'reports' || page === 'accounts'"
    :summary="page === 'accounts'"
  />
  <template v-if="fields[key]">
    <div class="row mb-4">
      <h3>
        {{ key === "expenses" ? "Expenses" : "Directory" }} ·
        {{ db[key].length }}
      </h3>
      <button class="primary" @click="entry = { active: true }">
        + Add record
      </button>
    </div>
    <form
      v-if="entry"
      class="tile fields"
      @submit.prevent="
        run(() => {
          saveRow(key, entry);
          entry = null;
        })
      "
    >
      <label v-for="k in fields[key]"
        >{{ k }}
        <select v-if="k === 'role'" v-model="entry[k]" required>
          <option v-for="r in Object.keys(rights)">{{ r }}</option>
        </select>
        <input
          v-else
          :type="['salary', 'amount'].includes(k) ? 'number' : 'text'"
          v-model="entry[k]"
          min="0.01"
          step=".01"
          required
      /></label>
      <button class="primary">Save record</button
      ><button type="button" @click="entry = null">Cancel</button>
    </form>
    <div class="tile scroll">
      <table>
        <thead>
          <tr>
            <th v-for="k in fields[key]">{{ k.toUpperCase() }}</th>
            <th>Date</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in db[key]" :key="r.id">
            <td v-for="k in fields[key]">{{ r[k] }}</td>
            <td>{{ r.day }}</td>
            <td>
              <div class="flex gap-4">
                <template v-if="key !== 'expenses'"
                  ><button @click="entry = { ...r }">Edit</button
                  ><button
                    @click="
                      r.active = !r.active;
                      audit('Status ' + r.active, r.name);
                    "
                  >
                    {{ r.active ? "Suspend" : "Reactivate" }}
                  </button></template
                >
                <button
                  v-if="key === 'team' && r.active"
                  @click="attendance(r)"
                >
                  {{ r.present ? "Clock out" : "Clock in" }}
                </button>
                <span v-if="key === 'suppliers'"
                  >Due
                  {{
                    money(
                      db.purchases
                        .filter((p) => p.supplier === r.id)
                        .reduce((a, b) => a + due(b), 0),
                    )
                  }}</span
                >
                <span v-if="key === 'expenses'">#{{ r.id }}</span>
              </div>
              <details v-if="r.times">
                <summary>Attendance</summary>
                <p v-for="t in r.times">
                  {{ t.in ? "In" : "Out" }} · {{ t.time }}
                </p>
              </details>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </template>
  <template v-if="page === 'purchases'">
    <form
      v-if="role !== 'Accountant'"
      class="tile fields"
      @submit.prevent="
        run(() => {
          purchase(po);
          po = { pid: 1 };
        })
      "
    >
      <h3>New purchase order</h3>
      <RouterLink v-if="!db.suppliers.length" to="/admin/suppliers"
        >Add supplier first →</RouterLink
      >
      <label
        >Supplier<select v-model="po.supplier" required>
          <option
            v-for="s in db.suppliers.filter((x) => x.active)"
            :value="s.id"
          >
            {{ s.name }}
          </option>
        </select></label
      >
      <label
        >Product<select v-model="po.pid">
          <option v-for="p in products" :value="p.id">{{ p.name }}</option>
        </select></label
      >
      <label
        >Quantity<input
          type="number"
          min="1"
          v-model="po.qty"
          required /></label
      ><label
        >Cost per unit<input
          type="number"
          min=".01"
          step=".01"
          v-model="po.cost"
          required
      /></label>
      <button class="primary">Create PO</button>
    </form>
    <section class="tile" v-for="p in db.purchases" :key="p.id">
      <div class="row">
        <h3>
          #{{ p.id }} · {{ supplier(p.supplier) }} · {{ find(p.pid).name }}
        </h3>
        <mark>{{
          p.received === p.qty
            ? "Received"
            : p.approved
              ? "Approved"
              : "Awaiting approval"
        }}</mark>
      </div>
      <p>
        {{ p.day }} · {{ p.received }} of {{ p.qty }} received ·
        {{ p.returned }} returned · {{ money(p.cost) }} each
      </p>
      <p>
        Paid {{ money(p.paid) }} · {{ due(p) < 0 ? "Supplier credit" : "Due" }}
        {{ money(Math.abs(due(p))) }}
      </p>
      <div class="toolbar">
        <button
          v-if="!p.approved && management"
          @click="
            p.approved = true;
            audit('Approved PO', p.id);
          "
        >
          Approve order
        </button>
        <button
          v-if="p.approved && p.qty > p.received && role !== 'Accountant'"
          @click="lot = { po: p.id, qty: p.qty - p.received }"
        >
          Receive delivery
        </button>
        <button
          v-if="due(p) > 0"
          @click="
            run(() => settle(p, Number(prompt('Payment in taka', due(p)))))
          "
        >
          Record payment
        </button>
        <button @click="print()">Print PO</button>
      </div>
      <form
        v-if="lot.po === p.id"
        class="fields tile"
        @submit.prevent="
          run(() => {
            deliver(p, lot.id, lot.qty, lot.expiry);
            lot = {};
          })
        "
      >
        <label>Lot code<input v-model.trim="lot.id" required /></label
        ><label
          >Received units<input
            type="number"
            min="1"
            v-model="lot.qty"
            required /></label
        ><label>Expiry<input type="date" v-model="lot.expiry" required /></label
        ><button class="primary">Add to stock</button>
      </form>
      <div
        v-for="b in db.batches.filter((b) => b.po === p.id)"
        class="row line"
      >
        {{ b.id }} · {{ b.qty }} on hand
        <button
          v-if="role !== 'Accountant'"
          @click="run(() => returnLot(p, b, Number(prompt('Units to return'))))"
        >
          Return units
        </button>
      </div>
      <p v-for="a in p.payments">{{ a.day }} · Payment {{ money(a.amount) }}</p>
    </section>
  </template>
  <template v-if="page === 'delivery'"
    ><p v-if="!db.orders.some((o) => !closed(o))">No open deliveries.</p>
    <section class="tile" v-for="o in db.orders.filter((o) => !closed(o))">
      <h3>#{{ o.id }} · {{ o.customer }}</h3>
      <p>{{ o.address }} · {{ money(o.total) }} · {{ o.method }}</p>
      <select
        v-if="role !== 'Courier'"
        v-model="o.driver"
        @change="audit('Assigned delivery', o.driver + ' #' + o.id)"
      >
        <option :value="undefined">Assign courier</option>
        <option
          v-for="e in db.team.filter((e) => e.active && e.role === 'Courier')"
        >
          {{ e.name }}
        </option>
      </select>
      <p>{{ o.driver || "Unassigned" }}</p>
      <button
        v-if="o.stage >= 3"
        class="primary"
        @click="run(() => advance(o))"
      >
        {{ o.stage === 3 ? "Dispatch" : "Confirm delivery" }}</button><button
        v-if="o.stage === 4"
        @click="
          o.stage = 3;
          audit('Failed delivery', o.id);
        "
      >
        Failed · Requeue
      </button>
      <p v-if="o.stage < 3">Awaiting packing</p>
    </section></template
  >
  <form
    v-if="page === 'settings'"
    class="tile fields"
    @submit.prevent="run(configure)"
  >
    <h3>Promotions & delivery</h3>
    <label>Coupon<input v-model.trim="settings.coupon" required /></label>
    <label v-for="k in ['percent', 'limit', 'city', 'outside']"
      >{{
        {
          percent: "Coupon %",
          limit: "Discount cap %",
          city: "Dhaka fee",
          outside: "Outside Dhaka fee",
        }[k]
      }}<input v-model="settings[k]" type="number" min="0" required
    /></label>
    <button class="primary">Save settings</button>
  </form>
</template>
