import { composeStories, setProjectAnnotations } from "@storybook/react-vite";
import type { ComponentType } from "react";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import preview from "../../.storybook/preview.ts";
import { mount } from "../story-support/mount.tsx";
import * as stories from "./workflow-builder.stories.tsx";

setProjectAnnotations(preview);

const composed = composeStories(stories) as unknown as Record<string, ComponentType>;

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
});

test("a step is added, set up, published and tried without dragging", async () => {
  await page.viewport(1280, 760);
  const host = document.body.appendChild(document.createElement("div"));
  const Story = composed["WorkflowDraft"]!;
  dispose = mount(<Story />, host);
  const node = (label: string) =>
    [...host.querySelectorAll<HTMLElement>("[data-node]")].find(
      (entry) => entry.querySelector(".culmen-flow-canvas__handle")!.textContent === label,
    );
  const status = () => host.querySelector("header .culmen-badge")!.textContent;

  await userEvent.click(page.getByRole("button", { name: "Publish" }));
  await expect.poll(() => document.activeElement?.tagName).toBe("TEXTAREA");
  await userEvent.keyboard("We have your ticket.");
  expect(node("Send a reply")!.textContent).not.toContain("Not set up");

  await userEvent.click(page.getByRole("button", { name: "Add", exact: true }));
  await userEvent.click(page.getByRole("menuitem", { name: "Post a message" }));
  await expect.poll(() => node("Post a message")?.textContent).toContain("Not set up");
  await userEvent.click(page.getByRole("button", { name: "Publish" }));
  await expect.poll(() => document.activeElement?.tagName).toBe("SELECT");
  expect(status()).toBe("Draft");
  await userEvent.selectOptions(page.getByLabelText("Channel"), "Support");
  await userEvent.click(page.getByRole("button", { name: "Publish" }));
  await expect.poll(status).toBe("Live");

  await userEvent.click(page.getByRole("button", { name: "Test run" }));
  await expect.poll(() => node("New ticket")!.textContent).toContain("Running");
  await expect.poll(() => node("Tell the team")!.textContent, { timeout: 5000 }).toContain("Done");
  expect(node("Send a reply")!.textContent).toContain("Skipped");

  const name = page.getByLabelText("Name", { exact: true });
  await userEvent.click(name);
  await userEvent.keyboard("!");
  await expect.poll(status).toBe("Changes not live");
  expect(document.activeElement).toBe(name.element());
  await userEvent.clear(name);
  await expect.poll(() => node("Trigger") ?? node("Post a message")).toBeDefined();
  expect(document.activeElement).toBe(name.element());

  node("Post a message")!.querySelector<HTMLElement>("button")!.focus();
  await userEvent.keyboard("{Delete}");
  await expect.poll(() => host.textContent).toContain("Choose a step to see its settings.");
});
