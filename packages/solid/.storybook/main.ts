import { fileURLToPath } from "node:url";
import type { StorybookConfig } from "storybook-solidjs-vite";

export default {
  framework: "storybook-solidjs-vite",
  stories: ["./getting-started.mdx", "./tokens.mdx", "../src/**/*.stories.tsx"],
  previewAnnotations: (entries = []) => [
    ...entries,
    fileURLToPath(new URL("./spec-docs.mdx", import.meta.url)),
  ],
  addons: ["@storybook/addon-a11y", "@storybook/addon-docs"],
  staticDirs: [{ from: "../../mcp/dist/docs", to: "/" }],
  core: { disableTelemetry: true },
} satisfies StorybookConfig;
