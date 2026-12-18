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

afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
  delete document.body.dataset.mode;
});

describe.runIf(inject("screenshots")).each(Object.entries(modules))("%s", (path, module) => {
  const component = path.split("/")[1];
  describe.each(["light", "dark"])("in %s mode", (mode) => {
    test.each(Object.entries(composeStories(module)) as [string, () => JSX.Element][])(
      "%s matches its screenshot",
      async (name, Story) => {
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
      },
    );
  });
});
