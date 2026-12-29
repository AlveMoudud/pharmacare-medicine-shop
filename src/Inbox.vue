<script setup>
import { computed } from "vue";
import { db, stages } from "./ledger";
import { useShop } from "./shop";
const s = useShop(),
  t = s.t;
const messages = computed(() =>
  [
    ...s.orders.map((o) => [
      o.id,
      t("Order", "অর্ডার"),
      o.refunded
        ? "Refunded"
        : o.cancelled
          ? "Cancelled"
          : o.request || stages[o.stage],
      o.paid && !o.refunded,
    ]),
    ...db.scripts.map((r) => [
      r.id,
      t("Prescription", "প্রেসক্রিপশন"),
      r.state,
      false,
    ]),
  ].sort((a, b) => b[0] - a[0]),
);
</script>
<template>
  <details v-if="db.profile.alerts">
    <summary>
      {{ t("Notification center", "বার্তা কেন্দ্র") }} · {{ $l(messages.length) }}
    </summary>
    <p v-if="!messages.length">
      {{ t("No messages yet.", "এখনো কোনো বার্তা নেই।") }}
    </p>
    <p v-for="[id, title, state, paid] in messages">
      {{ title }} #{{ $l(id) }} · {{ $l(state) }}
      {{ paid ? " · " + $l("Paid") : "" }}
      <small
        >{{ db.profile.sms ? " · " + t("SMS preview", "এসএমএস নমুনা") : ""
        }}{{
          db.profile.emailAlerts ? " · " + t("Email preview", "ইমেইল নমুনা") : ""
        }}</small
      >
    </p>
  </details>
</template>
