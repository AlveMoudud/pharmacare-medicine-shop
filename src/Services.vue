<script setup>
import { confirmAction, bengali, local } from "./locale";
import { ref, computed, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { useShop, products } from "./shop";
import {
  db,
  date,
  round,
  find,
  scriptPreview,
  sell,
  advance,
  closed,
  audit,
  check,
  money,
} from "./ledger";
import Account from "./Account.vue";
import Inbox from "./Inbox.vue";
import Support from "./Support.vue";
import { taxOn } from "./ledger";
import Receipt from "./Receipt.vue";
defineProps({ page: String });
const s = useShop(),
  t = s.t,
  router = useRouter(),
  file = ref(),
  preview = ref(""),
  pdf = ref(false),
  error = ref(""),
  invoice = ref(),
  newAddress = ref(""),
  quantity = ref(1);
const profile = db.profile;
function deleteSample(r) {
  if (
    !confirmAction(
      t("Remove sample preview and request?", "নমুনা ও আবেদন মুছবেন?"),
    )
  )
    return;
  if (scriptPreview.has(r.id)) {
    URL.revokeObjectURL(scriptPreview.get(r.id));
    scriptPreview.delete(r.id);
  }
  db.scripts.splice(db.scripts.indexOf(r), 1);
  audit("Sample removed", "#" + r.id, "Customer");
}

const rx = computed(() => products.filter((p) => p.rx && p.active && p.online));
const pid = ref(rx.value.find((p) => s.cart[p.id])?.id || rx.value[0]?.id);
const city = ref(profile.city),
  address = ref(
    profile.addresses[0] === "Sample address · Dhaka" ||
      !profile.addresses.length
      ? local("Sample address · Dhaka")
      : profile.addresses[0],
  ),
  method = ref("Cash on delivery"),
  coupon = ref("");
const fee = computed(() =>
  city.value ? db.settings.city : db.settings.outside,
);
const valid = computed(
  () => coupon.value.trim().toUpperCase() === db.settings.coupon.toUpperCase(),
);
const discount = computed(() =>
  round(
    (s.total *
      (valid.value
        ? db.settings.percent
        : s.signed && profile.member
          ? db.settings.member
          : 0)) /
      100,
  ),
);
const steps = [
  ["Placed", "গৃহীত"],
  ["Confirmed", "নিশ্চিত"],
  ["Processing", "প্রক্রিয়াধীন"],
  ["Packed", "প্যাক করা হয়েছে"],
  ["Out for delivery", "পথে আছে"],
  ["Delivered", "পৌঁছেছে"],
];
function act(fn) {
  error.value = "";
  try {
    fn();
  } catch (e) {
    error.value = e.message;
  }
}
const failed = ref(false);
function place() {
  check(!coupon.value || valid.value, "Invalid offer code");
  check(
    !failed.value,
    t(
      "Payment declined. Retry or change method.",
      "পেমেন্ট ব্যর্থ। আবার চেষ্টা করুন বা পদ্ধতি বদলান।",
    ),
  );
  profile.city = city.value;
  const order = sell(s.cart, {
    fee: fee.value,
    discount: discount.value,
    method: method.value,
    customer: s.signed ? profile.name : "Guest",
    address: address.value,
  });
  order.member = s.signed && !!profile.member;
  order.zone = city.value ? "Dhaka" : "Outside Dhaka";
  s.cart = {};
  router.push("/tracking");
}
function again(o) {
  const available = o.items.filter(
    (i) => find(i.id)?.active && find(i.id).online && find(i.id).stock,
  );
  for (const i of available) s.change(find(i.id), i.n);
  s.notify("Cart updated subject to availability");
  s.drawer = true;
}
function release() {
  if (preview.value) URL.revokeObjectURL(preview.value);
  preview.value = "";
  if (file.value) file.value.value = "";
}
onUnmounted(release);
function choose(e) {
  const f = e.target.files[0];
  if (preview.value) URL.revokeObjectURL(preview.value);
  preview.value = "";
  error.value = "";
  if (!f) return;
  if (
    !["image/png", "image/jpeg", "application/pdf"].includes(f.type) ||
    f.size > 5000000
  ) {
    release();
    error.value = "Choose a PNG, JPEG or PDF under 5 MB";
    return;
  }
  pdf.value = f.type === "application/pdf";
  preview.value = URL.createObjectURL(f);
}
function submit() {
  if (!preview.value || !pid.value) return;
  const id = ++db.seq;
  scriptPreview.set(id, preview.value);
  preview.value = "";
  release();
  db.scripts.unshift({
    id,
    day: date(),
    pid: pid.value,
    qty: quantity.value,
    state: "Pending",
  });
  audit("Sample submitted", "#" + id, "Customer");
}
function clear() {
  if (
    !confirmAction(
      "Clear saved shopping preferences and hide closed orders? Stock and accounting records remain.",
    )
  )
    return;
  s.cart = {};
  s.wishes = [];
  s.orders.filter(closed).forEach((o) => (o.hidden = true));
  db.recent = [];
  db.searches = [];
  profile.addresses = [];
  profile.name = "Demo customer";
  Object.assign(profile, {
    newsletter: false,
    sms: false,
    emailAlerts: false,
    emailVerified: false,
    phoneVerified: false,
    member: false,
    deletion: false,
    city: true,
  });
  db.reminders = [];
  s.signed = false;
  s.notify("Cleared");
}
</script>
<template>
  <section class="panel service">
    <small>{{
      t("BROWSER DEMO · USE FICTIONAL DATA ONLY", "ডেমো · শুধু কাল্পনিক তথ্য দিন")
    }}</small>
    <p role="alert" v-if="error" class="text-red-700">{{ $l(error) }}</p>
    <template v-if="page === 'checkout'">
      <h2>{{ t("Review your order", "অর্ডার যাচাই করুন") }}</h2>
      <form v-if="s.count" @submit.prevent="act(place)">
        <div class="line row" v-for="p in s.lines" :key="p.id">
          {{ s.name(p) }} × {{ $l(s.cart[p.id]) }}
          <b>{{ money(p.price * s.cart[p.id]) }}</b>
        </div>
        <RouterLink v-if="s.lines.some((p) => p.rx)" to="/prescription">{{
          t("Check prescription approval →", "প্রেসক্রিপশন দেখুন →")
        }}</RouterLink>
        <div class="grid sm:grid-cols-2 gap-x-4">
          <label
            >{{ t("Delivery area", "ডেলিভারি এলাকা")
            }}<select v-model="city">
              <option :value="true">{{ t("Dhaka", "ঢাকা") }}</option>
              <option :value="false">
                {{ t("Outside Dhaka", "ঢাকার বাইরে") }}
              </option>
            </select></label
          >
          <label
            >{{ t("Sample address", "নমুনা ঠিকানা")
            }}<input
              list="addresses"
              v-model.trim="address"
              required
            /><datalist id="addresses">
              <option :value="a" v-for="a in profile.addresses">
                {{ $l(a) }}
              </option>
            </datalist></label
          >
          <label
            >{{ t("Payment simulation", "নমুনা পেমেন্ট")
            }}<select v-model="method" @change="failed = false">
              <option
                :value="m"
                v-for="m in [
                  'Cash on delivery',
                  'bKash',
                  'Nagad',
                  'Rocket',
                  'Card',
                  'Bank transfer',
                ]"
              >
                {{ $l(m) }}
              </option>
            </select></label
          >
          <label
            >{{ t("Coupon", "কুপন")
            }}<input v-model="coupon" :placeholder="db.settings.coupon"
          /></label>
        </div>
        <p>
          {{ t("Tax", "কর") }} {{ money(taxOn(s.total - discount)) }} ·
          {{ t("Shipping", "ডেলিভারি") }} {{ money(fee) }} ·
          {{ t("Discount", "ছাড়") }} {{ money(discount) }}
        </p>
        <label v-if="method !== 'Cash on delivery'"
          ><input type="checkbox" v-model="failed" />
          {{ t("Simulate a declined payment", "ব্যর্থ পেমেন্ট দেখুন") }}</label
        >
        <button class="primary">
          {{ t("Place demo order", "নমুনা অর্ডার দিন") }} ·
          {{ money(s.total + fee - discount + taxOn(s.total - discount)) }}
        </button>
        <p>
          {{
            t(
              "No payment or delivery. Payment is simulated on completion.",
              "কোনো টাকা বা পণ্য পাঠানো হবে না।",
            )
          }}
        </p>
      </form>
      <RouterLink v-else to="/shop">{{
        t("Browse products", "পণ্য দেখুন")
      }}</RouterLink>
    </template>
    <template v-else-if="page === 'prescription'">
      <h2>{{ t("Sample prescription", "নমুনা প্রেসক্রিপশন") }}</h2>
      <p>
        {{
          t(
            "Use a fictional image or PDF only. The preview stays in this tab until review or refresh. Request details stay in this browser.",
            "শুধু নমুনা ছবি বা PDF দিন। রিফ্রেশ করলে ছবি মুছে যাবে।",
          )
        }}
      </p>
      <form v-if="rx.length" @submit.prevent="submit">
        <label
          >{{ t("Product", "পণ্য")
          }}<select v-model="pid">
            <option v-for="p in rx" :value="p.id">{{ s.name(p) }}</option>
          </select></label
        >
        <label
          >{{ t("Quantity", "পরিমাণ")
          }}<input
            v-model="quantity"
            type="number"
            min="1"
            :max="find(pid)?.stock"
            required
        /></label>
        <input
          ref="file"
          type="file"
          @change="choose"
          accept="image/png,image/jpeg,application/pdf"
          required
        />
        <template v-if="preview"
          ><img
            v-if="!pdf"
            :src="preview"
            :alt="$l('Sample preview')"
            class="max-h-64"
          /><a v-else :href="preview" target="_blank" rel="noopener">{{
            $l("Preview PDF")
          }}</a>
          <div class="flex gap-4 my-4">
            <button type="button" @click="release">
              {{ $l("Remove") }}</button><button class="primary">
              {{ t("Submit for demo review", "নমুনা জমা দিন") }}
            </button>
          </div></template
        >
      </form>
      <p>
        <RouterLink to="/admin/scripts">{{
          t("Review in manager →", "ম্যানেজারে দেখুন →")
        }}</RouterLink>
      </p>
      <div class="line" v-for="r in db.scripts">
        #{{ $l(r.id) }} · {{ s.name(find(r.pid)) }} × {{ $l(r.qty) }} ·
        {{ $l(r.used ? "Used" : r.day !== date() ? "Expired" : r.state) }}
        <p>{{ $l(r.note) }}</p>
        <button v-if="!r.used" @click="deleteSample(r)">
          {{ t("Delete sample", "নমুনা মুছুন") }}
        </button>
      </div>
    </template>
    <Account v-else-if="page === 'account' && !s.signed" />
    <template v-else-if="page === 'tracking' || page === 'account'">
      <template v-if="page === 'account'"
        ><div class="row">
          <h2>{{ $l(profile.name) }}</h2>
          <button @click="s.signed = false">
            {{ t("Sign out", "বের হন") }}
          </button>
        </div>
        <Account />
        <details>
          <summary>
            {{ t("Profile, addresses & alerts", "প্রোফাইল, ঠিকানা ও বার্তা") }}
          </summary>
          <label>{{ $l("Nickname") }}<input v-model="profile.name" /></label>
          <div v-for="(a, i) in profile.addresses" class="row line">
            {{ $l(a)
            }}<button @click="profile.addresses.splice(i, 1)">
              {{ $l("Remove") }}
            </button>
          </div>
          <form
            @submit.prevent="
              if (newAddress) profile.addresses.push(newAddress);
              newAddress = '';
            "
          >
            <input
              v-model.trim="newAddress"
              :placeholder="$l('Sample address')"
              required
            /><button class="outline">{{ $l("Save address") }}</button>
          </form>
          <label
            ><input type="checkbox" v-model="profile.alerts" />
            {{ $l("Order alerts") }}</label
          ><button @click="clear">{{ $l("Clear shopping profile") }}</button>
        </details>
        <RouterLink to="/wishlist"
          >{{ t("Wishlist", "পছন্দ") }} ({{ $l(s.wishes.length) }})</RouterLink
        ></template
      >
      <Inbox />
      <h2>{{ t("Track orders", "অর্ডার দেখুন") }}</h2>
      <p>
        {{
          t(
            "This browser only. Simulate fulfillment in Pharmacy manager → Orders.",
            "শুধু এই ব্রাউজারে। ম্যানেজার থেকে অবস্থা বদলান।",
          )
        }}
      </p>
      <RouterLink v-if="!s.orders.length" to="/shop">{{
        t("No orders yet · Browse shop", "অর্ডার নেই · দোকান দেখুন")
      }}</RouterLink>
      <div class="line" v-for="o in s.orders" :key="o.id">
        <div class="row">
          <b>#{{ $l(o.id) }} · {{ money(o.total) }}</b
          >{{
            $l(
              o.refunded
                ? "Refunded"
                : o.cancelled
                  ? "Cancelled"
                  : t(...steps[o.stage]),
            )
          }}
        </div>
        <p v-if="o.rejection">{{ $l("Rejected") }} · {{ o.rejection }}</p>
        <p>{{ $l(o.day) }} · {{ $l(o.method) }} · {{ $l(o.driver || "") }}</p>
        <p v-for="i in o.items">{{ $l(i.name) }} × {{ $l(i.n) }}</p>
        <details v-if="o.timeline">
          <summary>{{ t("Order timeline", "অর্ডারের ইতিহাস") }}</summary>
          <p v-for="event in o.timeline">
            {{
              new Date(event.at).toLocaleString(bengali ? "bn-BD" : "en-GB")
            }}
            · {{ event.cancel ? $l("Cancelled") : t(...steps[event.stage]) }}
          </p>
        </details>
        <progress v-if="!o.cancelled" :value="o.stage + 1" max="6"></progress>
        <div class="flex gap-4 flex-wrap mt-3">
          <button @click="invoice = invoice === o ? null : o">
            {{ t("Invoice", "চালান") }}
          </button>
          <button
            v-if="!closed(o) && o.stage < 3"
            @click="act(() => advance(o, true))"
          >
            {{ t("Cancel", "বাতিল") }}
          </button>
          <button @click="again(o)">
            {{ t("Reorder", "আবার কিনুন") }}</button><button
            v-if="o.paid && !o.refunded && !o.request"
            @click="o.request = 'Review requested'"
          >
            {{ t("Request return", "ফেরতের আবেদন") }}
          </button>
        </div>
        <p v-if="o.request && !o.refunded">{{ $l(o.request) }}</p>
        <details v-if="o.paid && !o.refunded">
          <summary>
            {{ t("Repeat order reminder", "পুনরায় অর্ডারের স্মারক") }}
          </summary>
          <p>
            {{
              t(
                "Local reminders only. Review each order before checkout.",
                "শুধু স্থানীয় স্মারক। প্রতিবার অর্ডার যাচাই করুন।",
              )
            }}
          </p>
          <select
            :value="o.repeat || 0"
            @change="
              o.repeat = Number($event.target.value);
              o.next = o.repeat ? date(o.repeat) : null;
            "
          >
            <option v-for="n in [0, 7, 14, 30, 60]" :value="n">
              {{ n ? $l(n) + t(" days", " দিন") : t("Off", "বন্ধ") }}
            </option>
          </select>
          <p v-if="o.next">
            {{ $l(o.next) }}
            <button
              v-if="o.next <= date()"
              @click="
                again(o);
                o.next = date(o.repeat);
              "
            >
              {{ t("Review cart", "কার্ট দেখুন") }}
            </button>
          </p>
        </details>
        <Receipt v-if="invoice === o" :order="o" />
      </div>
    </template>
    <template v-else
      ><h2>{{ t("Help center", "সহায়তা") }}</h2>
      <Support />
      <details open>
        <summary>
          {{ t("Can I buy products here?", "এখানে কেনা যাবে?") }}
        </summary>
        <p>
          {{
            t(
              "This is a practice shop. No payments, real prescriptions or delivery.",
              "শুধু নমুনা দোকান। কোনো পেমেন্ট বা ডেলিভারি নেই।",
            )
          }}
        </p>
      </details>
      <details>
        <summary>{{ t("How much is delivery?", "ডেলিভারি খরচ কত?") }}</summary>
        <p>
          {{ t("Dhaka", "ঢাকা") }} {{ money(db.settings.city) }} ·
          {{ t("Outside Dhaka", "ঢাকার বাইরে") }}
          {{ money(db.settings.outside) }}
        </p>
      </details>
      <details>
        <summary>{{ t("How do I clear my data?", "তথ্য কীভাবে মুছব?") }}</summary>
        <button class="outline" @click="clear">
          {{ t("Clear shopping profile", "প্রোফাইল মুছুন") }}
        </button>
      </details>
    </template>
  </section>
</template>
<style>
.service input:not([type="checkbox"]),
.service select {
  display: block;
  width: 100%;
  background: #f8fbfa;
  color: #173634;
  border: 1px solid #d4e4e2;
  border-radius: 10px;
  margin: 9px 0 16px;
  padding: 12px;
}
.service button:not(.primary) {
  color: var(--g);
}
.service label {
  font-weight: 650;
}
.service .row {
  flex-wrap: wrap;
}
</style>
