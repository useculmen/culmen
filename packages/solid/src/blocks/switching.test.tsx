import { render, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { composeStories, setProjectAnnotations } from "storybook-solidjs-vite";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import preview from "../../.storybook/preview.ts";
import * as assistant from "./assistant.stories.tsx";
import * as inbox from "./inbox.stories.tsx";
import * as chat from "./multi-model-chat.stories.tsx";
import * as planner from "./project-planner.stories.tsx";
import * as channel from "./team-channel.stories.tsx";

setProjectAnnotations(preview);

const composed = {
  ...composeStories(assistant),
  ...composeStories(inbox),
  ...composeStories(chat),
  ...composeStories(planner),
  ...composeStories(channel),
} as unknown as Record<string, () => JSX.Element>;

let dispose: (() => void) | undefined;

afterEach(async () => {
  dispose?.();
  document.body.replaceChildren();
  await page.viewport(414, 896);
});

test.each([
  ["AssistantChatOpen", /^Workspace: Acme/, /Personal/, "Offsite agenda", "Bread that rises"],
  ["InboxReading", /^Account: Work/, /Personal/, "Invoice 2041", "Spare keys"],
  ["MultiModelChat", /^Workspace: Acme/, /Personal/, "Launch announcement", "A week in Lisbon"],
  ["PlannerList", /^Project: Website/, /Office move/, "Write the copy", "Order the desks"],
  ["TeamChannel", /^Workspace: Acme/, /Northwind/, "eleven open tickets", "Three orders to Porto"],
])("%s shows only what belongs to the chosen scope", async (story, from, to, before, after) => {
  await page.viewport(1280, 760);
  dispose = render(() => composed[story]!(), document.body);
  flush();
  await expect.poll(() => document.body.textContent).toContain(before);
  expect(document.body.textContent).not.toContain(after);
  const button = page.getByRole("button", { name: from });
  await userEvent.click(button);
  await userEvent.click(page.getByRole("option", { name: to }));
  await expect.poll(() => document.body.textContent).toContain(after);
  expect(document.body.textContent).not.toContain(before);
  await expect.poll(() => document.activeElement?.className).toContain("culmen-scope-switcher");
});

test("a new chat from the palette starts in its prompt", async () => {
  await page.viewport(1280, 760);
  dispose = render(() => composed["AssistantChatOpen"]!(), document.body);
  flush();
  await userEvent.keyboard("{Control>}k{/Control}");
  await page.getByRole("option", { name: "Start a new chat" }).click();
  await expect
    .poll(() => document.activeElement?.classList.contains("culmen-prompt-editor__field"))
    .toBe(true);
});
