import { defineConfig } from "oxlint";
import solid from "eslint-plugin-solid/configs/v2";

export default defineConfig({
  jsPlugins: ["eslint-plugin-solid"],
  plugins: ["oxc", "typescript", "unicorn", "import"],
  categories: { correctness: "error", suspicious: "error" },
  rules: {
    "import/no-cycle": "error",
    "import/no-named-as-default": "off",
    "import/no-unassigned-import": "off",
  },
  overrides: [
    {
      files: ["packages/core/src/specs/**", "packages/core/src/adapters/**"],
      excludeFiles: ["**/*.test.ts"],
      rules: {
        "no-restricted-imports": [
          "error",
          { paths: [{ name: "../index.ts", message: "Import the file that defines it." }] },
        ],
      },
    },
    {
      files: ["packages/solid/**", "apps/**"],
      excludeFiles: ["apps/{help-center,team-chat}/**"],
      rules: solid.rules,
    },
    {
      files: ["packages/react/**", "apps/{help-center,team-chat}/**"],
      plugins: ["react"],
      rules: {
        "react/react-in-jsx-scope": "off",
        "no-underscore-dangle": ["error", { allow: ["__REACT_DEVTOOLS_GLOBAL_HOOK__"] }],
      },
    },
    {
      files: ["apps/team-whiteboard/src/sync/tabs.ts"],
      rules: { "unicorn/require-post-message-target-origin": "off" },
    },
    {
      files: ["packages/react/src/file-viewer/pdf.tsx"],
      plugins: ["react"],
      rules: { "react/iframe-missing-sandbox": "off" },
    },
  ],
});
