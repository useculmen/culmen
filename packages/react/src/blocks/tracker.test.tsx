import { composeStories, setProjectAnnotations } from "@storybook/react-vite";
import type { ComponentType } from "react";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import preview from "../../.storybook/preview.ts";
import { mount } from "../story-support/mount.tsx";
import * as stories from "./tracker.stories.tsx";

setProjectAnnotations(preview);

const composed = composeStories(stories) as unknown as Record<string, ComponentType>;

let dispose: (() => void) | undefined;

const show = async (name = "TrackerList") => {
  await page.viewport(1280, 760);
  const host = document.createElement("div");
  document.body.append(host);
  const Story = composed[name]!;
  dispose = mount(<Story />, host);
  return host;
};

const rows = (status: string) =>
  [
    ...(document
      .getElementById(`group-${status.replace(" ", "-")}`)
      ?.closest("section")
      ?.querySelectorAll("li a") ?? []),
  ].map((row) => row.id.replace("issue-", ""));

afterEach(async () => {
  dispose?.();
  document.body.replaceChildren();
  await page.viewport(414, 896);
});

test("a created issue is at the top of Todo and opens", async () => {
  await show();
  await userEvent.keyboard("c");
  await userEvent.fill(page.getByLabelText("Title"), "  ");
  await userEvent.click(page.getByRole("button", { name: "Create issue" }));
  await expect.element(page.getByRole("dialog")).toBeVisible();
  await userEvent.fill(page.getByLabelText("Title"), "Keep the scroll position");
  await userEvent.selectOptions(page.getByLabelText("Priority"), "High");
  await userEvent.click(page.getByRole("button", { name: "Create issue" }));
  await expect.poll(() => rows("Todo")).toEqual(["CUL-143", "CUL-137", "CUL-131"]);
  await expect
    .element(page.getByRole("heading", { name: "Keep the scroll position" }))
    .toBeVisible();
  await expect.element(page.getByText("Created the issue")).toBeVisible();
});

test("a status changed on the open issue moves it in the list", async () => {
  await show("TrackerIssueOpen");
  await userEvent.selectOptions(page.getByLabelText("Status"), "Todo");
  await expect.poll(() => rows("Todo")).toEqual(["CUL-142", "CUL-137", "CUL-131"]);
  expect(rows("In progress")).toEqual(["CUL-139"]);
  await expect.element(page.getByText("Status changed from In progress to Todo")).toBeVisible();
});

const focused = () => document.activeElement?.id;

test("a row button changes its field, and focus stays on the issue", async () => {
  await show();
  await userEvent.click(page.getByRole("button", { name: "Status of CUL-139: In progress" }));
  await userEvent.click(page.getByRole("menuitemradio", { name: "Todo" }));
  await expect.poll(() => rows("Todo")).toEqual(["CUL-139", "CUL-137", "CUL-131"]);
  await expect.poll(focused).toBe("issue-CUL-139");
  await expect
    .poll(() => document.querySelector(".culmen-live-region")!.textContent)
    .toBe("CUL-139: Status changed to Todo");
});

test("S, P and A open the choices for the focused row, and focus goes on when it leaves", async () => {
  await show();
  document.getElementById("issue-CUL-139")!.focus();
  await userEvent.keyboard("a");
  await expect.element(page.getByPlaceholder("Change assignee of CUL-139")).toBeVisible();
  await userEvent.keyboard("Lena{Enter}");
  await expect
    .element(page.getByRole("button", { name: "Assignee of CUL-139: Lena Fischer" }))
    .toBeInTheDocument();
  await expect.poll(focused).toBe("issue-CUL-139");
  await userEvent.keyboard("s");
  await userEvent.keyboard("Done{Enter}");
  await expect.poll(() => rows("In progress")).toEqual(["CUL-142"]);
  await expect.poll(focused).toBe("issue-CUL-137");
});

