import { overlays } from "@ui-sdk/core/overlays";
import { composeStories, setProjectAnnotations } from "@storybook/react-vite";
import { act, type ComponentType } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { commands } from "vitest/browser";
import preview from "../../.storybook/preview.ts";

setProjectAnnotations(preview);

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

export default (path: string, module: Parameters<typeof composeStories>[0]) => {
  const stories = Object.entries(composeStories(module)) as [string, ComponentType][];

  beforeAll(async () => {
    await commands.renderStoryOnServer(path, stories[0]![0]);
  }, 60_000);

  test.each(stories)("%s hydrates its server render", async (name, Story) => {
    const { html } = await commands.renderStoryOnServer(path, name);
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = html;
    const first = host.firstElementChild;
    expect(first).not.toBeNull();
    overlays.entries().forEach(({ id }) => overlays.unmount(id));
    const reports = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
    const recovered = vi.fn();
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    await act(async () => {
      root = hydrateRoot(host, <Story />, { onRecoverableError: recovered });
    });
    vi.unstubAllGlobals();
    expect(reports.flatMap((spy) => spy.mock.calls.map(String))).toEqual([]);
    expect(recovered.mock.calls.map(String)).toEqual([]);
    expect(host.firstElementChild).toBe(first);
  });
};
