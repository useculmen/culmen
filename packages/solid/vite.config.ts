import { globSync } from "node:fs";
import { basename, dirname } from "node:path";
import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vite";

const entry = Object.fromEntries(
  globSync("src/*/index.ts").map((file) => [basename(dirname(file)), file]),
);

export default defineConfig({
  plugins: [solid({ ssr: true })],
  build: {
    outDir: "dist/web",
    lib: { entry, formats: ["es"] },
    rolldownOptions: { external: [/^solid-js(\/|$)/, /^@solidjs\/web(\/|$)/] },
  },
});
