import { render, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { composeStories, setProjectAnnotations } from "storybook-solidjs-vite";
import { afterEach, describe, expect, test } from "vitest";
import { page, server } from "vitest/browser";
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

describe.runIf(server.platform === "linux").each(Object.entries(modules))("%s", (path, module) => {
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
        await expect
          .element(page.elementLocator(host))
          .toMatchScreenshot(`${component}-${name}-${mode}`);
      },
    );
  });
});
