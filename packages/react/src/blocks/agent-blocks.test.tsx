import type { ComponentType } from "react";
import { composeStories, setProjectAnnotations } from "@storybook/react-vite";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import preview from "../../.storybook/preview.ts";
import { mount } from "../story-support/mount.tsx";
import * as form from "./form.stories.tsx";

setProjectAnnotations(preview);

interface Tool {
  name: string;
  execute: (input: object) => Promise<{ ok: boolean; result?: Record<string, unknown> }>;
}

const composed = {
  ...composeStories(form),
} as unknown as Record<string, ComponentType>;

const tools = new Map<string, Tool>();
let dispose: (() => void) | undefined;

const show = async (name: string) => {
  const root = document.body.appendChild(document.createElement("div"));
  const Story = composed[name]!;
  dispose = mount(<Story />, root);
  await expect.poll(() => tools.size).toBeGreaterThan(4);
};

const call = (name: string, input: object = {}) => tools.get(name)!.execute(input);

beforeEach(async () => {
  await page.viewport(1280, 760);
  Object.defineProperty(document, "modelContext", {
    configurable: true,
    value: {
      registerTool: async (tool: Tool, { signal }: { signal: AbortSignal }) => {
        tools.set(tool.name, tool);
        signal.addEventListener("abort", () => tools.delete(tool.name));
      },
    },
  });
});

afterEach(async () => {
  dispose?.();
  Reflect.deleteProperty(document, "modelContext");
  document.body.replaceChildren();
  await page.viewport(414, 896);
});

test("one undo puts back an answer that an agent changed in two ways", async () => {
  await show("FormForAgents");
  await call("fillRequest", { name: "Ann" });
  await call("setControls", { controls: [{ control: "Full name", value: "Bob" }] });
  const name = page.getByRole("textbox", { name: /Full name/ });
  await expect.element(name).toHaveValue("Bob");
  await page.getByRole("button", { name: "Undo all" }).click();
  await expect.element(name).toHaveValue("");
});

test("an agent fills in every step, and only the person's answer sends the request", async () => {
  await show("FormForAgents");
  expect(tools.size).toBeLessThanOrEqual(25);
  await call("fillRequest", {
    name: "Mona Reed",
    email: "mona@example.com",
    team: "Design",
    firstDay: "2026-11-02",
    lastDay: "2026-11-06",
    cover: "Omar",
  });
  const denied = call("sendRequest");
  await page.getByRole("button", { name: "Deny" }).click();
  expect((await denied).ok).toBe(false);
  const sent = call("sendRequest");
  await page.getByRole("button", { name: "Allow" }).click();
  expect((await sent).ok).toBe(true);
  await expect.element(page.getByRole("heading", { name: "Request sent" })).toBeVisible();
});
