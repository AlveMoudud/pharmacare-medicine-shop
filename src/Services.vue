<script setup>
import { ref, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { useShop, products } from "./shop";
defineProps({ page: String });
const s = useShop(),
  t = s.t,
  router = useRouter(),
  register = ref(false),
  fileInput = ref(),
  preview = ref(""),
  zone = ref(60);
const stages = [
  ["Placed", "গৃহীত"],
  ["Packed", "প্যাক করা হয়েছে"],
  ["Out for delivery", "পথে আছে"],
  ["Delivered", "পৌঁছেছে"],
];
function place() {
  if (!s.count) return;
  s.orders.unshift({
    id: Date.now(),
    stage: 0,
    total: s.total + zone.value,
    items: s.lines.map((p) => ({ id: p.id, n: s.cart[p.id] })),
  });
  s.cart = {};
  router.push("/tracking");
}
function release() {
  if (preview.value) URL.revokeObjectURL(preview.value);
  preview.value = "";
}
onUnmounted(release);
function select(e) {
  release();
  const file = e.target.files[0];
  if (!file) return;
  if (!["image/png", "image/jpeg"].includes(file.type) || file.size > 5000000) {
    e.target.value = "";
    s.notify(t("Choose a PNG or JPG under 5 MB", "৫ এমবির ছোট PNG বা JPG দিন"));
    return;
  }
  preview.value = URL.createObjectURL(file);
}
</script>
<template>
  <section class="panel">
    <small>{{ t("FRONTEND DEMO", "ডেমো") }}</small>
    <template v-if="page === 'prescription'">
      <h2>{{ t("Upload prescription", "প্রেসক্রিপশন দিন") }}</h2>
      <p>
        {{
          t(
            "Preview a sample image only. Nothing is uploaded or saved. Do not use personal medical documents.",
            "শুধু নমুনা ছবি দেখুন। কিছুই আপলোড বা সংরক্ষণ করা হবে না। ব্যক্তিগত চিকিৎসার নথি দেবেন না।",
          )
        }}
      </p>
      <input
        ref="fileInput"
        type="file"
        accept="image/jpeg,image/png"
        @change="select"
        aria-label="Sample prescription"
      />
      <img v-if="preview" :src="preview" class="max-h-80 mt-4" alt="Preview" />
      <button
        v-if="preview"
        @click="
          release();
          fileInput.value = '';
        "
      >
        {{ t("Remove", "মুছুন") }}
      </button>
    </template>
    <template v-else-if="page === 'checkout'">
      <h2>{{ t("Checkout", "চেকআউট") }}</h2>
      <template v-if="s.count">
        <div class="line row" v-for="p in s.lines" :key="p.id">
          {{ s.name(p) }} × {{ s.cart[p.id] }}
          <b>৳{{ p.price * s.cart[p.id] }}</b>
        </div>
        <label
          >{{ t("Delivery area", "ডেলিভারি এলাকা") }}
          <select v-model="zone">
            <option :value="60">{{ t("Dhaka", "ঢাকা") }} · ৳60</option>
            <option :value="120">
              {{ t("Outside Dhaka", "ঢাকার বাইরে") }} · ৳120
            </option>
          </select></label
        >
        <p>
          {{
            t(
              "Cash on delivery simulation. No payment or shipment.",
              "ক্যাশ অন ডেলিভারি ডেমো। টাকা বা পণ্য পাঠানো হবে না।",
            )
          }}
        </p>
        <button class="primary" @click="place">
          {{ t("Place demo order", "নমুনা অর্ডার দিন") }} · ৳{{ s.total + zone }}
        </button></template
      >
      <RouterLink v-else to="/shop">{{
        t("Cart empty · Start shopping", "কার্ট খালি · কেনাকাটা করুন")
      }}</RouterLink>
    </template>
    <template v-else-if="page === 'account' && !s.signed">
      <h2>
        {{
          register
            ? t("Create demo account", "ডেমো অ্যাকাউন্ট খুলুন")
            : t("Sign in", "প্রবেশ করুন")
        }}
      </h2>
      <p>
        {{
          t(
            "Try a temporary customer profile. No credentials required.",
            "অস্থায়ী প্রোফাইল ব্যবহার করুন। পাসওয়ার্ড লাগবে না।",
          )
        }}
      </p>
      <button class="primary" @click="s.signed = true">
        {{
          register
            ? t("Register demo profile", "নিবন্ধন করুন")
            : t("Sign in as demo customer", "ডেমো গ্রাহক হিসেবে প্রবেশ করুন")
        }}
      </button>
      <button class="block mt-5" @click="register = !register">
        {{
          register
            ? t("Back to login", "ফিরে যান")
            : t("Create account", "অ্যাকাউন্ট খুলুন")
        }}
      </button>
    </template>
    <template v-else-if="['account', 'tracking', 'admin'].includes(page)">
      <h2>
        {{
          page === "admin"
            ? t("Admin dashboard", "অ্যাডমিন প্যানেল")
            : page === "tracking"
              ? t("Track orders", "অর্ডার দেখুন")
              : t("My account", "আমার অ্যাকাউন্ট")
        }}
      </h2>
      <div v-if="page === 'account'" class="row">
        <RouterLink to="/wishlist"
          >{{ t("Wishlist", "পছন্দ") }} ({{ s.wishes.length }})</RouterLink
        ><button @click="s.signed = false">
          {{ t("Sign out", "বের হন") }}
        </button>
      </div>
      <div v-if="page === 'admin'" class="support">
        {{ products.length }} {{ t("products", "পণ্য") }} · {{ s.orders.length }}
        {{ t("orders", "অর্ডার") }} · ৳{{
          s.orders.reduce((sum, o) => sum + o.total, 0)
        }}
      </div>
      <p>
        {{
          t(
            "Demo orders on this browser only. Change delivery status in Demo admin.",
            "শুধু এই ব্রাউজারের নমুনা অর্ডার। ডেমো অ্যাডমিন থেকে অবস্থা বদলান।",
          )
        }}
      </p>
      <RouterLink v-if="!s.orders.length" to="/shop">{{
        t("No orders yet · Browse shop", "অর্ডার নেই · দোকান দেখুন")
      }}</RouterLink>
      <div v-for="order in s.orders" :key="order.id" class="line">
        <div class="row">
          <b>#{{ order.id }}</b> ৳{{ order.total }}
        </div>
        <p v-for="item in order.items" :key="item.id">
          {{ s.name(products[item.id - 1]) }} × {{ item.n }}
        </p>
        <progress :value="order.stage + 1" max="4"></progress>
        <div class="row">
          {{ t(...stages[order.stage])
          }}<button
            class="outline"
            v-if="page === 'admin' && order.stage < 3"
            @click="order.stage++"
          >
            {{ t("Next stage", "পরের ধাপ") }}
          </button>
        </div>
      </div>
    </template>
    <template v-else>
      <h2>{{ t("Help center", "সহায়তা") }}</h2>
      <details open>
        <summary>
          {{ t("Can I buy products here?", "এখানে কেনা যাবে?") }}
        </summary>
        <p>
          {{
            t(
              "This is a practice shop. Checkout creates a local example order only.",
              "এটি নমুনা দোকান। অর্ডার শুধু এই ব্রাউজারে থাকবে।",
            )
          }}
        </p>
      </details>
      <details>
        <summary>
          {{ t("How does delivery work?", "ডেলিভারি কীভাবে হয়?") }}
        </summary>
        <p>
          {{
            t(
              "Example fees are ৳60 in Dhaka and ৳120 elsewhere. No actual shipping.",
              "নমুনা ফি ঢাকায় ৳৬০, বাইরে ৳১২০। পণ্য পাঠানো হয় না।",
            )
          }}
        </p>
      </details>
      <details>
        <summary>{{ t("How do I clear my data?", "তথ্য কীভাবে মুছব?") }}</summary>
        <button
          class="outline"
          @click="
            s.cart = {};
            s.wishes = [];
            s.orders = [];
            s.notify(t('Cleared', 'মুছে ফেলা হয়েছে'));
          "
        >
          {{
            t(
              "Clear cart, wishlist and demo orders",
              "কার্ট, পছন্দ ও নমুনা অর্ডার মুছুন",
            )
          }}
        </button>
      </details>
    </template>
  </section>
</template>
