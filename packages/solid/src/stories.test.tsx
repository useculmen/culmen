import axe from "axe-core";
import { render, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { composeStories, setProjectAnnotations } from "storybook-solidjs-vite";
import { afterEach, describe, expect, inject, test } from "vitest";
import { commands, page } from "vitest/browser";
import preview from "../.storybook/preview.ts";

setProjectAnnotations(preview);

const modules = import.meta.glob<Parameters<typeof composeStories>[0]>("./**/*.stories.tsx", {
  eager: true,
});

let dispose: (() => void) | undefined;

interface ScreenshotParameters {
  screenshot?: { width: number; height: number };
}

const frame = { width: 414, height: 896 };

afterEach(async () => {
  await page.viewport(frame.width, frame.height);
  dispose?.();
  document.body.replaceChildren();
  delete document.body.dataset.mode;
});

describe.runIf(inject("screenshots")).each(Object.entries(modules))("%s", (path, module) => {
  const component = path.split("/")[1];
  describe.each(["light", "dark"])("in %s mode", (mode) => {
    test.each(
      Object.entries(composeStories(module)) as [
        string,
        (() => JSX.Element) & { parameters?: ScreenshotParameters },
      ][],
    )("%s matches its screenshot", async (name, Story) => {
      const size = Story.parameters?.screenshot ?? frame;
      await page.viewport(size.width, size.height);
      document.body.dataset.mode = mode;
      const host = document.createElement("div");
      host.style.cssText =
        "display: inline-block; padding: 1rem; background: var(--culmen-color-bg-canvas)";
      document.body.append(host);
      dispose = render(() => Story(), host);
      flush();
      await document.fonts.ready;
      await commands.movePointerAway();
      await expect
        .element(page.elementLocator(host))
        .toMatchScreenshot(`${component}-${name}-${mode}`);
    });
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
    test.each(Object.entries(composeStories(module)) as [string, () => JSX.Element][])(
      "%s passes axe",
      async (_name, Story) => {
        document.body.dataset.mode = mode;
        const host = document.createElement("div");
        document.body.append(host);
        dispose = render(() => Story(), host);
        flush();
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
