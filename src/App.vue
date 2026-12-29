<script setup>
import { ref, computed, watch, onMounted } from "vue";
import { useRouter, useRoute } from "vue-router";
import {
  Pill,
  Bandage,
  Activity,
  Droplets,
  Sparkles,
  Box,
  ShoppingBag,
  Globe,
  Headphones,
  Search,
  Heart,
  UserRound,
  ArrowRight,
  FileUp,
  Truck,
  House,
  Grid2X2,
  X,
  Plus,
  Minus,
  Trash2,
} from "lucide-vue-next";
import { defineAsyncComponent } from "vue";
const Manager = defineAsyncComponent(() => import("./Manager.vue"));
import { warning, db } from "./ledger";
import { useShop, groups, products as all } from "./shop";
import { local as $lSafe, asciiDigits } from "./locale";
import Theme from "./Theme.vue";
import Product from "./Product.vue";
import Services from "./Services.vue";
const s = useShop(),
  t = s.t,
  route = useRoute(),
  router = useRouter();
watch(
  () => s.bn,
  (b) => (document.documentElement.lang = b ? "bn" : "en"),
  { immediate: true },
);
const offline = ref(!navigator.onLine);
window.addEventListener("online", () => (offline.value = false));
window.addEventListener("offline", () => (offline.value = true));
const page = computed(() => route.params.page || "home");
const products = computed(() => all.filter((p) => p.active && p.online));
const current = computed(() =>
  products.value.find((p) => p.id === Number(route.params.id)),
);
const discounted = ref(false);
const minPrice = ref(""),
  maxPrice = ref(""),
  stockOnly = ref(false),
  rxOnly = ref(false);
const recent = computed(() =>
  db.recent
    .map((id) => products.value.find((p) => p.id === id))
    .filter(Boolean),
);
watch(
  current,
  (p) => {
    if (p && page.value === "product")
      db.recent = [p.id, ...db.recent.filter((id) => id !== p.id)].slice(0, 4);
  },
  { immediate: true },
);
const popularity = computed(() => {
  const n = {};
  for (const o of db.orders)
    if (o.paid && !o.refunded)
      for (const i of o.items) n[i.id] = (n[i.id] || 0) + i.n;
  return n;
});
const icons = [Pill, Bandage, Activity, Droplets, Sparkles, Box];
const brands = computed(() => [...new Set(products.value.map((p) => p.brand))]);
const q = ref(""),
  focused = ref(false),
  sort = ref(""),
  brand = ref(""),
  group = ref(""),
  form = ref(""),
  loading = ref(true),
  dialog = ref();
