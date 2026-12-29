import { createApp } from "vue";
import { createPinia } from "pinia";
import { createRouter, createWebHashHistory } from "vue-router";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
import App from "./App.vue";
const router = createRouter({
  history: createWebHashHistory(),
  routes: [{ path: "/:page?/:id?", component: App }],
  scrollBehavior: () => ({ top: 0 }),
});
import { RouterView } from "vue-router";
createApp(RouterView).use(createPinia()).use(router).mount("#app");
