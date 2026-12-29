import { ref, computed, watch } from "vue";
import { bengali, products } from "./ledger";
import { groups } from "./catalog";
import dictionary from "./bn.json";
export { bengali };
watch(
  bengali,
  (on) => {
    document.documentElement.lang = on ? "bn" : "en";
    document.title = on
      ? "ফার্মাকেয়ার | অনলাইন ফার্মেসি"
      : "PharmaCare | Online pharmacy";
    try {
      localStorage.setItem("pc-bn", JSON.stringify(on));
    } catch {}
  },
  { immediate: true },
);
const words = computed(
  () =>
    new Map(
      [
        ...Object.entries(dictionary),
        ...products.filter((p) => p.bn).map((p) => [p.name, p.bn]),
        ...groups,
      ].map(([en, bn]) => [en.toLowerCase(), bn]),
    ),
);
const digits = (s) => s.replace(/[0-9]/g, (n) => "০১২৩৪৫৬৭৮৯"[n]);
export function local(value) {
  if (!bengali.value || value == null) return value;
  const s = String(value);
  if (words.value.has(s.toLowerCase())) return words.value.get(s.toLowerCase());

  if (/^[৳\d.,: /-]+$/.test(s)) return digits(s);
  if (s.startsWith("PO #")) return "ক্রয়াদেশ #" + digits(s.slice(4));
  if (s.includes(" #") && !s.startsWith("Outstanding payment")) {
    const [label, id] = s.split(" #");
    if (words.value.has(label.toLowerCase()))
      return local(label) + " #" + digits(id);
  }
  if (s.startsWith("difference ")) return "পার্থক্য " + digits(s.slice(11));
  if (s.startsWith("Check row "))
    return (
      "সারি " +
      digits(s.match(/[0-9]+/)?.[0] || "") +
      " যাচাই করুন। নাম, ব্র্যান্ড, ধরন, আলাদা SKU ও সঠিক দাম দিন।"
    );
  if (s.startsWith("· ")) return "· " + local(s.slice(2));
  if (/^\d+ left$/.test(s)) return digits(s.split(" ")[0]) + " বাকি";
  if (s.startsWith("expiry ")) return "মেয়াদ " + digits(s.slice(7));
  for (const prefix of [
    "Review sample #",
    "Order #",
    "Return request #",
    "Outstanding payment · PO #",
    "Full refund #",
    "Supplier payment #",
    "Received PO #",
    "Return to supplier #",
    "Check availability:",
    "Counted cash in taka. Expected",
    "Approved demo prescription required for",
    "Check row",
  ]) {
    if (s.startsWith(prefix))
      return dictionary[prefix] + " " + local(s.slice(prefix.length).trim());
  }
  if (s.includes(" · ")) return s.split(" · ").map(local).join(" · ");
  return s;
}
export const ask = (message, initial = "") => {
  const response = window.prompt(local(message), initial);
  return response?.replace(/[০-৯]/g, (n) => "০১২৩৪৫৬৭৮৯".indexOf(n)) ?? null;
};
export const confirmAction = (message) => window.confirm(local(message));

// Normalize Bengali digits before a native number field discards them.
export const asciiDigits = (value) =>
  String(value).replace(/[০-৯]/g, (c) => "০১২৩৪৫৬৭৮৯".indexOf(c));
export function setupInputLocale() {
  document.addEventListener(
    "beforeinput",
    (e) => {
      const el = e.target;
      if (
        !e.cancelable ||
        el.type !== "number" ||
        !e.data ||
        !/[০-৯]/.test(e.data)
      )
        return;
      e.preventDefault();
      const value = asciiDigits(e.data);
      if (
        document.queryCommandSupported?.("insertText") &&
        document.execCommand("insertText", false, value)
      )
        return;
      el.value += value;
      el.dispatchEvent(new Event("input", { bubbles: true }));
    },
    true,
  );
  function validate(el) {
    if (!el?.setCustomValidity) return;
    el.setCustomValidity("");
    if (!bengali.value || el.validity.valid) return;
    const v = el.validity;
    el.setCustomValidity(
      v.valueMissing
        ? "এই তথ্যটি আবশ্যক।"
        : v.rangeUnderflow
          ? "সর্বনিম্ন মান " + digits(el.min)
          : v.rangeOverflow
            ? "সর্বোচ্চ মান " + digits(el.max)
            : v.tooShort
              ? "কমপক্ষে " + digits(String(el.minLength)) + " অক্ষর লিখুন।"
              : "সঠিক মান লিখুন।",
    );
  }
  document.addEventListener("invalid", (e) => validate(e.target), true);
  for (const event of ["input", "change"])
    document.addEventListener(
      event,
      (e) => e.target.setCustomValidity?.(""),
      true,
    );
  watch(bengali, () =>
    document
      .querySelectorAll("input,select,textarea")
      .forEach((el) => el.setCustomValidity("")),
  );
}
