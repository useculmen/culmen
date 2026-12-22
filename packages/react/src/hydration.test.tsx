import { composeStories, setProjectAnnotations } from "@storybook/react-vite";
import { act, type ComponentType } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands } from "vitest/browser";
import preview from "../.storybook/preview.ts";

setProjectAnnotations(preview);

const modules = import.meta.glob<Parameters<typeof composeStories>[0]>("./**/*.stories.tsx", {
  eager: true,
});

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe.each(Object.entries(modules))("%s", (path, module) => {
  test.each(Object.entries(composeStories(module)) as [string, ComponentType][])(
    "%s hydrates its server render",
    async (name, Story) => {
      const { html } = await commands.renderStoryOnServer(path, name);
      const host = document.body.appendChild(document.createElement("div"));
      host.innerHTML = html;
      const first = host.querySelector("[class^=culmen-]");
      expect(first).not.toBeNull();
      const reports = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
      const recovered = vi.fn();
      vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
      await act(async () => {
        root = hydrateRoot(host, <Story />, { onRecoverableError: recovered });
      });
      vi.unstubAllGlobals();
      expect(reports.flatMap((spy) => spy.mock.calls.map(String))).toEqual([]);
      expect(recovered.mock.calls.map(String)).toEqual([]);
      expect(host.querySelector("[class^=culmen-]")).toBe(first);
    },
  );
});
