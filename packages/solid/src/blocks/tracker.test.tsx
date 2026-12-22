import { render, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { composeStories, setProjectAnnotations } from "storybook-solidjs-vite";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import preview from "../../.storybook/preview.ts";
import * as stories from "./tracker.stories.tsx";

setProjectAnnotations(preview);

const composed = composeStories(stories) as unknown as Record<string, () => JSX.Element>;

let dispose: (() => void) | undefined;

const show = async (name = "TrackerList") => {
  await page.viewport(1280, 760);
  const host = document.createElement("div");
  document.body.append(host);
  dispose = render(() => composed[name]!(), host);
  flush();
  return host;
};

const rows = (status: string) =>
  [
    ...(document.getElementById(`group-${status}`)?.closest("section")?.querySelectorAll("li a") ??
      []),
  ].map((row) => row.id.replace("issue-", ""));

afterEach(async () => {
  dispose?.();
  document.body.replaceChildren();
  await page.viewport(414, 896);
});

test("a created issue is at the top of Todo and opens", async () => {
  await show();
  await userEvent.keyboard("c");
  await userEvent.fill(page.getByLabelText("Title"), "Keep the scroll position");
  await userEvent.selectOptions(page.getByLabelText("Priority"), "High");
  await userEvent.click(page.getByRole("button", { name: "Create issue" }));
  await expect.poll(() => rows("Todo")).toEqual(["CUL-143", "CUL-137", "CUL-131"]);
  await expect
    .element(page.getByRole("heading", { name: "Keep the scroll position" }))
    .toBeVisible();
  await expect.element(page.getByText("You created the issue")).toBeVisible();
});

test("a status changed on the open issue moves it in the list", async () => {
  await show("TrackerIssueOpen");
  await userEvent.selectOptions(page.getByLabelText("Status"), "Todo");
  await expect.poll(() => rows("Todo")).toEqual(["CUL-142", "CUL-137", "CUL-131"]);
  expect(rows("In progress")).toEqual(["CUL-139"]);
  await expect.element(page.getByText("Status changed to Todo")).toBeVisible();
});
