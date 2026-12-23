import { existsSync } from "node:fs";
import { resolve } from "node:path";
import solid from "@solidjs/vite-plugin";
import { playwright } from "@vitest/browser-playwright";
import type { CDPSession, Page } from "playwright";
import { createServer, type PluginOption, type ViteDevServer } from "vite";
import { configDefaults, defineConfig } from "vitest/config";
import type { BrowserCommand } from "vitest/node";

type RenderStory = (path: string, name: string) => Promise<{ script: string; html: string }>;

declare module "vitest" {
  interface ProvidedContext {
    screenshots: boolean;
    specMarkup: string;
  }
}

declare module "vitest/browser" {
  interface BrowserCommands {
    emulateForcedColors: (active: boolean) => Promise<void>;
    emulateReducedMotion: (active: boolean) => Promise<void>;
    movePointerAway: () => Promise<void>;
    throttleCPU: (rate: number) => Promise<void>;
    countDOM: () => Promise<{ documents: number; nodes: number; jsEventListeners: number }>;
    printSpecMarkup: (html: string) => Promise<void>;
    renderStoryOnServer: RenderStory;
  }
}

const emulateForcedColors: BrowserCommand<[active: boolean]> = async ({ page }, active) => {
  await page.emulateMedia({ forcedColors: active ? "active" : "none" });
};

const emulateReducedMotion: BrowserCommand<[active: boolean]> = async ({ page }, active) => {
  await page.emulateMedia({ reducedMotion: active ? "reduce" : "no-preference" });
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

const storyRenderer = (plugins: PluginOption[]): BrowserCommand<Parameters<RenderStory>> => {
  let storyServer: Promise<ViteDevServer> | undefined;
  return async ({ project }, path, name) => {
    storyServer ??= createServer({
      root: project.config.root,
      configFile: false,
      logLevel: "error",
      appType: "custom",
      plugins,
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    }).then((server) => {
      project.vitest.onClose(() => server.close());
      return server;
    });
    const server = await storyServer;
    const module = await server.ssrLoadModule("/src/story-support/server-render.tsx");
    return (module as { renderStory: RenderStory }).renderStory(path, name);
  };
};

const renderSolidStory = storyRenderer([solid({ ssr: true })]);

const renderReactStory = storyRenderer([]);

const browser = (renderStoryOnServer = renderSolidStory) => ({
  enabled: true,
  headless: true,
  provider: playwright(),
  commands: {
    emulateForcedColors,
    emulateReducedMotion,
    movePointerAway,
    printSpecMarkup,
    throttleCPU,
    countDOM,
    renderStoryOnServer,
  },
  expect: {
    toMatchScreenshot: {
      comparatorName: "pixelmatch" as const,
      comparatorOptions: { allowedMismatchedPixelRatio: 0.02 },
    },
  },
  instances: [
    {
      browser: "chromium" as const,
      provider: playwright({ launchOptions: { args: ["--font-render-hinting=none"] } }),
    },
    { browser: "firefox" as const },
    { browser: "webkit" as const },
  ],
});

const threeModules = [
  "three",
  "three/examples/jsm/environments/RoomEnvironment.js",
  "three/examples/jsm/loaders/SVGLoader.js",
];

const storyModules = threeModules.map((module) => `@culmen/icons > ${module}`);

const optimizeDeps = { include: ["solid-js/internal", ...storyModules], exclude: ["@ui-sdk/core"] };

const react = browser(renderReactStory);

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "node",
          include: ["packages/{tokens,core,icons,mcp}/src/**/*.test.ts", "packages/css/*.test.ts"],
          exclude: [...configDefaults.exclude, "**/*.browser.test.ts"],
        },
      },
      {
        test: {
          name: "screen-reader",
          include: ["packages/conformance/screen-reader/*.test.ts"],
          fileParallelism: false,
          testTimeout: 180_000,
          hookTimeout: 180_000,
          retry: 1,
        },
      },
      {
        root: "packages/icons",
        optimizeDeps: { include: threeModules },
        test: { name: "icons", include: ["src/**/*.browser.test.ts"], browser: browser() },
      },
      {
        root: "packages/css",
        test: { name: "css", include: ["src/**/*.test.ts"], browser: browser() },
      },
      {
        root: "packages/solid",
        optimizeDeps,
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
        optimizeDeps,
        plugins: [solid()],
        test: {
          name: "solid",
          include: ["src/**/*.test.tsx"],
          exclude: [...configDefaults.exclude, "src/**/*.perf.test.tsx", "src/hydration.test.tsx"],
          browser: browser(),
          provide: {
            screenshots: existsSync("/ms-playwright"),
            specMarkup: process.env.CULMEN_SPEC_MARKUP ?? "",
          },
        },
      },
      {
        root: "packages/solid",
        optimizeDeps,
        plugins: [solid({ solid: { hydratable: true } })],
        test: { name: "hydration", include: ["src/hydration.test.tsx"], browser: browser() },
      },
      {
        root: "packages/react",
        optimizeDeps: {
          exclude: ["@ui-sdk/core", "@ui-sdk/react"],
          include: [
            "react",
            "react/jsx-runtime",
            "react/jsx-dev-runtime",
            "react-dom",
            "react-dom/client",
            "react-dom/server",
            "axe-core",
          ],
        },
        test: {
          name: "react",
          include: ["src/**/*.test.tsx"],
          browser: {
            ...react,
            expect: {
              toMatchScreenshot: {
                ...react.expect.toMatchScreenshot,
                resolveScreenshotPath: ({ arg, browserName, platform, ext }) =>
                  resolve(
                    "packages/solid/src/__screenshots__/stories.test.tsx",
                    `${arg}-${browserName}-${platform}${ext}`,
                  ),
              },
            },
          },
          provide: { screenshots: existsSync("/ms-playwright"), specMarkup: "" },
        },
      },
    ],
  },
});
