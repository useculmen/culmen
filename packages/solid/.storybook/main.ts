import type { StorybookConfig } from "storybook-solidjs-vite";
import { mergeConfig } from "vite";

export default {
  framework: "storybook-solidjs-vite",
  stories: ["../src/**/*.stories.tsx"],
  core: { disableTelemetry: true },
  viteFinal: (config) =>
    mergeConfig(config, {
      build: { cssTarget: ["chrome126", "edge126", "firefox127", "safari17.5", "ios17.5"] },
    }),
} satisfies StorybookConfig;
