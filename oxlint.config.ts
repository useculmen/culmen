import { defineConfig } from "oxlint";
import solid from "eslint-plugin-solid/configs/v2";

export default defineConfig({
  jsPlugins: ["eslint-plugin-solid"],
  categories: { correctness: "error", suspicious: "error" },
  rules: solid.rules,
});
