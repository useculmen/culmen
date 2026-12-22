import { defineConfig } from "oxlint";
import solid from "eslint-plugin-solid/configs/v2";

export default defineConfig({
  jsPlugins: ["eslint-plugin-solid"],
  categories: { correctness: "error", suspicious: "error" },
  overrides: [
    { files: ["packages/solid/**"], rules: solid.rules },
    {
      files: ["packages/react/**"],
      plugins: ["react"],
      rules: {
        "react/react-in-jsx-scope": "off",
      },
    },
  ],
});