onMounted(() => {
  setTimeout(() => (loading.value = false), 250);
});
watch(
  () => route.fullPath,
  () => {
    s.drawer = false;
    focused.value = false;
    q.value = route.query.q || "";
    group.value = route.query.category ?? "";
    brand.value = route.query.brand || "";
    form.value = sort.value = minPrice.value = maxPrice.value = "";
    discounted.value = stockOnly.value = rxOnly.value = false;
  },
  { immediate: true },
);
watch(
  () => s.drawer,
  (v) => (v ? dialog.value.showModal() : dialog.value.close()),
);
const matches = computed(() =>
  products.value.filter((p) =>
    [
      p.name,
      asciiDigits(p.bn),
      asciiDigits(p.sku),
      p.bn,
      p.sku,
      p.generic,
      p.barcode,
      p.brand,
      p.type,
      ...groups[p.group],
      p.variant,
      p.strength,
      $lSafe(p.generic),
      $lSafe(p.brand),
    ]
      .join(" ")
      .toLowerCase()
      .includes(asciiDigits(q.value.trim()).toLowerCase()),
  ),
);
const list = computed(() => {
  if (page.value === "wishlist")
    return products.value.filter((p) => s.wishes.includes(p.id));
  const items = matches.value.filter(
    (p) =>
      (group.value === "" || p.group == group.value) &&
      (!brand.value || p.brand === brand.value) &&
      (!form.value || p.type === form.value) &&
      (!minPrice.value || p.price >= minPrice.value) &&
      (maxPrice.value === "" || p.price <= maxPrice.value) &&
      (!stockOnly.value || p.stock > 0) &&
      (!rxOnly.value || p.rx) &&
      (!discounted.value || p.mrp > p.price),
  );
  return sort.value
    ? items.sort((a, b) =>
        sort.value === "new"
          ? b.id - a.id
          : sort.value === "popular"
            ? (popularity.value[b.id] || 0) - (popularity.value[a.id] || 0)
            : sort.value === "az"
              ? s.name(a).localeCompare(s.name(b))
              : (a.price - b.price) * Number(sort.value),
      )
    : items;
});
function search() {
  if (q.value.trim())
    db.searches = [
      q.value.trim(),
      ...db.searches.filter((x) => x !== q.value.trim()),
    ].slice(0, 4);
  focused.value = false;
  router.push({ path: "/shop", query: { q: q.value.trim() } });
}
function reset() {
  q.value =
    group.value =
    brand.value =
    form.value =
    sort.value =
    minPrice.value =
    maxPrice.value =
      "";
  discounted.value = stockOnly.value = rxOnly.value = false;
  router.push("/shop");
}
</script>
<template>
  <div
    class="bg-amber-100 text-amber-950 text-center p-2"
    v-if="offline"
    role="status"
  >
    {{
      t(
        "Offline · Changes stay in this browser",
        "অফলাইন · পরিবর্তন এই ব্রাউজারে থাকবে",
      )
    }}
  </div>
  <div v-if="warning">{{ $l(warning) }}</div>
  <Manager v-if="page === 'admin'" :key="route.params.id" /><template v-else>
    <div class="strip">
      <div class="wrap row">
        <span
          ><Truck />{{
            t("Demo storefront · No real orders", "নমুনা দোকান · বাস্তব অর্ডার নয়")
          }}</span
        >
        <div class="flex gap-3">
          <Theme />
          <RouterLink class="desktop" to="/admin">{{
            t("Pharmacy manager", "ম্যানেজার")
          }}</RouterLink><RouterLink class="desktop" to="/tracking"
            ><span v-if="db.profile.alerts && s.orders.length">{{
              $l(s.orders.length)
            }}</span
            >{{ t("Track order", "অর্ডার দেখুন") }}</RouterLink
          ><button @click="s.bn = !s.bn">
            <Globe />{{ $l(s.bn ? "English" : "বাংলা") }}
          </button>
        </div>
      </div>
    </div>
    <header>
      <div class="wrap row">
        <RouterLink class="logo" to="/"
          ><i>+</i>{{ $l("Pharma") }}<em>{{ $l("Care") }}</em></RouterLink
        >
        <form class="search" @submit.prevent="search">
          <div class="suggest" v-if="focused && !q && db.searches.length">
            <a
              v-for="term in db.searches"
              @pointerdown.prevent
              @click="
                q = term;
                search();
              "
              >{{ $l(term) }}</a><button
              @pointerdown.prevent
              @click="db.searches = []"
            >
              {{ $l("Clear history") }}
            </button>
          </div>
          <Search /><input
            v-model="q"
            type="search"
            @focus="focused = true"
            @blur="focused = false"
            @keydown.esc="focused = false"
            :placeholder="
              t(
                'Search medicines, brands and healthcare products',
                'ওষুধ, ব্র্যান্ড ও পণ্য খুঁজুন',
              )
            "
            :aria-label="$l('Search')"
          /><button :aria-label="$l('Submit search')"><ArrowRight /></button>
          <div v-if="focused && q.trim()" class="suggest">
            <RouterLink
              @pointerdown.prevent
              @click="focused = false"
              v-for="p in matches.slice(0, 5)"
              :key="p.id"
              :to="'/product/' + p.id"
              >{{ s.name(p) }} · ৳{{ $l(p.price) }}</RouterLink
            >
            <p v-if="!matches.length">
              {{ t("No matches", "কিছু পাওয়া যায়নি") }}
            </p>
          </div>
        </form>
        <RouterLink :aria-label="$l('Wishlist')" class="desktop" to="/wishlist"
          ><Heart />{{ $l(s.wishes.length || "") }}</RouterLink
        >
        <RouterLink class="desktop" to="/account"
          ><UserRound />{{ t("Account", "অ্যাকাউন্ট") }}</RouterLink
        >
        <button class="primary" @click="s.drawer = true">
          <ShoppingBag />{{ t("Cart", "কার্ট") }}
          <strong>{{ $l(s.count) }}</strong>
        </button>
      </div>
    </header>
    <nav class="wrap desktop">
      <RouterLink to="/"><House />{{ t("Home", "হোম") }}</RouterLink
      ><RouterLink to="/shop"
        ><Grid2X2 />{{ t("All products", "সব পণ্য") }}</RouterLink
      ><RouterLink to="/shop?category=0">{{ t("Medicines", "ওষুধ") }}</RouterLink
      ><RouterLink to="/prescription"
        ><FileUp />{{ t("Upload prescription", "প্রেসক্রিপশন দিন") }}</RouterLink
      ><RouterLink class="ml-auto" to="/help"
        ><Headphones />{{ t("Help center", "সহায়তা") }}</RouterLink
      >
    </nav>
    <main class="wrap">
      <template v-if="page === 'home'">
        <div class="row mb-4 flex-wrap">
          <label class="flex items-center gap-3"
            ><Truck />{{ t("Deliver to", "ডেলিভারি এলাকা")
            }}<select v-model="db.profile.city" class="py-1">
              <option :value="true">{{ $l("Dhaka") }}</option>
              <option :value="false">{{ $l("Outside Dhaka") }}</option>
            </select></label
          ><span>{{
            s.bn ? db.settings.announcementBn : db.settings.announcement
          }}</span>
        </div>
        <section class="hero">
          <div>
            <small
              ><span>✦</span>
              {{ t("YOUR ONLINE PHARMACY", "আপনার অনলাইন ফার্মেসি") }}</small
            >
            <h1>
              {{ t("Everyday health,", "প্রতিদিনের স্বাস্থ্য,") }}<br /><em>{{
                t("made simple.", "আরও সহজ।")
              }}</em>
            </h1>
            <p>
              {{
                t(
                  "Find medicines, personal care and everyday essentials in one place.",
                  "ওষুধ, ব্যক্তিগত যত্ন ও নিত্যপ্রয়োজনীয় পণ্য এক জায়গায়।",
                )
              }}
            </p>
            <div class="flex gap-3 flex-wrap">
              <RouterLink class="primary" to="/shop"
                >{{ t("Shop now", "কেনাকাটা করুন") }}<ArrowRight /></RouterLink
              ><RouterLink class="outline" to="/prescription"
                ><FileUp />{{
                  t("Upload prescription", "প্রেসক্রিপশন দিন")
                }}</RouterLink
              >
            </div>
          </div>
        </section>
        <div class="row heading">
          <h2>{{ t("Shop by category", "বিভাগ অনুযায়ী কিনুন") }}</h2>
          <RouterLink to="/shop"
            >{{ t("View all", "সব দেখুন") }} <ArrowRight
          /></RouterLink>
        </div>
        <div class="categories">
          <RouterLink
            v-for="(g, i) in groups"
            :key="i"
            :to="'/shop?category=' + i"
            ><i><component :is="icons[i] || Box" /></i>{{ t(...g) }}</RouterLink
          >
        </div>
        <template
          v-for="(set, i) in [
            products
              .filter((p) => p.group === 0 && p.stock)
              .sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
              .slice(0, 4),
            products
              .filter((p) => p.group !== 0 && p.stock)
              .sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
              .slice(0, 4),
          ]"
          :key="i"
        >
          <div class="row heading">
            <h2>
              {{
                $l(
                  i
                    ? t("Popular healthcare", "জনপ্রিয় স্বাস্থ্যপণ্য")
                    : t("Featured medicines", "নির্বাচিত ওষুধ"),
                )
              }}
            </h2>
            <RouterLink :to="i ? '/shop' : '/shop?category=0'"
              >{{ t("View all", "সব দেখুন") }}<ArrowRight
            /></RouterLink>
          </div>
          <div class="cards">
            <template v-if="loading"
              ><div
                v-for="n in 4"
                :key="n"
                class="animate-pulse bg-emerald-50 rounded-xl h-64"
              ></div></template
            ><Product v-else v-for="p in set" :key="p.id" :p="p" />
          </div>
        </template>
        <section class="support row">
          <div>
            <small>{{ t("DEMO OFFER", "নমুনা অফার") }}</small>
            <h3>
              {{ $l(db.settings.percent) }}%
              {{ t("off with code", "ছাড়ের কোড") }}
              {{ $l(db.settings.coupon) }}
            </h3>
          </div>
          <RouterLink class="outline" to="/shop"
            >{{ t("Shop now", "কেনাকাটা করুন") }} →</RouterLink
          >
        </section>
        <template v-if="recent.length"
          ><h2 class="heading">{{ t("Recently viewed", "সম্প্রতি দেখা") }}</h2>
          <div class="cards">
            <Product v-for="p in recent" :key="p.id" :p="p" /></div
        ></template>
        <h2 class="heading">
          {{ t("Shop by manufacturer", "প্রস্তুতকারক অনুযায়ী কিনুন") }}
        </h2>
        <div class="flex flex-wrap gap-3">
          <RouterLink
            class="outline grow justify-center"
            v-for="b in brands"
            :key="b"
            :to="{ path: '/shop', query: { brand: b } }"
            >{{ $l(b) }}</RouterLink
          >
        </div>
      </template>
      <template v-else-if="['shop', 'wishlist'].includes(page)">
        <h2 class="heading">
          {{
            $l(
              page === "shop"
                ? t("All products", "সব পণ্য")
                : t("Wishlist", "পছন্দের তালিকা"),
            )
          }}
          ({{ $l(list.length) }})
        </h2>
        <div v-if="page === 'shop'" class="filters">
          <select v-model="group" :aria-label="$l('Category')">
            <option value="">{{ t("All categories", "সব বিভাগ") }}</option>
            <option v-for="(g, i) in groups" :key="i" :value="String(i)">
              {{ t(...g) }}
            </option>
          </select>
          <select v-model="brand" :aria-label="$l('Manufacturer')">
            <option value="">{{ t("All brands", "সব ব্র্যান্ড") }}</option>
            <option :value="b" v-for="b in brands" :key="b">{{ $l(b) }}</option>
          </select>
          <select v-model="form" :aria-label="$l('Type')">
            <option value="">{{ t("All types", "সব ধরন") }}</option>
            <option
              :value="f"
              v-for="f in new Set(products.map((p) => p.type))"
              :key="f"
            >
              {{ $l(f) }}
            </option>
          </select>
          <select v-model="sort" :aria-label="$l('Sort')">
            <option value="">{{ t("Featured", "নির্বাচিত") }}</option>
            <option value="1">{{ t("Lowest price", "কম দাম") }}</option>
            <option value="-1">{{ t("Highest price", "বেশি দাম") }}</option>
            <option value="new">{{ t("Newest", "নতুন") }}</option>
            <option value="popular">
              {{ t("Best selling", "সর্বাধিক বিক্রি") }}
            </option>
            <option value="az">{{ $l("A–Z") }}</option></select
          ><input
            type="number"
            v-model="minPrice"
            min="0"
            :placeholder="$l('Min ৳')"
            class="w-24 p-3 border border-teal-100 rounded-lg"
          /><input
            type="number"
            v-model="maxPrice"
            min="0"
            :placeholder="$l('Max ৳')"
            class="w-24 p-3 border border-teal-100 rounded-lg"
          /><label
            ><input type="checkbox" v-model="stockOnly" />
            {{ t("In stock", "মজুত আছে") }}</label
          ><label
            ><input type="checkbox" v-model="discounted" />
            {{ t("On sale", "ছাড় আছে") }}</label
          ><label
            ><input type="checkbox" v-model="rxOnly" /> {{ $l("Rx") }}</label
          ><button @click="reset">
            {{ t("Clear filters", "ফিল্টার মুছুন") }}
          </button>
        </div>
        <div class="cards">
          <Product v-for="p in list" :key="p.id" :p="p" />
        </div>
        <button class="outline" v-if="!list.length" @click="reset">
          {{ t("Browse all products", "সব পণ্য দেখুন") }}
        </button>
      </template>
      <Product v-else-if="page === 'product' && current" :p="current" detail />
      <Services v-else :key="page" :page="page" />
      <section class="support row">
        <div>
          <h3>
            {{ t("Need help with your order?", "অর্ডার নিয়ে সাহায্য দরকার?") }}
          </h3>
          <p>
            {{
              t(
                "Explore answers about shopping and delivery.",
                "কেনাকাটা ও ডেলিভারি সম্পর্কে জানুন।",
              )
            }}
          </p>
        </div>
        <RouterLink class="outline" to="/help"
          ><Headphones />{{ t("Help center", "সহায়তা") }}</RouterLink
        >
      </section>
    </main>
    <footer>
      <div class="wrap">
        <div class="row flex-wrap">
          <button @click="db.profile.newsletter = !db.profile.newsletter">
            {{
              $l(
                db.profile.newsletter
                  ? t("Newsletter saved ✓", "সংরক্ষিত ✓")
                  : t("Newsletter · demo opt-in", "নিউজলেটার · ডেমো"),
              )
            }}</button><b>{{ $l("© PharmaCare") }}</b
          ><RouterLink to="/tracking">{{
            t("Track order", "অর্ডার দেখুন")
          }}</RouterLink
          ><RouterLink to="/account">{{ t("Account", "অ্যাকাউন্ট") }}</RouterLink
          ><RouterLink to="/admin">{{
            t("Pharmacy manager", "ডেমো অ্যাডমিন")
          }}</RouterLink>
        </div>
        <p>
          {{
            t(
              "Demo only. Packaging images are illustrations. Prices and availability are examples.",
              "শুধু নমুনা। পণ্যের ছবি, দাম ও মজুত উদাহরণ হিসেবে দেখানো হয়েছে।",
            )
          }}
        </p>
      </div>
    </footer>
    <div class="mobile">
      <RouterLink to="/"><House />{{ t("Home", "হোম") }}</RouterLink
      ><RouterLink to="/shop"><Grid2X2 />{{ t("Shop", "দোকান") }}</RouterLink
      ><RouterLink to="/wishlist"><Heart />{{ t("Saved", "পছন্দ") }}</RouterLink
      ><RouterLink to="/account"
        ><UserRound />{{ t("Account", "অ্যাকাউন্ট") }}</RouterLink
      >
    </div>
    <dialog
      ref="dialog"
      @close="s.drawer = false"
      @click.self="s.drawer = false"
    >
      <div class="p-6 min-h-full">
        <div class="row">
          <h2>{{ t("Your cart", "কার্ট") }} ({{ $l(s.count) }})</h2>
          <button :aria-label="$l('Close')" @click="s.drawer = false">
            <X />
          </button>
        </div>
        <div class="line row" v-for="p in s.lines" :key="p.id">
          <div>
            {{ s.name(p) }}
            <p>৳{{ $l(s.cart[p.id] * p.price) }}</p>
          </div>
          <div class="qty">
            <button :aria-label="$l('Decrease')" @click="s.change(p, -1)">
              <Minus /></button
            >{{ $l(s.cart[p.id])
            }}<button
              :aria-label="$l('Increase')"
              :disabled="s.cart[p.id] >= p.stock"
              @click="s.change(p, 1)"
            >
              <Plus />
            </button>
          </div>
          <button :aria-label="$l('Remove')" @click="s.cart[p.id] = 0">
            <Trash2 />
          </button>
        </div>
        <template v-if="s.count"
          ><h3 class="my-6">{{ t("Subtotal", "মোট") }} · ৳{{ $l(s.total) }}</h3>
          <RouterLink @click="s.drawer = false" class="primary" to="/checkout"
            >{{ t("Checkout", "চেকআউট") }}<ArrowRight /></RouterLink
        ></template>
        <p v-else>{{ t("Your cart is empty", "কার্ট খালি") }}</p>
      </div>
    </dialog>
  </template>
  <div role="status" v-if="s.message" class="toast">{{ $l(s.message) }}</div>
</template>
