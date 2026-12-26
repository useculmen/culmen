import { existsSync, globSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname } from "node:path";
import solid from "@solidjs/vite-plugin";
import { defineConfig, type Plugin } from "vite";
import pkg from "./package.json" with { type: "json" };

const external = [...Object.keys(pkg.dependencies), ...Object.keys(pkg.peerDependencies)].map(
  (name) => new RegExp(`^${name}(/|$)`),
);

const entry = Object.fromEntries(
  globSync("src/*/index.ts").map((file) => [basename(dirname(file)), file]),
);

const styleCheck = (file: string) => {
  const id = basename(file, extname(file));
  return basename(dirname(file)) === id && existsSync(`../css/src/${id}.css`)
    ? `\nimport { expectStyles } from "@culmen/core/dev";\nif (process.env.NODE_ENV !== "production") expectStyles("${id}");\n`
    : "";
};

const checkStyles = (): Plugin => ({
  name: "check-styles",
  apply: "build",
  enforce: "pre",
  transform: {
    filter: { id: /\/packages\/solid\/src\/[^/?]+\/[^/?]+\.tsx$/ },
    handler: (code, id) => ({ code: code + styleCheck(id), map: null }),
  },
  writeBundle({ dir }) {
    if (!dir?.endsWith("dist/web")) return;
    for (const file of globSync("dist/source/*/*.jsx"))
      writeFileSync(file, readFileSync(file, "utf8") + styleCheck(file));
  },
});

export default defineConfig({
  plugins: [checkStyles(), solid({ ssr: true })],
  build: {
    outDir: "dist/web",
    lib: { entry, formats: ["es"] },
    rolldownOptions: { external },
  },
});
