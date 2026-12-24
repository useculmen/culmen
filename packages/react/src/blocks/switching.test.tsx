import type { ComponentType } from "react";
import { composeStories, setProjectAnnotations } from "@storybook/react-vite";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import preview from "../../.storybook/preview.ts";
import { mount } from "../story-support/mount.tsx";
import * as inbox from "./inbox.stories.tsx";
import * as planner from "./project-planner.stories.tsx";

setProjectAnnotations(preview);

const composed = {
  ...composeStories(inbox),
  ...composeStories(planner),
} as unknown as Record<string, ComponentType>;

let dispose: (() => void) | undefined;

afterEach(async () => {
  dispose?.();
  document.body.replaceChildren();
  await page.viewport(414, 896);
});

test.each([
  ["InboxReading", /^Account: Work/, /Personal/, "Invoice 2041", "Spare keys"],
  ["PlannerList", /^Project: Website/, /Office move/, "Write the copy", "Order the desks"],
])("%s shows only what belongs to the chosen scope", async (story, from, to, before, after) => {
  await page.viewport(1280, 760);
  const Story = composed[story]!;
  dispose = mount(<Story />, document.body);
  await expect.poll(() => document.body.textContent).toContain(before);
  expect(document.body.textContent).not.toContain(after);
  const button = page.getByRole("button", { name: from });
  await userEvent.click(button);
  await userEvent.click(page.getByRole("option", { name: to }));
  await expect.poll(() => document.body.textContent).toContain(after);
  expect(document.body.textContent).not.toContain(before);
  await expect.poll(() => document.activeElement?.className).toContain("culmen-scope-switcher");
});
