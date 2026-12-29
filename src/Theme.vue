<script setup>
import { Moon, Sun } from "lucide-vue-next";
import { ref, watch } from "vue";
import { bengali } from "./locale";
const dark = ref(localStorage.getItem("pc-theme") === "dark");
watch(
  dark,
  (v) => {
    document.documentElement.classList.toggle("night", v);
    localStorage.setItem("pc-theme", v ? "dark" : "light");
  },
  { immediate: true },
);
</script>
<template>
  <button
    @click="dark = !dark"
    :aria-label="bengali ? 'রঙের ধরন' : 'Color theme'"
    :aria-pressed="dark"
  >
    <Sun v-if="dark" /><Moon v-else />
  </button>
</template>
<style>
@media screen {
  .night {
    color-scheme: dark;
    --g: #7bdfcb;
    --line: #30484e;
  }
  .night
    :is(
      body,
      .erp,
      header,
      .mobile,
      .suggest,
      article,
      dialog,
      .panel,
      .tile,
      .erp .sheet,
      .erp .stat:not(:first-child),
      .bar,
      .ring div,
      .receipt,
      .outline,
      .heart
    ) {
    background: #142c33;
    color: #e4f3f1;
    border-color: #365057;
  }
  .night body,
  .night .erp {
    background: #0c2028;
  }
  .night
    :is(p, small, .erp p, .bar span, .erp .surface > div:first-child small) {
    color: #b0caca;
  }
  .night
    :is(
      .erp .sheet a,
      .erp button:not(.primary),
      .service button:not(.primary),
      a:hover,
      .erp .period
    ) {
    color: #82e0cf;
  }
  .night :is(.primary, .add, .logo i) {
    background: #087565;
    color: white;
  }
  .night
    :is(
      .support,
      .categories a,
      .filters select,
      .search,
      .filters input,
      .erp .tabs,
      .erp .tabs button,
      .erp .quick,
      .erp select,
      .erp input:not([type="checkbox"]),
      .service input:not([type="checkbox"]),
      .service select,
      .erp th,
      .suggest a:hover
    ) {
    background: #213b43;
    color: #def3f0;
    border-color: #406269;
  }
  .night .erp .tabs button[aria-pressed="true"] {
    background: #105d55;
  }
  .night .hero,
  .night .hero p,
  .night .hero small {
    color: #113b3b;
  }
  .night .hero em {
    color: #006d5b;
  }
  .night .erp :is(td, th, .task) {
    border-color: #33525a;
  }
  .night .erp .sheet .task,
  .night .erp .sheet .legend {
    color: #d5f2ed;
  }
  .night .erp .stat:first-child {
    background: #056451;
  }
  .night .photo {
    color: #153737;
  }
  .night .service .primary,
  .night .primary:hover {
    color: white;
  }
}
@media screen {
  html.night .erp .overview .kpis a.stat:not(:first-child),
  html.night .erp .sheet .quick a.outline,
  html.night .erp .sheet .tabs button {
    background: #1c3943 !important;
    color: #e5f6f3 !important;
    border-color: #3f5962;
  }
  html.night .erp .sheet .tabs button[aria-pressed="true"] {
    background: #106558 !important;
  }
  html.night .erp .overview .sheet {
    background: #132e38 !important;
  }
  html.night .erp .bar .flex button {
    color: #d2fcf6;
  }
}
@media screen {
  html.night body .hero :is(p, small) {
    color: #285451 !important;
  }
  html.night body main select,
  html.night body .mobile {
    background-color: #1c3943;
    color: #def3f0;
  }
  html.night .strip button,
  html.night .strip a,
  html.night .mobile a {
    color: #d9f8ee;
  }
  html.night .photo span {
    color: #0b5c52;
  }
  html.night .erp .bad,
  html.night .erp .notice {
    color: #172f35;
  }
  html.night .erp .notice button {
    color: #144238;
  }
  html.night .erp .picker button.tile {
    background: #1c3943;
    color: #e0f3ef;
  }
}
</style>
