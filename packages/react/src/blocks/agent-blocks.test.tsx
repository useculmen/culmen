import type { ComponentType } from "react";
import { composeStories, setProjectAnnotations } from "@storybook/react-vite";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import preview from "../../.storybook/preview.ts";
import { mount } from "../story-support/mount.tsx";
import * as workspace from "./data-workspace.stories.tsx";
import * as documents from "./document.stories.tsx";
import * as form from "./form.stories.tsx";
import * as whiteboard from "./whiteboard.stories.tsx";

setProjectAnnotations(preview);

interface Tool {
  name: string;
  execute: (input: object) => Promise<{ ok: boolean; result?: Record<string, unknown> }>;
}

const composed = {
  ...composeStories(workspace),
  ...composeStories(documents),
  ...composeStories(form),
  ...composeStories(whiteboard),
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

test("an agent arranges the orders in one call each, and the person puts it back", async () => {
  await show("OrdersForAgents");
  expect(tools.size).toBeLessThanOrEqual(25);
  await call("showView", { view: "late" });
  await call("groupBy", { key: "packer" });
  expect((await call("readRows", { limit: 1 })).result).toMatchObject({
    total: 12,
    groupBy: "packer",
  });
  await expect
    .element(
      page.getByText(
        /^Status is To pack or Packed\. Ship by is on or before .*\. Sorted by Ship by, ascending\. Grouped by Packer$/,
      ),
    )
    .toBeVisible();
  await page.getByRole("button", { name: "Undo: View" }).click();
  await expect.element(page.getByRole("combobox", { name: "Groups" })).toHaveValue("");
  await expect.element(page.getByRole("radio", { name: "All orders" })).toBeChecked();
  expect((await call("readRows", { limit: 1 })).result).toMatchObject({ total: 2000 });
});

test("an agent cannot keep the values it proposes", async () => {
  await show("OrdersForAgents");
  await call("editCells", { cells: [{ rowId: "SO-6120", key: "note", value: "Mine" }] });
  expect((await call("press", { control: "Keep all" })).ok).toBe(false);
  expect((await call("readRows", { limit: 1 })).result).toMatchObject({
    rows: [{ note: "", waitingForPerson: { note: "Mine" } }],
  });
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
    leave: ["2026-11-02", "2026-11-06"],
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

test("an agent suggests a change to a document, and only the person puts it in", async () => {
  await show("DocumentForAgents");
  expect(tools.size).toBeLessThanOrEqual(25);
  const change = { before: "Turn it on for staff", after: "Turn it on for the support team" };
  expect((await call("suggestChanges", { changes: [change] })).ok).toBe(true);
  expect((await call("suggestChanges", { changes: [{ before: "Nowhere", after: "" }] })).ok).toBe(
    false,
  );
  expect((await call("press", { control: "Keep: Change 1 of 1" })).ok).toBe(false);
  const read = async () => (await call("readDocument")).result as { text: string };
  expect(await read()).toMatchObject({ waiting: [change] });
  expect((await read()).text).toContain(change.before);
  await page.getByRole("button", { name: "Keep: Change 1 of 1" }).click();
  await expect.poll(async () => (await read()).text).toContain(change.after);
  expect(await read()).toMatchObject({ waiting: [] });
});

test("an agent works on a board, and the person keeps one change and undoes the rest", async () => {
  await show("BoardForAgents");
  expect(tools.size).toBeLessThanOrEqual(25);
  const texts = async () => {
    const { objects } = (await call("readBoard", { limit: 50 })).result as {
      objects: { text?: string }[];
    };
    return objects.map(({ text }) => text);
  };
  const before = await texts();
  await page.getByRole("button", { name: "Suggest next steps" }).click();
  await expect.element(page.getByText("6 changes to review")).toBeVisible();
  expect(await texts()).toContain("Import real files in the tests");
  await expect
    .element(page.getByRole("option", { name: "Text: Release 2.0, selected by Planner" }))
    .toBeInTheDocument();
  expect((await call("press", { control: "Keep all" })).ok).toBe(false);
  await page.getByRole("button", { name: "Keep: Text of Text: Release 2.0" }).click();
  await page.getByRole("button", { name: "Undo all" }).click();
  await expect
    .poll(texts)
    .toEqual(before.map((text) => (text === "Next release" ? "Release 2.0" : text)));
});
