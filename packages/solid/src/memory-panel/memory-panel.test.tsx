import "@culmen/css/memory-panel.css";
import { describeMemoryPanel, memoryFixture } from "@culmen/conformance/memory-panel";
import type { MemoryRow } from "@culmen/core";
import { render } from "@solidjs/web";
import { createSignal, createStore, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { MemoryPanel } from "./memory-panel.tsx";

describeMemoryPanel((props, container) => {
  const dispose = render(
    () => (
      <MemoryPanel
        items={memoryFixture}
        onAdd={() => {}}
        onEdit={() => {}}
        onForget={() => {}}
        {...props}
      />
    ),
    container,
  );
  flush();
  return dispose;
});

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
  const [store, setStore] = createStore<{ items: MemoryRow[] }>({
    items: ["a", "b", "c"].map((id) => ({ id, text: `Memory ${id}` })),
  });
  dispose = render(
    () => (
      <MemoryPanel
        items={store.items}
        onEdit={() => {}}
        onForget={(id) =>
          setStore((draft) => {
            draft.items.splice(
              draft.items.findIndex((item) => item.id === id),
              1,
            );
          })
        }
      />
    ),
    document.body,
  );
  flush();
  return setStore;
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
  const [items, setItems] = createSignal<MemoryRow[]>([
    { id: "a", text: "Memory a" },
    { id: "b", text: "Memory b" },
  ]);
  let refuses = false;
  dispose = render(
    () => <MemoryPanel items={items()} onForget={(_, details) => refuses && details.cancel()} />,
    document.body,
  );
  flush();
  forget(0).focus();
  await userEvent.keyboard("{Enter}");
  setItems((all) => all.map((item) => ({ ...item })));
  flush();
  setItems((all) => all.slice(1));
  flush();
  await expect.poll(() => document.activeElement).toBe(forget(0));
  refuses = true;
  await userEvent.keyboard("{Enter}");
  forget(0).blur();
  setItems([]);
  flush();
  await new Promise((resolve) => setTimeout(resolve));
  expect(document.activeElement).toBe(document.body);
});

test("saves once while the first save is open", async () => {
  const onAdd = vi.fn(() => new Promise<void>(() => {}));
  dispose = render(() => <MemoryPanel items={[]} onAdd={onAdd} />, document.body);
  flush();
  await userEvent.click(document.querySelector(".culmen-memory-panel__add")!);
  await userEvent.fill(document.querySelector("textarea")!, "Reviews on Friday");
  const form = document.querySelector("form")!;
  form.requestSubmit();
  flush();
  form.requestSubmit();
  expect(onAdd).toHaveBeenCalledTimes(1);
});

test("leaves focus where the person went while it saved", async () => {
  const { promise, resolve } = Promise.withResolvers<void>();
  const other = document.body.appendChild(document.createElement("input"));
  dispose = render(
    () => <MemoryPanel items={[{ id: "a", text: "Memory a" }]} onEdit={() => promise} />,
    document.body,
  );
  flush();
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
  const setStore = mount();
  await userEvent.click(rows()[1]!.querySelector(".culmen-memory-panel__edit")!);
  const field = document.querySelector("textarea")!;
  await userEvent.fill(field, "Memory b, corrected");
  setStore((draft) => {
    draft.items[0]!.text = "Memory a, changed";
    draft.items.pop();
    draft.items.unshift({ id: "d", text: "Memory d" });
  });
  flush();
  expect(document.querySelector("textarea")).toBe(field);
  expect(field.value).toBe("Memory b, corrected");
  expect(document.activeElement).toBe(field);
  expect(rows()).toHaveLength(3);
  expect(texts()).toEqual(["Memory d", "Memory a, changed"]);
});
