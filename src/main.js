import App from "./App.vue";
import { local, setupInputLocale } from "./locale";
import "@fontsource-variable/noto-sans-bengali";
import { createApp } from "vue";
import { createPinia } from "pinia";
import { createRouter, createWebHashHistory } from "vue-router";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";

setupInputLocale();
const router = createRouter({
  history: createWebHashHistory(),
  routes: [{ path: "/:page?/:id?", component: App }],
  scrollBehavior: () => ({ top: 0 }),
});
import { RouterView } from "vue-router";
const app = createApp(RouterView);
app.config.globalProperties.$l = local;
app.use(createPinia()).use(router).mount("#app");

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("/offline.js", { updateViaCache: "none" })
    .catch(() => console.warn("Offline cache unavailable"));
}
