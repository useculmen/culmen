import type { StorybookConfig } from "@storybook/react-vite";
import solid from "../../solid/.storybook/main.ts";

const { previewAnnotations, storySorts, addons, core } = solid;

export default {
  framework: "@storybook/react-vite",
  stories: ["../src/**/*.stories.tsx"],
  previewAnnotations,
  storySorts,
  addons,
  core,
  typescript: { reactDocgen: false },
} satisfies StorybookConfig;
