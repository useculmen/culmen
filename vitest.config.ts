import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import solid from "@solidjs/vite-plugin";
import { playwright } from "@vitest/browser-playwright";
import type { CDPSession, Page } from "playwright";
import { createServer, type Plugin, type PluginOption, type ViteDevServer } from "vite";
import { configDefaults, defineConfig, type TestProjectInlineConfiguration } from "vitest/config";
import type { BrowserCommand } from "vitest/node";
import { reactCompiler } from "./packages/react/compiler.ts";

type RenderStory = (
  path: string,
  name: string,
  timeZone?: string,
) => Promise<{ script: string; html: string }>;

declare module "vitest" {
  interface ProvidedContext {
    framework: "solid" | "react";
    screenshots: boolean;
    specMarkup: string;
  }
}

declare module "vitest/browser" {
  interface BrowserCommands {
    emulateForcedColors: (active: boolean) => Promise<void>;
    emulateMoreContrast: (active: boolean) => Promise<void>;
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

const emulateMoreContrast: BrowserCommand<[active: boolean]> = async ({ page }, active) => {
  await page.emulateMedia({ contrast: active ? "more" : "no-preference" });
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
  return async ({ project }, path, name, timeZone) => {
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
    return (module as { renderStory: RenderStory }).renderStory(path, name, timeZone);
  };
};

const renderSolidStory = storyRenderer([solid({ ssr: true })]);

const renderReactStory = storyRenderer([reactCompiler()]);

const browser = (renderStoryOnServer = renderSolidStory) => ({
  enabled: true,
  headless: true,
  provider: playwright(),
  commands: {
    emulateForcedColors,
    emulateMoreContrast,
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
      comparatorOptions: { allowedMismatchedPixelRatio: 0.002 },
      resolveScreenshotPath: screenshotPath,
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

const exportedFrom = async (index: string): Promise<[name: string, path: string][]> => {
  const paths = [...readFileSync(index, "utf8").matchAll(/^export .*?from "(.+?)";$/gms)].map(
    ([, path]) => resolve(dirname(index), path!),
  );
  const found = await Promise.all(
    paths.map(async (path) => {
      const nested = await exportedFrom(path);
      const own = Object.keys(await import(pathToFileURL(path).href));
      return [...own.map((name): [string, string] => [name, path]), ...nested];
    }),
  );
  return found.flat();
};

const directImports = async (): Promise<Plugin> => {
  const paths = new Map<string, Map<string, string>>(
    await Promise.all(
      ["core", "icons"].map(
        async (name) =>
          [
            `@culmen/${name}`,
            new Map(await exportedFrom(resolve(`packages/${name}/src/index.ts`))),
          ] as const,
      ),
    ),
  );
  return {
    name: "direct-imports",
    enforce: "post",
    transform: (code) =>
      code.replaceAll(
        /^import\s*\{([^}]*)\}\s*from\s*"(@culmen\/(?:core|icons))";?/gm,
        (statement, names: string, source: string) =>
          names
            .split(",")
            .map((name) => name.trim())
            .filter(Boolean)
            .map((name) => {
              const path = paths.get(source)!.get(name.split(" as ")[0]!);
              return `import { ${name} } from "${path ?? source}";`;
            })
            .join(" ") + "\n".repeat(statement.split("\n").length - 1),
      ),
  };
};

const direct = await directImports();

const pagesFromSurfaces = (framework: "solid" | "react"): Plugin => {
  const folder = resolve(`packages/${framework}/src/a2ui-pages`);
  return {
    name: "pages-from-surfaces",
    enforce: "pre",
    resolveId(source, _, options) {
      if (source === "virtual:a2ui-pages")
        return "scan" in options && options.scan
          ? { id: source, external: true }
          : resolve(folder, "index.ts");
      if (source.startsWith(`${folder}/`)) return source;
      const own = source.startsWith(`@culmen/${framework}/`) && source.split("/")[2];
      return own ? resolve(folder, `../${own}/index.ts`) : null;
    },
    async load(id) {
      if (!id.startsWith(`${folder}/`)) return null;
      const { a2uiPages } = await import("./packages/conformance/src/a2ui-pages.ts");
      const all = a2uiPages(framework);
      const found = all.find(({ name }) => id === resolve(folder, `${name}.tsx`));
      if (found) return found.code;
      const entries = all.map(
        ({ name, surface }) =>
          `{ name: "${name}", surface: JSON.parse(${JSON.stringify(JSON.stringify(surface))}), load: () => import("${resolve(folder, name)}.tsx") }`,
      );
      return `export const pages = [${entries.join(",\n")}];`;
    },
  };
};

const filesAsTests = (pattern: RegExp, ...tests: string[]): Plugin => ({
  name: "files-as-tests",
  enforce: "pre",
  async resolveId(source, importer) {
    const isEntry = !importer || importer === resolve(this.environment.config.root, "index.html");
    if (isEntry || !pattern.test(source)) return null;
    const file = await this.resolve(source, importer, { skipSelf: true });
    return file && `${file.id}?tested`;
  },
  transform(_, id) {
    const file = id.split("?")[0]!;
    if (!pattern.test(file) || id.includes("?tested")) return null;
    const path = JSON.stringify(file.replace(resolve(this.environment.config.root, "src"), "."));
    return [
      `import * as tested from "${file}";`,
      ...tests.flatMap((test, index) => [
        `import test${index} from "/src/story-support/${test}.tsx";`,
        `test${index}(${path}, tested);`,
      ]),
    ].join("\n");
  },
});

const storiesAsTests = (...tests: string[]) => filesAsTests(/\.stories\.tsx$/, ...tests);

const storyProject = {
  include: ["src/**/*.stories.tsx"],
  provide: { screenshots: existsSync("/ms-playwright"), specMarkup: "" },
};

const storyEntries = ["src/**/*.stories.tsx", "src/story-support/test-*.tsx"];

const screenshotPath = ({
  arg,
  browserName,
  platform,
  ext,
}: Record<"arg" | "browserName" | "platform" | "ext", string>) =>
  resolve(
    "packages/solid/src/__screenshots__/stories.test.tsx",
    `${arg}-${browserName}-${platform}${ext}`,
  );

const threeModules = [
  "three",
  "three/examples/jsm/environments/RoomEnvironment.js",
  "three/examples/jsm/loaders/SVGLoader.js",
];

const storyModules = threeModules.map((module) => `@culmen/icons > ${module}`);

const sharedModules = [
  "storybook/test",
  "axe-core",
  "@culmen/core > d3-shape",
  "@culmen/core > fractional-indexing",
  "@culmen/core > marked",
  "@culmen/core > prosemirror-commands",
  "@culmen/core > prosemirror-history",
  "@culmen/core > prosemirror-inputrules",
  "@culmen/core > prosemirror-keymap",
  "@culmen/core > prosemirror-model",
  "@culmen/core > prosemirror-schema-list",
  "@culmen/core > prosemirror-state",
  "@culmen/core > prosemirror-tables",
  "@culmen/core > prosemirror-view",
  "libphonenumber-js/min",
  "mermaid",
  "pdfjs-dist/legacy/build/pdf.mjs",
  "temml",
  ...storyModules,
  "@culmen/core > qr",
  "@culmen/core > @tanstack/table-core",
  "@culmen/core > @tanstack/table-core/store-reactivity-bindings",
  "@culmen/conformance > qr/decode.js",
  "@culmen/core > yjs",
];

const optimizeDeps = {
  include: ["solid-js/internal", "@tanstack/form-core", ...sharedModules],
  exclude: ["@ui-sdk/core"],
};

const reactDeps = {
  exclude: ["@ui-sdk/core", "@ui-sdk/react"],
  include: [
    "react",
    "react/jsx-runtime",
    "react/jsx-dev-runtime",
    "react/compiler-runtime",
    "react-dom",
    "react-dom/client",
    "react-dom/server",
    "@storybook/react-vite",
    "storybook/preview-api",
    "@tanstack/react-form",
    ...sharedModules,
  ],
};

const patient = (project: TestProjectInlineConfiguration): TestProjectInlineConfiguration => ({
  ...project,
  test: { ...project.test, expect: { poll: { timeout: 5000 } } },
});

const shippedReactDeps = {
  ...reactDeps,
  rolldownOptions: {
    transform: { define: { "process.env.NODE_ENV": JSON.stringify("production") } },
  },
};

const perfProject = (name: string) => ({
  name,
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
});

const screenReaderProject = (framework: "solid" | "react") => ({
  test: {
    name: `screen-reader-${framework}`,
    include: ["packages/conformance/screen-reader/*.test.ts"],
    fileParallelism: false,
    testTimeout: 180_000,
    hookTimeout: 180_000,
    retry: 1,
    provide: { framework },
  },
});

const reactApps = "../../apps/team-chat/src/*.test.tsx";

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [direct],
        test: {
          name: "node",
          include: [
            "packages/{tokens,core,icons,mcp}/src/**/*.test.ts",
            "packages/css/*.test.ts",
            "*.test.ts",
            "apps/*/src/*.test.ts",
          ],
          exclude: [...configDefaults.exclude, "**/*.browser.test.ts"],
        },
      },
      screenReaderProject("solid"),
      screenReaderProject("react"),
      {
        root: "packages/icons",
        optimizeDeps: { include: threeModules },
        plugins: [direct],
        test: { name: "icons", include: ["src/**/*.browser.test.ts"], browser: browser() },
      },
      {
        root: "packages/core",
        plugins: [direct],
        test: { name: "core", include: ["src/**/*.browser.test.ts"], browser: browser() },
      },
      {
        root: "packages/css",
        optimizeDeps: { include: ["@culmen/conformance > pdfjs-dist/legacy/build/pdf.mjs"] },
        plugins: [direct],
        test: { name: "css", include: ["src/**/*.test.ts"], browser: browser() },
      },
      {
        root: "packages/solid",
        optimizeDeps,
        plugins: [solid(), direct],
        test: perfProject("perf"),
      },
      {
        root: "packages/solid",
        optimizeDeps,
        plugins: [pagesFromSurfaces("solid"), solid(), direct],
        test: {
          name: "solid",
          include: ["src/**/*.test.tsx"],
          exclude: [...configDefaults.exclude, "src/**/*.perf.test.tsx", "src/hydration.test.tsx"],
          browser: browser(),
          provide: { screenshots: false, specMarkup: process.env.CULMEN_SPEC_MARKUP ?? "" },
        },
      },
      {
        root: "packages/solid",
        optimizeDeps: { ...optimizeDeps, entries: storyEntries },
        plugins: [storiesAsTests("test-stories", "test-same-data"), solid(), direct],
        test: { ...storyProject, name: "stories", browser: browser() },
      },
      {
        root: "packages/solid",
        optimizeDeps: { ...optimizeDeps, entries: storyEntries },
        plugins: [storiesAsTests("test-hydration"), solid({ solid: { hydratable: true } }), direct],
        test: { ...storyProject, name: "story-hydration", browser: browser() },
      },
      {
        root: "packages/solid",
        optimizeDeps: {
          ...optimizeDeps,
          entries: ["src/*/example.tsx", "src/story-support/test-example.tsx"],
        },
        plugins: [filesAsTests(/\/example\.tsx$/, "test-example"), solid(), direct],
        test: { name: "examples", include: ["src/*/example.tsx"], browser: browser() },
      },
      {
        root: "packages/solid",
        optimizeDeps,
        plugins: [solid({ solid: { hydratable: true } }), direct],
        test: { name: "hydration", include: ["src/hydration.test.tsx"], browser: browser() },
      },
      {
        root: "packages/solid",
        resolve: {
          alias: [
            {
              find: /^@culmen\/solid\/(.+)$/,
              replacement: resolve("packages/solid/src/$1/index.ts"),
            },
          ],
        },
        optimizeDeps: { ...optimizeDeps, entries: ["../../apps/*/src/*.test.tsx"] },
        plugins: [solid(), direct],
        test: {
          name: "apps",
          include: ["../../apps/*/src/*.test.tsx"],
          exclude: [...configDefaults.exclude, reactApps],
          testTimeout: 60_000,
          browser: browser(),
        },
      },
      {
        root: "packages/react",
        resolve: {
          alias: [
            {
              find: /^@culmen\/react\/(.+)$/,
              replacement: resolve("packages/react/src/$1/index.ts"),
            },
          ],
        },
        optimizeDeps: { ...reactDeps, entries: [reactApps] },
        plugins: [reactCompiler(), direct],
        test: {
          name: "react-apps",
          include: [reactApps],
          testTimeout: 60_000,
          browser: browser(),
        },
      },
      {
        root: "packages/react",
        plugins: [pagesFromSurfaces("react"), reactCompiler(), direct],
        optimizeDeps: reactDeps,
        test: {
          name: "react",
          setupFiles: ["src/story-support/drawn.ts"],
          include: ["src/**/*.test.tsx"],
          exclude: [...configDefaults.exclude, "src/**/*.perf.test.tsx"],
          browser: browser(renderReactStory),
          provide: { screenshots: existsSync("/ms-playwright"), specMarkup: "" },
        },
      },
      {
        root: "packages/react",
        optimizeDeps: shippedReactDeps,
        oxc: { jsx: { development: false } },
        plugins: [direct],
        test: perfProject("react-perf"),
      },
      {
        root: "packages/react",
        optimizeDeps: { ...reactDeps, entries: storyEntries },
        plugins: [
          storiesAsTests("test-stories", "test-hydration", "test-draws"),
          reactCompiler(),
          direct,
        ],
        test: {
          ...storyProject,
          name: "react-stories",
          setupFiles: ["src/story-support/drawn.ts"],
          browser: browser(renderReactStory),
        },
      },
      {
        root: "packages/react",
        optimizeDeps: {
          ...reactDeps,
          entries: ["src/*/example.tsx", "src/story-support/test-example.tsx"],
        },
        plugins: [filesAsTests(/\/example\.tsx$/, "test-example"), reactCompiler(), direct],
        test: { name: "react-examples", include: ["src/*/example.tsx"], browser: browser() },
      },
    ].map(patient),
  },
});
