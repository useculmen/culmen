import { composeStories, setProjectAnnotations } from "@storybook/react-vite";
import type { ComponentType } from "react";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import preview from "../../.storybook/preview.ts";
import { mount } from "../story-support/mount.tsx";
import * as stories from "./project-planner.stories.tsx";

setProjectAnnotations(preview);

const composed = composeStories(stories) as unknown as Record<string, ComponentType>;

let dispose: (() => void) | undefined;

const show = async (name: string) => {
  await page.viewport(1280, 760);
  const host = document.createElement("div");
  document.body.append(host);
  const Story = composed[name]!;
  dispose = mount(<Story />, host);
};

afterEach(async () => {
  dispose?.();
  document.body.replaceChildren();
  await page.viewport(414, 896);
});

const row = (name: string) => page.getByRole("row", { name: new RegExp(`^${name}`) });
const view = (name: string) => page.getByRole("group", { name: "View" }).getByText(name);

test("a move in the calendar shows which others move, and changes nothing until it is confirmed", async () => {
  await show("PlannerCalendar");
  const bar = page.getByRole("button", { name: /Build the pages/ }).first();
  (bar.element() as HTMLElement).focus();
  await userEvent.keyboard(" {ArrowRight}{ArrowRight} ");
  const question = page.getByRole("alertdialog", { name: "Move 3 tasks?" });
  await expect.element(question).toBeVisible();
  await expect
    .element(question.getByText(/Check with a screen reader: Apr 5.* to Apr 7/))
    .toBeVisible();
  await question.getByRole("button", { name: "Cancel" }).click();
  await view("List").click();
  await expect.element(row("Launch").getByText(/^Apr 8/)).toBeVisible();
  await view("Calendar").click();
  (bar.element() as HTMLElement).focus();
  await userEvent.keyboard(" {ArrowRight}{ArrowRight} ");
  await question.getByRole("button", { name: "Move them" }).click();
  await view("List").click();
  await expect.element(row("Launch").getByText(/^Apr 9/)).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect.element(row("Launch").getByText(/^Apr 8/)).toBeVisible();
});

test("a move before the task it waits for is refused with the reason", async () => {
  await show("PlannerCalendar");
  const bar = page.getByRole("button", { name: /Agree the scope/ }).first();
  (bar.element() as HTMLElement).focus();
  await userEvent.keyboard(" {ArrowUp} ");
  await expect
    .element(page.getByText("Agree the scope has to wait until Talk to customers ends"))
    .toBeVisible();
  await view("List").click();
  await expect.element(row("Agree the scope").getByText(/^Mar 8/)).toBeVisible();
});

test("both dates changed in the calendar's form are kept", async () => {
  await show("PlannerCalendar");
  await page
    .getByRole("button", { name: /Draw the pages/ })
    .first()
    .click();
  const form = page.getByRole("dialog", { name: "Draw the pages" });
  await form.getByLabelText("Start date").fill("3/15/2027");
  await userEvent.keyboard("{Tab}");
  await form.getByLabelText("End date").fill("3/17/2027");
  await userEvent.keyboard("{Tab}");
  await form.getByRole("button", { name: "Save" }).click();
  await view("List").click();
  await expect.element(row("Draw the pages").getByText(/^Mar 15 . 17/)).toBeVisible();
});

test("a status changed in the list's drawer moves the card on the board", async () => {
  await show("PlannerList");
  await page.getByRole("button", { name: "Draw the pages" }).click();
  await userEvent.selectOptions(
    page.getByRole("dialog", { name: "Draw the pages" }).getByLabelText("Status"),
    "Done",
  );
  await page
    .getByRole("dialog", { name: "Draw the pages" })
    .getByRole("button", { name: "Close" })
    .click();
  await expect.element(page.getByText("3 of 7 tasks done")).toBeVisible();
  await view("Board").click();
  await expect.element(page.getByText("3 cards").first()).toBeVisible();
  await view("Timeline").click();
  await expect.element(row("Draw the pages.*100% done")).toBeVisible();
});
