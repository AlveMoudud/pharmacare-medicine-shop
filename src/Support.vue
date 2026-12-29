<script setup>
import { ref } from "vue";
import { useShop } from "./shop";
import { db, date, audit } from "./ledger";
import { confirmAction } from "./locale";
const { staff } = defineProps({ staff: Boolean });
const s = useShop(),
  t = s.t,
  message = ref(""),
  replies = ref({});
function add(ticket) {
  const body = ticket ? replies.value[ticket.id] : message.value;
  if (!body?.trim()) return;
  if (!ticket) {
    ticket = { id: ++db.seq, thread: [] };
    db.tickets.unshift(ticket);
  }
  ticket.thread.push({ body, day: date(), staff: !!staff });
  ticket.waiting = !staff;
  message.value = "";
  replies.value[ticket.id] = "";
  audit("Support", "#" + ticket.id, staff ? "Admin" : "Customer");
}
function remove() {
  if (
    !confirmAction(
      t(
        "Remove demo profile details? Retain the transaction ledger.",
        "নমুনা প্রোফাইল মুছবেন? হিসাবের খাতা থাকবে।",
      ),
    )
  )
    return;
  Object.assign(db.profile, {
    name: "Demo customer",
    addresses: [],
    deletion: false,
    member: false,
    emailVerified: false,
    phoneVerified: false,
    alerts: false,
    sms: false,
    emailAlerts: false,
    newsletter: false,
  });
  s.signed = false;
  s.cart = {};
  s.wishes = [];
  db.searches = [];
  db.recent = [];
  db.tickets = [];
  audit("Profile removed", "—");
}
</script>
<template>
  <div class="tile">
    <h3>{{ t("Customer support", "গ্রাহক সহায়তা") }}</h3>
    <p>
      {{
        t(
          "Local conversation demo. Use fictional details only.",
          "স্থানীয় কথোপকথনের নমুনা। শুধু কাল্পনিক তথ্য দিন।",
        )
      }}
    </p>
    <div class="line" v-if="staff && db.profile.deletion">
      {{ t("Account removal requested", "অ্যাকাউন্ট মুছতে অনুরোধ") }}
      <button @click="remove">{{ t("Remove profile", "প্রোফাইল মুছুন") }}</button>
    </div>
    <form class="toolbar" v-if="!staff" @submit.prevent="add()">
      <input
        v-model.trim="message"
        required
        maxlength="300"
        :placeholder="t('Ask about a demo order', 'নমুনা অর্ডার নিয়ে প্রশ্ন করুন')"
      /><button class="primary">
        {{ t("Start conversation", "কথা শুরু করুন") }}
      </button>
    </form>
    <section v-for="ticket in db.tickets" class="line">
      <b
        >#{{ $l(ticket.id) }} ·
        {{
          ticket.closed
            ? t("Resolved", "সমাধান হয়েছে")
            : ticket.waiting
              ? t("Awaiting staff", "উত্তরের অপেক্ষায়")
              : t("Answered", "উত্তর দেওয়া হয়েছে")
        }}</b
      >
      <p class="break-words" v-for="m in ticket.thread">
        <strong style="color: inherit; background: none">{{
          m.staff ? t("Staff", "কর্মী") : t("Customer", "ক্রেতা")
        }}</strong>
        · {{ $l(m.day) }} · {{ m.body }}
      </p>
      <form v-if="!ticket.closed" class="toolbar" @submit.prevent="add(ticket)">
        <input
          v-model.trim="replies[ticket.id]"
          :placeholder="t('Your reply', 'আপনার উত্তর')"
          maxlength="300"
          required
        /><button class="primary">{{ t("Reply", "উত্তর দিন") }}</button
        ><button type="button" v-if="staff" @click="ticket.closed = true">
          {{ t("Resolve", "সমাধান করুন") }}
        </button>
      </form>
    </section>
  </div>
</template>
