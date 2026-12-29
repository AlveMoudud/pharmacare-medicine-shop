import { reactive, watch } from "vue";
import medicines from "./products.json";
export const groups = reactive(
  JSON.parse(localStorage.getItem("pc-groups") || "null") || [
    ["Medicines", "ওষুধ"],
    ["First aid", "প্রাথমিক চিকিৎসা"],
    ["Devices", "যন্ত্রপাতি"],
    ["Personal care", "ব্যক্তিগত যত্ন"],
    ["Hygiene", "স্বাস্থ্যবিধি"],
    ["Daily living", "দৈনন্দিন ব্যবহার"],
  ],
);
watch(groups, () => localStorage.setItem("pc-groups", JSON.stringify(groups)), {
  deep: true,
});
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
  "নাপা ৫০০ মি.গ্রা.",
  "নাপা এক্সট্রা",
  "সেকলো ২০ মি.গ্রা. ক্যাপসুল",
  "হিস্টাসিন সিরাপ",
  "ওআরএস স্যালাইন",
  "ফানজিডাল",
  "স্যাভলন",
  "সালবুটামল",
];
export const seed = [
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
