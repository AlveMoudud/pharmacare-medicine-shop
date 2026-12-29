import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwind from "@tailwindcss/vite";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const offline = {
  name: "offline-pharmacy",
  apply: "build",
  enforce: "post",
  generateBundle(_, bundle) {
    const paths = Object.keys(bundle)
      .filter((p) => p.startsWith("assets/"))
      .map((p) => "/" + p);
    paths.push(
      "/",
      "/hero.png",
      "/items.png",
      "/pharmacy.svg",
      "/manifest.webmanifest",
    );
    const code = readFileSync("src/offline-worker.js", "utf8");
    const version = createHash("sha256")
      .update(paths.join(",") + code)
      .digest("hex")
      .slice(0, 14);
    this.emitFile({
      type: "asset",
      fileName: "offline.js",
      source:
        "const paths=" +
        JSON.stringify(paths) +
        ',cacheName="pharmacare-' +
        version +
        '";\n' +
        code,
    });
  },
};
export default defineConfig({ plugins: [vue(), tailwind(), offline] });
