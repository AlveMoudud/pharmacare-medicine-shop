import { defineStore } from "pinia";
import { ref, computed, watch } from "vue";
import medicines from "./products.json";
export const groups = [
  ["Medicines", "ওষুধ"],
  ["First aid", "প্রাথমিক চিকিৎসা"],
  ["Devices", "যন্ত্রপাতি"],
  ["Personal care", "ব্যক্তিগত যত্ন"],
  ["Hygiene", "স্বাস্থ্যবিধি"],
  ["Daily living", "দৈনন্দিন ব্যবহার"],
];
const extras = [
  ["Digital thermometer", "ডিজিটাল থার্মোমিটার", 2, 320, "Thermometer"],
  ["Gauze roll", "গজ ব্যান্ডেজ", 1, 55, "Bandage"],
  ["Surgical mask", "সার্জিক্যাল মাস্ক", 4, 12, "Mask"],
  ["Cotton pads", "কটন প্যাড", 3, 110, "Pack"],
  ["Hot water bottle", "গরম পানির ব্যাগ", 3, 380, "Bottle"],
  ["Adhesive bandages", "আঠালো ব্যান্ডেজ", 1, 65, "Pack"],
  ["Blood pressure monitor", "রক্তচাপ মাপার যন্ত্র", 2, 2450, "Monitor"],
  ["Weekly pill box", "সাপ্তাহিক ওষুধের বাক্স", 5, 185, "Organizer"],
];
const names = [
  "নাপা ৫০০",
  "নাপা এক্সট্রা",
  "সেকলো ২০",
  "হিস্টাসিন সিরাপ",
  "ওআরএস স্যালাইন",
  "ফানজিডাল",
  "স্যাভলন",
  "সালবুটামল",
];
export const products = [
  ...medicines.map((p, i) => ({ ...p, bn: names[i], group: i === 6 ? 1 : 0 })),
  ...extras.map(([name, bn, group, price, type], i) => ({
    name,
    bn,
    group,
    price,
    type,
    id: i + 9,
    brand: "PharmaCare",
    stock: 24,
  })),
];
function saved(key, initial) {
  let value = initial;
  try {
    value = JSON.parse(localStorage.getItem(key)) ?? initial;
  } catch {}
  const state = ref(value);
  watch(
    state,
    (v) => {
      try {
        localStorage.setItem(key, JSON.stringify(v));
      } catch {}
    },
    { deep: true },
  );
  return state;
}
export const useShop = defineStore("shop", () => {
  const cart = saved("pc-cart", {}),
    wishes = saved("pc-wishes", []),
    bn = saved("pc-bn", false),
    orders = saved("pc-orders", []);
  const t = (a, b) => (bn.value ? b : a);
  const name = (p) => t(p.name, p.bn);
  const lines = computed(() => products.filter((p) => cart.value[p.id]));
  const count = computed(() =>
    lines.value.reduce((a, p) => a + cart.value[p.id], 0),
  );
  const total = computed(() =>
    lines.value.reduce((a, p) => a + p.price * cart.value[p.id], 0),
  );
  const message = ref(""),
    drawer = ref(false),
    signed = ref(false);
  let timer;
  function notify(text) {
    message.value = text;
    clearTimeout(timer);
    timer = setTimeout(() => (message.value = ""), 1900);
  }
  function change(p, n) {
    const old = cart.value[p.id] || 0;
    cart.value[p.id] = Math.min(p.stock, Math.max(0, old + n));
    if (n > 0 && !drawer.value) notify(t("Added to cart", "কার্টে যোগ হয়েছে"));
  }
  function wish(id) {
    if (wishes.value.includes(id))
      wishes.value = wishes.value.filter((x) => x !== id);
    else {
      wishes.value.push(id);
      notify(t("Saved to wishlist", "পছন্দে রাখা হয়েছে"));
    }
  }
  return {
    cart,
    wishes,
    bn,
    orders,
    t,
    name,
    lines,
    count,
    total,
    message,
    drawer,
    signed,
    notify,
    change,
    wish,
  };
});
