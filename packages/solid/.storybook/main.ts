import type { StorybookConfig } from "storybook-solidjs-vite";

export default {
  framework: "storybook-solidjs-vite",
  stories: ["./getting-started.mdx", "./tokens.mdx", "../src/**/*.stories.tsx"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-docs"],
  staticDirs: [{ from: "../../mcp/dist/docs", to: "/" }],
  core: { disableTelemetry: true },
} satisfies StorybookConfig;
