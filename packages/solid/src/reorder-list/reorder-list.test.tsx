import "@culmen/css/reorder-list.css";
import { describeReorderList, reorderListFixture } from "@culmen/conformance/reorder-list";
import { render, type JSX } from "@solidjs/web";
import { createMemo, createSignal, createStore, flush, omit } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { ReorderList, type ReorderListItem } from "./reorder-list.tsx";

describeReorderList((props, container) => {
  const rest = omit(props, "hasFields");
  const dispose = render(
    () =>
      props.hasFields ? (
        <ReorderList aria-label="Stops" defaultItems={reorderListFixture} {...rest}>
          {(item) => <input aria-label={`Note for ${item.label}`} />}
        </ReorderList>
      ) : (
        <ReorderList aria-label="Stops" defaultItems={reorderListFixture} {...rest} />
      ),
    container,
  );
  flush();
  return dispose;
});

const renderList = (content: () => JSX.Element) => {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(content, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const row = (id: string) => host.querySelector<HTMLElement>(`[data-item="${id}"]`)!;
  const handle = (id: string) => row(id).querySelector<HTMLElement>("button")!;
  const order = () =>
    [...host.querySelectorAll<HTMLElement>("[data-item]")]
      .map((entry) => entry.dataset["item"])
      .join(" ");
  return { row, handle, order };
};

test("a move builds on the one before it when the app stores moves late", async () => {
  const [items, setItems] = createSignal<readonly ReorderListItem[]>(reorderListFixture);
  const answers: (() => void)[] = [];
  const { handle, order } = renderList(() => (
    <ReorderList items={items()} onItemsChange={(next) => answers.push(() => setItems(next))} />
  ));
  handle("lisbon").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{ArrowDown}{/Alt}");
  handle("porto").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  expect(answers).toHaveLength(3);
  for (const answer of answers) {
    answer();
    flush();
  }
  expect(order()).toBe("braga porto lisbon");
});

test("a move back to the stored order counts when the app stores moves late", async () => {
  const [items, setItems] = createSignal<readonly ReorderListItem[]>(reorderListFixture);
  const answers: (() => void)[] = [];
  const { handle, order } = renderList(() => (
    <ReorderList items={items()} onItemsChange={(next) => answers.push(() => setItems(next))} />
  ));
  handle("lisbon").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{ArrowUp}{/Alt}");
  expect(answers).toHaveLength(2);
  for (const answer of answers) {
    answer();
    flush();
  }
  expect(order()).toBe("lisbon porto braga");
});

test("a move keeps every row as it is when the app stores new objects", async () => {
  const [items, setItems] = createSignal<readonly ReorderListItem[]>(reorderListFixture);
  const drawn = vi.fn<(id: string) => void>();
  const { row, handle, order } = renderList(() => (
    <ReorderList
      items={items()}
      onItemsChange={(next) =>
        setItems(
          next.map((item) => ({
            ...item,
            label: `${item.label}${item.id === "porto" ? "!" : ""}`,
          })),
        )
      }
    >
      {(item) => {
        const text = createMemo(() => {
          drawn(item.id);
          return item.label;
        });
        return <b>{text()}</b>;
      }}
    </ReorderList>
  ));
  drawn.mockClear();
  const texts = ["lisbon", "porto", "braga"].map((id) => row(id).querySelector("b"));
  handle("porto").focus();
  await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
  await expect.poll(order).toBe("porto lisbon braga");
  expect(row("porto").textContent).toBe("Porto!");
  expect(["lisbon", "porto", "braga"].map((id) => row(id).querySelector("b"))).toEqual(texts);
  expect(drawn.mock.calls).toEqual([["porto"]]);
});

test("follows items that a store changes in place", () => {
  const [stops, setStops] = createStore({ all: structuredClone([...reorderListFixture]) });
  const { row, handle, order } = renderList(() => <ReorderList items={stops.all} />);
  setStops(({ all }) => {
    all[0]!.label = "Lisbon center";
    all.push({ id: "faro", label: "Faro" });
  });
  flush();
  expect(order()).toBe("lisbon porto braga faro");
  expect(row("lisbon").textContent).toBe("Lisbon center");
  expect(handle("lisbon").getAttribute("aria-label")).toBe("Move Lisbon center");
});

test("storing the items before a move undoes it for good", async () => {
  const [items, setItems] = createSignal<readonly ReorderListItem[]>(reorderListFixture);
  const { handle, order } = renderList(() => (
    <ReorderList items={items()} onItemsChange={(next) => setItems(next)} />
  ));
  handle("braga").focus();
  await userEvent.keyboard("{Alt>}{ArrowUp}{ArrowUp}{/Alt}");
  await expect.poll(order).toBe("braga lisbon porto");
  setItems(reorderListFixture);
  flush();
  expect(order()).toBe("lisbon porto braga");
  handle("porto").focus();
  await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
  await expect.poll(order).toBe("porto lisbon braga");
});

test.each([true, false])(
  "focus stays in a row that moves (moves nodes: %s)",
  async (movesNodes) => {
    const { moveBefore } = Element.prototype as { moveBefore?: unknown };
    if (!movesNodes) Object.assign(Element.prototype, { moveBefore: undefined });
    onTestFinished(() => {
      Object.assign(Element.prototype, { moveBefore });
    });
    const [items, setItems] = createSignal<readonly ReorderListItem[]>(reorderListFixture);
    const { row, handle, order } = renderList(() => (
      <ReorderList items={items()} onItemsChange={(next) => setItems(next)}>
        {(item) => <input aria-label={item.label} />}
      </ReorderList>
    ));
    for (const id of ["lisbon", "braga"]) {
      handle(id).focus();
      await userEvent.keyboard(`{Alt>}{${id === "braga" ? "ArrowUp" : "ArrowDown"}}{/Alt}`);
      await expect.poll(() => document.activeElement).toBe(handle(id));
    }
    expect(order()).toBe("porto braga lisbon");
    const field = row("lisbon").querySelector("input")!;
    field.focus();
    setItems((now) => now.toReversed());
    flush();
    await expect.poll(() => document.activeElement).toBe(field);
    expect(order()).toBe("lisbon braga porto");
  },
);
