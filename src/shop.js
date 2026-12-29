import { bengali } from "./locale";
import { defineStore } from "pinia";
import { ref, computed, watch } from "vue";
import { db, products } from "./ledger";
export { products } from "./ledger";
export { groups } from "./catalog";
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
    bn = bengali,
    orders = computed(() => db.orders.filter((o) => !o.pos && !o.hidden));
  const t = (a, b) => (bn.value ? b : a);
  const name = (p) => t(p.name, p.bn || p.name);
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
    if (!p.stock) return notify("Out of stock");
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
