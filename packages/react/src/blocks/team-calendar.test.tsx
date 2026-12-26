import { composeStories, setProjectAnnotations } from "@storybook/react-vite";
import type { ComponentType } from "react";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import preview from "../../.storybook/preview.ts";
import { mount } from "../story-support/mount.tsx";
import * as stories from "./team-calendar.stories.tsx";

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

const event = (name: RegExp) => page.getByRole("button", { name }).first();

test("an added event shows in both layouts and can be undone", async () => {
  await show("TeamCalendarWeek");
  await page.getByRole("button", { name: "Add event" }).click();
  const form = page.getByRole("dialog", { name: "New event" });
  await form.getByLabelText("Title").fill("Retro");
  await userEvent.selectOptions(form.getByLabelText("Person"), "Ada Okafor");
  await form.getByRole("button", { name: "Add event" }).click();
  await expect.element(event(/^Retro/)).toBeVisible();
  await page.getByRole("radio", { name: "People" }).click();
  await expect.element(event(/^Retro.*Ada Okafor/)).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect.element(event(/^Retro/)).not.toBeInTheDocument();
});

test("an event that ends before it starts says so, and midnight ends the day", async () => {
  await show("TeamCalendarWeek");
  await page.getByRole("button", { name: "Add event" }).click();
  const form = page.getByRole("dialog", { name: "New event" });
  const to = () => form.getByRole("group", { name: "To" });
  await form.getByLabelText("Title").fill("Release");
  await to().getByRole("spinbutton").first().click();
  await userEvent.keyboard("0800AM");
  await form.getByRole("button", { name: "Add event" }).click();
  await expect
    .element(form.getByRole("alert").filter({ hasText: /./ }))
    .toHaveTextContent("The event has to end after it starts.");
  await to().getByRole("spinbutton").first().click();
  await userEvent.keyboard("1200AM");
  await form.getByRole("button", { name: "Add event" }).click();
  await expect.element(event(/^Release/)).toBeVisible();
});

test("a move keeps the events that the person filter hides", async () => {
  await show("TeamCalendarPeople");
  const person = page.getByLabelText("Person");
  await userEvent.selectOptions(person, "Ada Okafor");
  await expect.element(event(/^Interview/)).not.toBeInTheDocument();
  (event(/^Standup/).element() as HTMLElement).focus();
  await userEvent.keyboard(" {ArrowRight} ");
  await expect.element(page.getByText("Moved Standup")).toBeVisible();
  await userEvent.selectOptions(person, "Everyone");
  await expect.element(event(/^Interview/)).toBeVisible();
});
