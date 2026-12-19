import { existsSync } from "node:fs";
import solid from "@solidjs/vite-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import type { BrowserCommand } from "vitest/node";

declare module "vitest" {
  interface ProvidedContext {
    screenshots: boolean;
    specMarkup: string;
  }
}

declare module "vitest/browser" {
  interface BrowserCommands {
    emulateForcedColors: (active: boolean) => Promise<void>;
    movePointerAway: () => Promise<void>;
    printSpecMarkup: (html: string) => Promise<void>;
  }
}

const emulateForcedColors: BrowserCommand<[active: boolean]> = async ({ page }, active) => {
  await page.emulateMedia({ forcedColors: active ? "active" : "none" });
};

const movePointerAway: BrowserCommand<[]> = async ({ page }) => {
  const viewport = page.viewportSize();
  if (viewport) await page.mouse.move(viewport.width - 1, viewport.height - 1);
};

const printSpecMarkup: BrowserCommand<[html: string]> = (_, html) => {
  process.stdout.write(`\nspec-markup:${html}\n`);
};

const browser = () => ({
  enabled: true,
  headless: true,
  provider: playwright(),
  commands: { emulateForcedColors, movePointerAway, printSpecMarkup },
  expect: {
    toMatchScreenshot: {
      comparatorName: "pixelmatch" as const,
      comparatorOptions: { allowedMismatchedPixelRatio: 0.02 },
    },
  },
  instances: [
    { browser: "chromium" as const },
    { browser: "firefox" as const },
    { browser: "webkit" as const },
  ],
});

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "node",
          include: ["packages/{tokens,core,icons,mcp}/src/**/*.test.ts", "packages/css/*.test.ts"],
        },
      },
      {
        root: "packages/css",
        test: { name: "css", include: ["src/**/*.test.ts"], browser: browser() },
      },
      {
        root: "packages/solid",
        plugins: [solid()],
        test: {
          name: "solid",
          include: ["src/**/*.test.tsx"],
          browser: browser(),
          provide: {
            screenshots: existsSync("/ms-playwright"),
            specMarkup: process.env.CULMEN_SPEC_MARKUP ?? "",
          },
        },
      },
    ],
  },
});
