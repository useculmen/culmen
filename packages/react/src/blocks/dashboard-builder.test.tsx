import { composeStories, setProjectAnnotations } from "@storybook/react-vite";
import type { ComponentType } from "react";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import preview from "../../.storybook/preview.ts";
import { mount } from "../story-support/mount.tsx";
import * as stories from "./dashboard-builder.stories.tsx";

setProjectAnnotations(preview);

const composed = composeStories(stories) as unknown as Record<string, ComponentType>;

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
});

const press = (name: string) => userEvent.click(page.getByRole("button", { name, exact: true }));

const focused = () =>
  document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent;

test("a tile is added, removed and brought back, and a layout is saved or discarded", async () => {
  await page.viewport(1280, 760);
  const host = document.body.appendChild(document.createElement("div"));
  const Story = composed["DashboardView"]!;
  dispose = mount(<Story />, host);
  const titles = () =>
    [...host.querySelectorAll("[data-tile] h2")].map(({ textContent }) => textContent);
  const saved = titles();

  await press("Edit");
  await expect.poll(focused).toBe("Add a tile");
  await press("Add a tile");
  await userEvent.click(page.getByRole("menuitem", { name: "Visitors" }));
  await userEvent.click(page.getByRole("menuitem", { name: "Table" }));
  await expect.poll(focused).toBe("Change Visitors by channel");
  await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
  const arranged = titles();
  expect(arranged).not.toEqual([...saved, "Visitors by channel"]);
  await userEvent.keyboard("{Delete}");
  await expect.poll(titles).toHaveLength(saved.length);
  await press("Undo");
  await expect.poll(titles).toEqual(arranged);
  await expect.poll(focused).toBe("Change Visitors by channel");
  await press("Discard");
  await expect.poll(titles).toEqual(saved);
  await expect.poll(focused).toBe("Edit");

  await press("Edit");
  expect(page.getByRole("button", { name: "Undo" }).query()).toBeNull();
  host.querySelector<HTMLElement>('[aria-label="Change Orders"]')!.focus();
  await userEvent.keyboard("{Delete}");
  await press("Save");
  await expect.poll(titles).toEqual(saved.filter((title) => title !== "Orders"));
  expect(host.querySelector('[aria-label^="Change "]')).toBeNull();
});
