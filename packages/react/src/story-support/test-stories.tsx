import { animationsDone } from "@culmen/conformance/overlay";
import { loadIcon } from "@culmen/icons";
import { composeStories, setProjectAnnotations } from "@storybook/react-vite";
import type { ComponentType } from "react";
import { afterEach, describe, expect, inject, test } from "vitest";
import { commands, page } from "vitest/browser";
import preview from "../../.storybook/preview.ts";
import { axeViolations } from "./axe-violations.ts";
import { mount } from "./mount.tsx";

setProjectAnnotations(preview);

await loadIcon("close");

interface Size {
  width: number;
  height: number;
}

type Story = ComponentType & {
  parameters: { layout?: string; screenshot?: Size; phoneHeight?: number; ready?: string };
};

const frame = { width: 416, height: 896 };
const smallPhone = { width: 320, height: 640 };
const phone = { width: 390, height: 844 };
const tallestHeader = 144;

const panes =
  ".culmen-app-shell__main, .culmen-sidebar-inset, .culmen-split-view > *, .culmen-tabs__panel";

let dispose: (() => void) | undefined;

const show = async (Story: Story, mode: string, size: Size) => {
  await page.viewport(size.width, size.height);
  document.body.dataset.mode = mode;
  const host = document.body.appendChild(document.createElement("div"));
  host.id = "storybook-root";
  host.style.background = "var(--culmen-color-bg-canvas)";
  if (Story.parameters.layout !== "fullscreen") {
    host.style.display = "inline-block";
    host.style.padding = "1rem";
  }
  dispose = mount(<Story />, host);
  const { ready } = Story.parameters;
  if (ready) {
    await expect.poll(() => host.querySelector(ready), { timeout: 10_000 }).not.toBeNull();
    await animationsDone();
  }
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

export default (path: string, module: Parameters<typeof composeStories>[0]) => {
  const component = path.split("/")[1];
  const stories = Object.entries(composeStories(module)) as unknown as [string, Story][];
  const screens = stories.flatMap(([name, Story]) => {
    const { screenshot = frame, phoneHeight } = Story.parameters;
    return [
      { name, Story, size: screenshot },
      ...(phoneHeight
        ? [{ name: `${name}-phone`, Story, size: { ...frame, height: phoneHeight } }]
        : []),
    ];
  });
  describe.each(["light", "dark"])("in %s mode", (mode) => {
    test.runIf(inject("screenshots")).each(screens)(
      "$name looks the same as in Solid",
      async ({ name, Story, size }) => {
        const host = await show(Story, mode, size);
        await document.fonts.ready;
        await commands.movePointerAway();
        await expect
          .element(page.elementLocator(host))
          .toMatchScreenshot(`${component}-${name}-${mode}`);
      },
    );

    test.each(screens)("$name passes axe", async ({ Story, size }) => {
      await show(Story, mode, size);
      expect(await axeViolations()).toEqual([]);
    });
  });

  test.each(stories)("%s fits a small phone", async (_name, Story) => {
    await show(Story, "light", smallPhone);
    await document.fonts.ready;
    await expect.poll(tooWide, { timeout: 5000 }).toEqual([]);
  });

  test.runIf(component === "blocks").each(stories)(
    "%s starts its content high on a phone",
    async (_name, Story) => {
      const host = await show(Story, "light", phone);
      await document.fonts.ready;
      const headers = [...host.querySelectorAll<HTMLElement>(".culmen-page-header")];
      await expect
        .poll(() => Math.max(0, ...headers.map(({ offsetHeight }) => offsetHeight)))
        .toBeLessThanOrEqual(tallestHeader);
    },
  );
};
