import "@culmen/css/memory-panel.css";
import { describeMemoryPanel, memoryFixture } from "@culmen/conformance/memory-panel";
import type { MemoryRow } from "@culmen/core";
import { Activity } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount as mountElement, mountWith } from "../story-support/mount.tsx";
import { MemoryPanel } from "./memory-panel.tsx";

describeMemoryPanel(({ class: className, ...props }, container) =>
  mountElement(
    <MemoryPanel
      items={memoryFixture}
      onAdd={() => {}}
      onEdit={() => {}}
      onForget={() => {}}
      {...props}
      className={className}
    />,
    container,
  ),
);

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const rows = () => [...document.querySelectorAll(".culmen-memory-panel__item")];

const texts = () =>
  [...document.querySelectorAll(".culmen-memory-panel__text")].map((text) => text.textContent);

const forget = (index: number) =>
  rows()[index]!.querySelector<HTMLElement>(".culmen-memory-panel__forget")!;

const mount = () => {
  let items: MemoryRow[] = ["a", "b", "c"].map((id) => ({ id, text: `Memory ${id}` }));
  const change = (next: MemoryRow[]) => {
    items = next;
    shown.set(next);
  };
  const shown = mountWith(
    items,
    (given) => (
      <MemoryPanel
        items={given}
        onEdit={() => {}}
        onForget={(id) => change(items.filter((item) => item.id !== id))}
      />
    ),
    document.body,
  );
  dispose = shown.dispose;
  return change;
};

test("moves focus to the memory that takes the place of a forgotten one", async () => {
  mount();
  forget(1).focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.activeElement).toBe(forget(1));
  expect(texts()).toEqual(["Memory a", "Memory c"]);
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.activeElement).toBe(forget(0));
  await userEvent.keyboard("{Enter}");
  await expect
    .poll(() => document.activeElement)
    .toBe(document.querySelector(".culmen-memory-panel__title"));
});

test("forgets one memory for a held key and for a double click", async () => {
  mount();
  forget(0).focus();
  await userEvent.keyboard("{Enter>4/}");
  expect(texts()).toEqual(["Memory b", "Memory c"]);
  await userEvent.dblClick(forget(0));
  expect(texts()).toEqual(["Memory c"]);
});

test("waits for a slow removal, and forgets a refused one", async () => {
  const items: MemoryRow[] = [
    { id: "a", text: "Memory a" },
    { id: "b", text: "Memory b" },
  ];
  let refuses = false;
  const shown = mountWith(
    items,
    (given) => <MemoryPanel items={given} onForget={(_, details) => refuses && details.cancel()} />,
    document.body,
  );
  dispose = shown.dispose;
  forget(0).focus();
  await userEvent.keyboard("{Enter}");
  shown.set(items.map((item) => ({ ...item })));
  shown.set(items.slice(1));
  await expect.poll(() => document.activeElement).toBe(forget(0));
  refuses = true;
  await userEvent.keyboard("{Enter}");
  forget(0).blur();
  shown.set([]);
  await new Promise((resolve) => setTimeout(resolve));
  expect(document.activeElement).toBe(document.body);
});

test("saves once while the first save is open", async () => {
  const onAdd = vi.fn(() => new Promise<void>(() => {}));
  dispose = mountElement(<MemoryPanel items={[]} onAdd={onAdd} />, document.body);
  await userEvent.click(document.querySelector(".culmen-memory-panel__add")!);
  await userEvent.fill(document.querySelector("textarea")!, "Reviews on Friday");
  const form = document.querySelector("form")!;
  form.requestSubmit();
  form.requestSubmit();
  expect(onAdd).toHaveBeenCalledTimes(1);
});

test("leaves focus where the person went while it saved", async () => {
  const { promise, resolve } = Promise.withResolvers<void>();
  const other = document.body.appendChild(document.createElement("input"));
  dispose = mountElement(
    <MemoryPanel items={[{ id: "a", text: "Memory a" }]} onEdit={() => promise} />,
    document.body,
  );
  await userEvent.click(rows()[0]!.querySelector(".culmen-memory-panel__edit")!);
  await userEvent.fill(document.querySelector("textarea")!, "Memory a, corrected");
  await userEvent.click(document.querySelector(".culmen-memory-panel__save")!);
  await userEvent.keyboard("{Escape}");
  expect(document.querySelector("textarea")).not.toBeNull();
  other.focus();
  resolve();
  await expect.poll(() => document.querySelector("textarea")).toBeNull();
  expect(document.activeElement).toBe(other);
});

test("keeps what the person writes while the list changes in place", async () => {
  const change = mount();
  await userEvent.click(rows()[1]!.querySelector(".culmen-memory-panel__edit")!);
  const field = document.querySelector("textarea")!;
  await userEvent.fill(field, "Memory b, corrected");
  change([
    { id: "d", text: "Memory d" },
    { id: "a", text: "Memory a, changed" },
    { id: "b", text: "Memory b" },
  ]);
  expect(document.querySelector("textarea")).toBe(field);
  expect(field.value).toBe("Memory b, corrected");
  expect(document.activeElement).toBe(field);
  expect(rows()).toHaveLength(3);
  expect(texts()).toEqual(["Memory d", "Memory a, changed"]);
});

test("closes the editor when the save ends while the panel is hidden", async () => {
  const { promise, resolve } = Promise.withResolvers<void>();
  const shown = mountWith<"visible" | "hidden">(
    "visible",
    (mode) => (
      <Activity mode={mode}>
        <MemoryPanel items={[{ id: "a", text: "Memory a" }]} onEdit={() => promise} />
      </Activity>
    ),
    document.body,
  );
  dispose = shown.dispose;
  await userEvent.click(rows()[0]!.querySelector(".culmen-memory-panel__edit")!);
  await userEvent.fill(document.querySelector("textarea")!, "Memory a, corrected");
  await userEvent.click(document.querySelector(".culmen-memory-panel__save")!);
  shown.set("hidden");
  resolve();
  await promise;
  shown.set("visible");
  await expect.poll(() => document.querySelector("form")).toBeNull();
});
