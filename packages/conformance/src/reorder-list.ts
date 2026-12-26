import "@culmen/tokens/theme.css";
import { changedBy, type ComponentSpec } from "@culmen/core";
import { createOperator } from "@culmen/core/engines/bridge";
import type { ListChangeDetails } from "@culmen/core/engines/reorder";
import spec from "@culmen/core/specs/reorder-list";
import axe from "axe-core";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup, structure, type Structure } from "./markup.ts";

interface Item {
  id: string;
  label: string;
}

export const reorderListFixture: readonly Item[] = [
  { id: "lisbon", label: "Lisbon" },
  { id: "porto", label: "Porto" },
  { id: "braga", label: "Braga" },
];

export interface ReorderListContract {
  class?: string;
  readOnly?: boolean;
  hasFields?: boolean;
  onItemsChange?: (items: Item[], details: ListChangeDetails) => void;
}

export type Render = (props: ReorderListContract, container: HTMLElement) => () => void;

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => name !== "data-slot"),
  ),
  children: node.children.map(contract),
});

const watch = () => vi.fn<NonNullable<ReorderListContract["onItemsChange"]>>();

const menuItem = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (entry) => entry.textContent === label,
  );

const heard = () =>
  [...document.querySelectorAll('[aria-live], [role="alert"]')]
    .map((region) => region.textContent)
    .join(" ");

const touchAction = (element: HTMLElement) => getComputedStyle(element).touchAction;

const copy = () => document.querySelector<HTMLElement>("[data-drag-preview]");

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const middle = (element: Element) => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return [x + width / 2, y + height / 2] as const;
};

const pointer = (
  element: Element,
  type: "pointerdown" | "pointermove" | "pointerup",
  [x, y]: readonly [number, number],
  pointerType: string,
) =>
  element.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      isPrimary: true,
      pointerType,
      button: type === "pointermove" ? -1 : 0,
      buttons: type === "pointerup" ? 0 : 1,
      clientX: x,
      clientY: y,
    }),
  );

const dragTo = async (from: Element, to: Element, type = "mouse") => {
  const [x, y] = middle(from);
  const end = [x, middle(to)[1] + (middle(to)[1] > y ? 4 : -4)] as const;
  pointer(from, "pointerdown", [x, y], type);
  pointer(from, "pointermove", end, type);
  await frame();
  await frame();
  return () => pointer(from, "pointerup", end, type);
};

