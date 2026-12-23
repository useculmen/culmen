import { loadIcon } from "@culmen/icons";
import axe from "axe-core";
import { render, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { composeStories, setProjectAnnotations } from "storybook-solidjs-vite";
import { afterEach, describe, expect, inject, test } from "vitest";
import { commands, page } from "vitest/browser";
import preview from "../.storybook/preview.ts";

setProjectAnnotations(preview);

await Promise.all([loadIcon("close"), loadIcon("file-type-other")]);

const modules = import.meta.glob<Parameters<typeof composeStories>[0]>("./**/*.stories.tsx", {
  eager: true,
});

interface Size {
  width: number;
  height: number;
}

type Story = (() => JSX.Element) & {
  parameters: { layout?: string; screenshot?: Size; phoneHeight?: number };
};

const frame = { width: 416, height: 896 };
const smallPhone = { width: 320, height: 640 };

const storiesOf = (module: Parameters<typeof composeStories>[0]) =>
  Object.entries(composeStories(module)) as unknown as [string, Story][];

const screensOf = (module: Parameters<typeof composeStories>[0]) =>
  storiesOf(module).flatMap(([name, Story]) => {
    const { screenshot = frame, phoneHeight } = Story.parameters;
    return [
      { name, Story, size: screenshot },
      ...(phoneHeight
        ? [{ name: `${name}-phone`, Story, size: { ...frame, height: phoneHeight } }]
        : []),
    ];
  });

const panes =
  ".culmen-app-shell__main, .culmen-sidebar-inset, .culmen-split-view > *, .culmen-tabs__panel";

let dispose: (() => void) | undefined;

const show = async (Story: Story, mode: string, size: Size) => {
  await page.viewport(size.width, size.height);
  document.body.dataset.mode = mode;
  const host = document.createElement("div");
  host.id = "storybook-root";
  host.style.background = "var(--culmen-color-bg-canvas)";
  if (Story.parameters.layout !== "fullscreen") {
    host.style.display = "inline-block";
    host.style.padding = "1rem";
  }
  document.body.append(host);
  dispose = render(() => Story(), host);
  flush();
  return host;
};

const tooWide = () =>
  [document.documentElement, ...document.querySelectorAll(panes)]
    .filter(({ scrollWidth, clientWidth }) => scrollWidth > clientWidth)
    .map(({ className, localName }) => className || localName);

afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
  delete document.body.dataset.mode;
});

describe.runIf(inject("screenshots")).each(Object.entries(modules))("%s", (path, module) => {
  const component = path.split("/")[1];
  describe.each(["light", "dark"])("in %s mode", (mode) => {
    test.each(screensOf(module))("$name matches its screenshot", async ({ name, Story, size }) => {
      const host = await show(Story, mode, size);
      await document.fonts.ready;
      await commands.movePointerAway();
      await expect
        .element(page.elementLocator(host))
        .toMatchScreenshot(`${component}-${name}-${mode}`);
    });
  });
});

describe.each(Object.entries(modules))("%s", (_path, module) => {
  test.each(storiesOf(module))("%s fits a small phone", async (_name, Story) => {
    await show(Story, "light", smallPhone);
    await document.fonts.ready;
    await expect.poll(tooWide).toEqual([]);
  });
});

const matches = (target: unknown, selector: string) =>
  Boolean(document.querySelector(String(target))?.closest(selector));

const exempt: Record<string, string> = {
  "color-contrast": ".culmen-input-group:has(> :disabled)",
  "label-content-name-mismatch": '[role="treeitem"]',
};

describe.each(Object.entries(modules))("%s", (_path, module) => {
  describe.each(["light", "dark"])("in %s mode", (mode) => {
    test.each(screensOf(module))(
      "$name passes axe",
      async ({ Story, size }) => {
        await show(Story, mode, size);
        const { violations } = await axe.run(document.body, {
          rules: { region: { enabled: false } },
        });
        expect(
          violations
            .map((violation) => {
              const selector = exempt[violation.id];
              return selector === undefined
                ? violation
                : {
                    ...violation,
                    nodes: violation.nodes.filter(({ target }) => !matches(target, selector)),
                  };
            })
            .filter(({ nodes }) => nodes.length > 0)
            .map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target).join(", ")}`),
        ).toEqual([]);
      },
      30_000,
    );
  });
});
