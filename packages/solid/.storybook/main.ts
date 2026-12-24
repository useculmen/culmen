import { fileURLToPath } from "node:url";
import { categories } from "@culmen/core";
import type { StorybookConfig } from "storybook-solidjs-vite";
import { mergeConfig } from "vite";

const groups = Map.groupBy(Object.values(categories), ({ group }) => group);

export default {
  framework: "storybook-solidjs-vite",
  stories: ["./getting-started.mdx", "./tokens.mdx", "./theme.mdx", "../src/**/*.stories.tsx"],
  previewAnnotations: (entries = []) => [
    ...entries,
    fileURLToPath(new URL("./spec-docs.mdx", import.meta.url)),
  ],
  storySorts: [
    {
      method: "alphabetical",
      order: [
        "Getting started",
        ...[...groups].flatMap(([group, inside]) =>
          inside.some(({ label }) => label !== group)
            ? [group, inside.map(({ label }) => label)]
            : [group],
        ),
        "Blocks",
      ],
    },
  ],
  addons: ["@storybook/addon-a11y", "@storybook/addon-docs"],
  staticDirs: [{ from: "../../mcp/dist/docs", to: "/" }],
  core: { disableTelemetry: true },
  viteFinal: (config) => mergeConfig(config, { optimizeDeps: { exclude: ["@ui-sdk/core"] } }),
} satisfies StorybookConfig;
