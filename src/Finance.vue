<script setup>
import { ref, computed } from "vue";
import { db, check, date, money, round, audit, role } from "./ledger";
import { bengali } from "./locale";
import { rights } from "./operations";
const { page, pages, run } = defineProps({
  page: String,
  pages: Array,
  run: Function,
});
const t = (a, b) => (bengali.value ? b : a);
const month = ref(date().slice(0, 7)),
  who = ref("Cashier"),
  status = ref("pending");
const permissions = computed(
  () => db.permissions[who.value] || rights[who.value].split(" "),
);
function toggle(id) {
  db.permissions[who.value] = permissions.value.includes(id)
    ? permissions.value.filter((x) => x !== id)
    : [...permissions.value, id];
  audit("Permissions", who.value + " · " + pages.find((x) => x[0] === id)[1]);
}
const paid = (e) =>
  db.expenses.some((x) => x.employee === e.id && x.month === month.value);
function salary(e) {
  check(
    month.value && !paid(e) && e.salary > 0,
    t("Check payroll month and amount", "মাস ও টাকার পরিমাণ যাচাই করুন"),
  );
  db.expenses.unshift({
    id: ++db.seq,
    day: date(),
    name: e.name,
    category: "Salary",
    amount: Number(e.salary),
    employee: e.id,
    month: month.value,
  });
  audit("Payroll", e.name + " · " + month.value);
}
const transactions = computed(() =>
  db.orders.flatMap((o) =>
    o.paid
      ? [
          { o, kind: "sale", day: o.completed, value: o.total },
          ...(o.refunded
            ? [{ o, kind: "refund", day: o.refunded, value: -o.total }]
            : []),
        ]
      : [],
  ),
);
const rows = computed(() =>
  transactions.value.filter(
    (r) => status.value === "all" || !r.o.reconciled?.[r.kind],
  ),
);
function reconcile(r) {
  check(
    !r.o.reconciled?.[r.kind],
    t("Already reconciled", "আগেই মেলানো হয়েছে"),
  );
  (r.o.reconciled ??= {})[r.kind] = date();
  audit("Reconciled", r.kind + " #" + r.o.id);
}
</script>
<template>
  <details v-if="page === 'settings' && role === 'Owner'" class="tile">
    <summary>{{ t("Role access matrix", "ভূমিকা অনুযায়ী অনুমতি") }}</summary>
    <p>
      {{
        t(
          "Preview only. Owner, administrator and prescription review rules are fixed.",
          "শুধু নমুনা। মালিক, প্রশাসক ও প্রেসক্রিপশন যাচাইয়ের নিয়ম স্থির।",
        )
      }}
    </p>
    <div class="toolbar">
      <select v-model="who">
        <option
          v-for="r in Object.keys(rights).filter((k) => rights[k] !== '*')"
          :value="r"
        >
          {{ $l(r) }}
        </option></select
      ><button
        @click="
          delete db.permissions[who];
          audit('Permissions', who);
        "
      >
        {{ t("Restore defaults", "আগের অনুমতি ফেরান") }}
      </button>
    </div>
    <div class="grid grid-cols-2 md:grid-cols-4">
      <label
        v-for="[id, label] in pages.filter(
          (p) =>
            !['settings', 'alerts', 'overview', 'scripts', 'team'].includes(
              p[0],
            ),
        )"
        ><input
          type="checkbox"
          :checked="permissions.includes(id)"
          @change="toggle(id)"
        />
        {{ $l(label) }}</label
      >
    </div>
  </details>
  <details v-if="page === 'team'" class="tile">
    <summary>{{ t("Monthly payroll", "মাসিক বেতন") }}</summary>
    <div class="toolbar">
      <input type="month" v-model="month" required />{{
        t(
          "Posted payments are included in expenses.",
          "পরিশোধিত বেতন হিসাবে খরচ হিসেবে যোগ হয়।",
        )
      }}
    </div>
    <div class="row line" v-for="e in db.team.filter((e) => e.active)">
      {{ e.name }} · {{ money(e.salary)
      }}<button :disabled="paid(e)" @click="run(() => salary(e))">
        {{ paid(e) ? $l("Paid") : t("Post salary", "বেতন দিন") }}
      </button>
    </div>
  </details>
  <details v-if="page === 'accounts'" class="tile">
    <summary>
      {{ t("Payment reconciliation", "পেমেন্ট মিলিয়ে দেখুন") }} ·
      {{ $l(rows.length) }}
    </summary>
    <div class="toolbar">
      <select v-model="status">
        <option value="pending">{{ t("Unmatched", "মেলানো বাকি") }}</option>
        <option value="all">{{ $l("All") }}</option></select
      >{{ t("Net", "নিট") }} {{ money(rows.reduce((a, r) => a + r.value, 0)) }}
    </div>
    <div class="row line" v-for="r in rows">
      PC-{{ r.o.id }} · {{ $l(r.day) }} · {{ $l(r.o.method) }}
      <b>{{ money(r.value) }}</b><button
        v-if="!r.o.reconciled?.[r.kind]"
        @click="run(() => reconcile(r))"
      >
        {{ t("Mark matched", "মিলেছে") }}</button
      ><mark v-else class="ok">{{ $l("Reconciled") }}</mark>
    </div>
  </details>
</template>
