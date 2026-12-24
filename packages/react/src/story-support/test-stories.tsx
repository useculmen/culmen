import { loadIcon } from "@culmen/icons";
import { composeStories, setProjectAnnotations } from "@storybook/react-vite";
import axe from "axe-core";
import type { ComponentType } from "react";
import { afterEach, describe, expect, inject, test } from "vitest";
import { commands, page } from "vitest/browser";
import preview from "../../.storybook/preview.ts";
import { mount } from "./mount.tsx";

setProjectAnnotations(preview);

await loadIcon("close");

type Story = ComponentType & {
  parameters: { screenshot?: { width: number; height: number } };
};

let dispose: (() => void) | undefined;

const show = (Story: ComponentType, mode: string) => {
  document.body.dataset.mode = mode;
  const host = document.body.appendChild(document.createElement("div"));
  host.id = "storybook-root";
  host.style.cssText =
    "display: inline-block; padding: 1rem; background: var(--culmen-color-bg-canvas)";
  dispose = mount(<Story />, host);
  return host;
};

afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
  delete document.body.dataset.mode;
});

const exempt: Record<string, string> = {
  "color-contrast": ".culmen-input-group:has(> :disabled)",
  "label-content-name-mismatch": '[role="treeitem"]',
};

const isExempt = (id: string, [selector]: axe.UnlabelledFrameSelector) =>
  exempt[id] !== undefined &&
  typeof selector === "string" &&
  document.querySelector(selector)?.closest(exempt[id]) != null;

export default (path: string, module: Parameters<typeof composeStories>[0]) => {
  const component = path.split("/")[1];
  const stories = Object.entries(composeStories(module)) as unknown as [string, Story][];
  describe.each(["light", "dark"])("in %s mode", (mode) => {
    test.each(stories)("%s passes axe", async (_name, Story) => {
      show(Story, mode);
      const { violations } = await axe.run(document.body, {
        rules: { region: { enabled: false } },
      });
      expect(
        violations
          .flatMap(({ id, nodes }) => nodes.map(({ target }) => ({ id, target })))
          .filter(({ id, target }) => !isExempt(id, target)),
      ).toEqual([]);
    });

    test.runIf(inject("screenshots")).each(stories)(
      "%s looks the same as in Solid",
      async (name, Story) => {
        const { width, height } = Story.parameters.screenshot ?? { width: 416, height: 896 };
        await page.viewport(width, height);
        const host = show(Story, mode);
        await document.fonts.ready;
        await commands.movePointerAway();
        await expect
          .element(page.elementLocator(host))
          .toMatchScreenshot(`${component}-${name}-${mode}`);
      },
    );
  });
};
