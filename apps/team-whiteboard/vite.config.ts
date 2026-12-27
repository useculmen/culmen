import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  plugins: [solid()],
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
});
