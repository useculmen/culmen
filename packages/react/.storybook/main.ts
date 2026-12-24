import type { StorybookConfig } from "@storybook/react-vite";
import { mergeConfig } from "vite";
import { reactCompiler } from "../compiler.ts";
import solid from "../../solid/.storybook/main.ts";

const { previewAnnotations, storySorts, addons, core } = solid;

export default {
  framework: "@storybook/react-vite",
  stories: [
    "./getting-started.mdx",
    "../../solid/.storybook/tokens.mdx",
    "../../solid/.storybook/theme.mdx",
    "../src/**/*.stories.tsx",
  ],
  previewAnnotations,
  storySorts,
  addons,
  core,
  typescript: { reactDocgen: false },
  viteFinal: (config) => mergeConfig(config, { plugins: [reactCompiler()] }),
} satisfies StorybookConfig;
