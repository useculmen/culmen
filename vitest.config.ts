import { existsSync } from "node:fs";
import solid from "@solidjs/vite-plugin";
import { playwright } from "@vitest/browser-playwright";
import type { CDPSession, Page } from "playwright";
import { configDefaults, defineConfig } from "vitest/config";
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
    throttleCPU: (rate: number) => Promise<void>;
    countDOM: () => Promise<{ documents: number; nodes: number; jsEventListeners: number }>;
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

const sessions = new WeakMap<Page, Promise<CDPSession>>();

const session = (page: Page) => {
  if (!sessions.has(page)) sessions.set(page, page.context().newCDPSession(page));
  return sessions.get(page)!;
};

const throttleCPU: BrowserCommand<[rate: number]> = async ({ page }, rate) => {
  await (await session(page)).send("Emulation.setCPUThrottlingRate", { rate });
};

const countDOM: BrowserCommand<[]> = async ({ page }) => {
  const cdp = await session(page);
  await cdp.send("HeapProfiler.collectGarbage");
  return cdp.send("Memory.getDOMCounters");
};

const printSpecMarkup: BrowserCommand<[html: string]> = (_, html) => {
  process.stdout.write(`\nspec-markup:${html}\n`);
};

const browser = () => ({
  enabled: true,
  headless: true,
  provider: playwright(),
  commands: { emulateForcedColors, movePointerAway, printSpecMarkup, throttleCPU, countDOM },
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
          name: "perf",
          include: ["src/**/*.perf.test.tsx"],
          sequence: { groupOrder: 1 },
          retry: 2,
          browser: {
            ...browser(),
            provider: playwright({
              launchOptions: { args: ["--disable-frame-rate-limit", "--disable-gpu-vsync"] },
            }),
            instances: [{ browser: "chromium" as const }],
          },
        },
      },
      {
        root: "packages/solid",
        plugins: [solid()],
        test: {
          name: "solid",
          include: ["src/**/*.test.tsx"],
          exclude: [...configDefaults.exclude, "src/**/*.perf.test.tsx"],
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