test("the palette changes the focused issue, and the list adds one tab stop for each row", async () => {
  const host = await show();
  document.getElementById("issue-CUL-137")!.focus();
  await userEvent.keyboard("{Control>}k{/Control}");
  await userEvent.click(page.getByRole("option", { name: "Change priority" }));
  await userEvent.click(page.getByRole("option", { name: "Urgent" }));
  await expect
    .element(page.getByRole("button", { name: "Priority of CUL-137: Urgent" }))
    .toBeInTheDocument();
  const stops = [...host.querySelectorAll<HTMLElement>("[data-issue] :is(a, button)")].filter(
    (element) => element.tabIndex >= 0,
  );
  expect(stops).toHaveLength(4);
});

const column = (status: string) =>
  [...page.getByRole("list", { name: status, exact: true }).element().children].map((card) =>
    card.getAttribute("data-card"),
  );

test("a card moved on the board keeps its place and status in the list", async () => {
  await show("TrackerBoard");
  document.querySelector<HTMLElement>('[data-card="CUL-128"] > .culmen-board__handle')!.focus();
  await userEvent.keyboard(" {ArrowRight}{ArrowDown} ");
  await expect.poll(() => column("Todo")).toEqual(["CUL-137", "CUL-128", "CUL-131"]);
  await userEvent.keyboard("p");
  await userEvent.keyboard("Urgent{Enter}");
  await expect
    .poll(() => document.activeElement?.closest("[data-card]")?.textContent)
    .toContain("Urgent");
  await userEvent.click(page.getByRole("radio", { name: "List" }));
  await expect.poll(() => rows("Todo")).toEqual(["CUL-137", "CUL-128", "CUL-131"]);
});

test("keys keep changing the open issue after it leaves the list", async () => {
  await show("TrackerIssueOpen");
  document.getElementById("issue-CUL-142")!.focus();
  await userEvent.keyboard("s");
  await userEvent.keyboard("Done{Enter}");
  await expect.poll(focused).toBe("issue-title");
  await userEvent.keyboard("p");
  await expect.element(page.getByPlaceholder("Change priority of CUL-142")).toBeVisible();
  await userEvent.keyboard("Low{Enter}");
  await expect.element(page.getByText(/^Priority changed from .* to Low$/)).toBeVisible();
  await expect.poll(focused).toBe("issue-title");
  await userEvent.keyboard("j");
  await expect.poll(focused).toBe("issue-CUL-139");
  await userEvent.click(page.getByRole("button", { name: "Close", exact: true }));
  await expect.poll(focused).toBe("issue-CUL-139");
});

test("a focused row wins over the open issue, and an open menu keeps the keys", async () => {
  await show("TrackerIssueOpen");
  document.getElementById("issue-CUL-137")!.focus();
  await userEvent.keyboard("s");
  await expect.element(page.getByPlaceholder("Change status of CUL-137")).toBeVisible();
  await userEvent.keyboard("{Escape}{Escape}");
  await expect.poll(focused).toBe("issue-CUL-137");
  const button = page.getByRole("button", { name: "Priority of CUL-139: High" });
  await userEvent.click(button);
  const menu = page.getByRole("menu");
  await expect.element(menu).toBeVisible();
  (menu.element() as HTMLElement).style.transition = "none";
  await userEvent.keyboard("p");
  expect(document.querySelector(".culmen-command-palette")).toBeNull();
  await userEvent.click(button);
  await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull();
  await expect
    .poll(() => document.activeElement?.closest("[data-issue]")?.getAttribute("data-issue"))
    .toBe("CUL-139");
});

test("switching the project shows its issues and closes the open one", async () => {
  await show("TrackerIssueOpen");
  await userEvent.click(page.getByRole("button", { name: "Project: Culmen" }));
  await expect.element(page.getByRole("option", { name: /Meridian/ })).toBeVisible();
  await userEvent.keyboard("s?");
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  await userEvent.click(page.getByRole("option", { name: /Meridian/ }));
  await expect.poll(() => rows("Todo")).toEqual(["MER-21"]);
  expect(rows("In progress")).toEqual(["MER-24"]);
  expect(new URLSearchParams(location.hash.slice(1)).get("project")).toBe("MER");
  expect(new URLSearchParams(location.hash.slice(1)).get("issue")).toBeNull();
  history.back();
  await expect.poll(() => rows("In progress")).toEqual(["CUL-142", "CUL-139"]);
});