export function describeReorderList(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: ReorderListContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 24rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    const root = host.querySelector<HTMLElement>(".culmen-reorder-list")!;
    const row = (id: string) => root.querySelector<HTMLElement>(`[data-item="${id}"]`)!;
    const handle = (id: string) =>
      row(id).querySelector<HTMLElement>(".culmen-reorder-list__handle")!;
    const order = () =>
      [...root.querySelectorAll<HTMLElement>("[data-item]")]
        .map((entry) => entry.dataset["item"])
        .join(" ");
    const choose = async (id: string, label: string) => {
      if (handle(id).getAttribute("aria-expanded") !== "true") await userEvent.click(handle(id));
      await expect.poll(() => menuItem(label)).toBeDefined();
      await userEvent.click(menuItem(label)!);
      await expect.poll(() => handle(id).getAttribute("aria-expanded")).toBe("false");
    };
    return { root, row, handle, order, choose };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("ReorderList in %s mode", (mode) => {
    test.each([{}, { readOnly: true }])("%j passes axe", async (props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("ReorderList spec conformance", () => {
    test("renders the markup in the spec", () => {
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec as ComponentSpec)({}, expected));
      expect(contract(structure(mount().root))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("only the handle keeps a finger from scrolling the page", () => {
      const { row, handle } = mount();
      expect([handle("porto"), row("porto")].map(touchAction)).toEqual(["none", "auto"]);
    });

    test("defines every documented CSS variable and forwards class", () => {
      const { root } = mount({ class: "app-stops" });
      const style = getComputedStyle(root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
      expect(root.classList.contains("app-stops")).toBe(true);
    });
  });

  describe.runIf(scripted)("ReorderList from the keyboard", () => {
    test("Alt and an arrow key moves the row once, keeps its focus and says where it is", async () => {
      const onItemsChange = watch();
      const { handle, order } = mount({ onItemsChange });
      const button = handle("lisbon");
      button.focus();
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
      await expect.poll(order).toBe("porto lisbon braga");
      await expect.poll(() => document.activeElement).toBe(button);
      await expect.poll(heard).toContain("Lisbon is now 2 of 3.");
      expect(button.getAttribute("aria-expanded")).toBe("false");
      expect(onItemsChange).toHaveBeenCalledOnce();
      const [items, details] = onItemsChange.mock.calls[0]!;
      expect(items.map(({ id }) => id)).toEqual(["porto", "lisbon", "braga"]);
      expect(details.move).toEqual({
        item: "lisbon",
        from: 0,
        to: 1,
        before: "braga",
        after: "porto",
      });
      expect([details.reason, details.source, changedBy(details)]).toEqual([
        "move-key",
        "keyboard",
        "person",
      ]);
      await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
      await expect.poll(order).toBe("lisbon porto braga");
      await expect.poll(() => document.activeElement).toBe(button);
    });

    test("a row at the end says that it cannot go further and changes nothing", async () => {
      const onItemsChange = watch();
      const { handle, order } = mount({ onItemsChange });
      handle("braga").focus();
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
      await expect.poll(heard).toContain("Braga can't go further that way.");
      expect(onItemsChange).not.toHaveBeenCalled();
      expect(order()).toBe("lisbon porto braga");
    });

    test("Tab goes from a handle to the field in its row", async () => {
      const { row, handle } = mount({ hasFields: true });
      handle("lisbon").focus();
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toBe(row("lisbon").querySelector("input"));
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toBe(handle("porto"));
    });

    test("a field keeps its element, its text and the focus, and its keys move nothing", async () => {
      const onItemsChange = watch();
      const { row, handle, order } = mount({ hasFields: true, onItemsChange });
      const field = row("lisbon").querySelector("input")!;
      await userEvent.click(field);
      await userEvent.keyboard("two nights ");
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}{Enter}");
      expect(onItemsChange).not.toHaveBeenCalled();
      handle("lisbon").focus();
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
      await expect.poll(order).toBe("porto lisbon braga");
      expect(row("lisbon").querySelector("input")).toBe(field);
      expect(field.value).toBe("two nights ");
      field.focus();
      (await dragTo(handle("braga"), row("porto")))();
      await expect.poll(order).toBe("braga porto lisbon");
      await frame();
      expect(document.activeElement).toBe(field);
      expect(field.value).toBe("two nights ");
    });
  });

  describe.runIf(scripted)("ReorderList from its menu", () => {
    test("moves a row one place or to an end, and gives the focus back", async () => {
      const onItemsChange = watch();
      const { handle, order, choose } = mount({ onItemsChange });
      handle("lisbon").focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => menuItem("Move down")).toBeDefined();
      expect(menuItem("Move up")!.getAttribute("aria-disabled")).toBe("true");
      expect(menuItem("Move to top")!.getAttribute("aria-disabled")).toBe("true");
      await expect.poll(() => document.activeElement).toBe(menuItem("Move up"));
      await userEvent.keyboard("{ArrowDown}{Enter}");
      await expect.poll(order).toBe("porto lisbon braga");
      await expect.poll(() => document.activeElement).toBe(handle("lisbon"));
      await choose("lisbon", "Move up");
      expect(order()).toBe("lisbon porto braga");
      await choose("lisbon", "Move to bottom");
      expect(order()).toBe("porto braga lisbon");
      await choose("lisbon", "Move to top");
      expect(order()).toBe("lisbon porto braga");
      await expect.poll(() => document.activeElement).toBe(handle("lisbon"));
      expect(new Set(onItemsChange.mock.calls.map(([, { reason }]) => reason))).toEqual(
        new Set(["item-press"]),
      );
    });
  });

  describe.runIf(scripted)("ReorderList by dragging", () => {
    test("moves a row by its handle, which does not open its menu", async () => {
      const onItemsChange = watch();
      const { row, handle, order } = mount({ onItemsChange });
      await userEvent.dragAndDrop(handle("lisbon"), row("braga"), {
        steps: 8,
        targetPosition: { x: 20, y: 40 },
      });
      await expect.poll(order).toBe("porto braga lisbon");
      expect(handle("lisbon").getAttribute("aria-expanded")).toBe("false");
      expect(onItemsChange).toHaveBeenCalledOnce();
      const [, details] = onItemsChange.mock.calls[0]!;
      expect(details.move).toEqual({ item: "lisbon", from: 0, to: 2, after: "braga" });
      expect([details.reason, details.source]).toEqual(["drag", "mouse"]);
      await expect.poll(heard).toContain("Lisbon is now 3 of 3.");
    });

    test("takes a finger on the handle and leaves one on the row to scroll", async () => {
      const onItemsChange = watch();
      const { row, order, handle } = mount({ onItemsChange });
      (await dragTo(row("lisbon"), row("braga"), "touch"))();
      expect(order()).toBe("lisbon porto braga");
      (await dragTo(handle("lisbon"), row("braga"), "touch"))();
      await expect.poll(order).toBe("porto braga lisbon");
      expect(onItemsChange).toHaveBeenCalledOnce();
    });

    test("shows where the row will land, and Escape puts it back", async () => {
      const onItemsChange = watch();
      const { row, handle, order } = mount({ onItemsChange });
      const release = await dragTo(handle("lisbon"), row("braga"));
      await expect.poll(order).toBe("porto braga lisbon");
      expect(row("lisbon").dataset["dragging"]).toBe("");
      expect(copy()!.textContent).toContain("Lisbon");
      await userEvent.keyboard("{Escape}");
      await expect.poll(order).toBe("lisbon porto braga");
      expect(copy()).toBeNull();
      expect(row("lisbon").dataset["dragging"]).toBeUndefined();
      release();
      expect(onItemsChange).not.toHaveBeenCalled();
      await expect.poll(heard).toContain("Lisbon stays at 1 of 3.");
    });
  });

  test.runIf(scripted)("ReorderList stays as it is each time the app refuses a move", async () => {
    const reasons: string[] = [];
    const { row, handle, order, choose } = mount({
      onItemsChange: (_, details) => {
        reasons.push(`${details.reason} ${details.move.to}`);
        details.cancel();
      },
    });
    handle("lisbon").focus();
    await userEvent.keyboard("{Alt>}{ArrowDown}{ArrowDown}{/Alt}");
    await expect.poll(heard).toContain("Lisbon stays at 1 of 3.");
    expect(document.activeElement).toBe(handle("lisbon"));
    await choose("lisbon", "Move down");
    await choose("lisbon", "Move down");
    for (let times = 0; times < 2; times++) {
      (await dragTo(handle("lisbon"), row("braga")))();
      await expect.poll(order).toBe("lisbon porto braga");
    }
    expect(reasons).toEqual([
      "move-key 1",
      "move-key 1",
      "item-press 1",
      "item-press 1",
      "drag 2",
      "drag 2",
    ]);
  });

  test.runIf(scripted)(
    "ReorderList refuses a move from an agent when it is read only",
    async () => {
      const onItemsChange = watch();
      const { order } = mount({ readOnly: true, onItemsChange });
      const operator = createOperator();
      disposers.push(() => operator.destroy());
      const agent = operator.agent({ id: "planner" });
      const { ref } = agent.snapshot().find(({ actions }) => actions.includes("move"))!;
      await agent.act({ steps: [{ ref, action: "move", args: [{ item: "lisbon", index: 2 }] }] });
      expect(onItemsChange).not.toHaveBeenCalled();
      expect(order()).toBe("lisbon porto braga");
    },
  );

  test.runIf(scripted)("ReorderList draws no handle and no hint when it is read only", () => {
    const { root, order } = mount({ readOnly: true });
    expect(root.querySelector("button, .culmen-reorder-list__hint")).toBeNull();
    expect(order()).toBe("lisbon porto braga");
  });
}
