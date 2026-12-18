import { globSync } from "node:fs";
import { basename, dirname } from "node:path";
import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vite";
import pkg from "./package.json" with { type: "json" };

const external = [...Object.keys(pkg.dependencies), ...Object.keys(pkg.peerDependencies)].map(
  (name) => new RegExp(`^${name}(/|$)`),
);

const entry = Object.fromEntries(
  globSync("src/*/index.ts").map((file) => [basename(dirname(file)), file]),
);

export default defineConfig({
  plugins: [solid({ ssr: true })],
  build: {
    outDir: "dist/web",
    lib: { entry, formats: ["es"] },
    rolldownOptions: { external },
  },
});
