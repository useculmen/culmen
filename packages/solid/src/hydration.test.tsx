import { hydrate, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { composeStories, setProjectAnnotations } from "storybook-solidjs-vite";
import { afterEach, expect, onTestFinished, test } from "vitest";
import { commands } from "vitest/browser";
import preview from "../.storybook/preview.ts";
import * as checkboxGroup from "./checkbox-group/checkbox-group.stories.tsx";
import * as textArea from "./text-area/text-area.stories.tsx";
import * as tracker from "./blocks/tracker.stories.tsx";

setProjectAnnotations(preview);

const modules = {
  "./blocks/tracker.stories.tsx": tracker,
  "./checkbox-group/checkbox-group.stories.tsx": checkboxGroup,
  "./text-area/text-area.stories.tsx": textArea,
};

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  dispose = undefined;
  document.body.replaceChildren();
  Reflect.deleteProperty(globalThis, "_$HY");
});

test("a stored setting applies once a server render has hydrated", async () => {
  const path = "./blocks/tracker.stories.tsx";
  const Story = composeStories(modules[path]) as Record<string, () => JSX.Element>;
  const { script, html } = await commands.renderStoryOnServer(path, "TrackerList");
  document.body.append(document.createRange().createContextualFragment(script));
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  localStorage.setItem("tracker-example", "collapsed=1");
  onTestFinished(() => localStorage.removeItem("tracker-example"));
  const state = () => host.querySelector(".culmen-sidebar")!.getAttribute("data-state");
  expect(state()).toBe("expanded");
  dispose = hydrate(() => Story.TrackerList!(), host);
  flush();
  await expect.poll(state).toBe("collapsed");
});

test.each<[keyof typeof modules, string, (host: HTMLElement) => void, boolean]>([
  [
    "./checkbox-group/checkbox-group.stories.tsx",
    "Invalid",
    (host) => host.querySelectorAll("input")[1]!.click(),
    true,
  ],
  [
    "./text-area/text-area.stories.tsx",
    "CharacterLimit",
    (host) => {
      host.querySelector("textarea")!.value = "a".repeat(90);
    },
    false,
  ],
])("%s %s counts what the person entered before it hydrated", async (path, name, enter, valid) => {
  const Story = composeStories(modules[path]) as Record<string, () => JSX.Element>;
  const { script, html } = await commands.renderStoryOnServer(path, name);
  document.body.append(document.createRange().createContextualFragment(script));
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  enter(host);
  dispose = hydrate(() => Story[name]!(), host);
  flush();
  const control = host.querySelector<HTMLInputElement>("input, textarea")!;
  await expect.poll(() => control.checkValidity()).toBe(valid);
});
