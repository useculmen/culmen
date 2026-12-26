import "@culmen/tokens/theme.css";
import { sharedAnnouncer, type SpecProps } from "@culmen/core";
import spec from "@culmen/core/specs/field-list";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup, structure } from "./markup.ts";
import { expectNoAxeViolations } from "./overlay.ts";

export const firstRows: readonly string[] = ["a", "b"];

export const fieldListFixture = {
  label: "Stops",
  addLabel: "Add stop",
  rowLabel: (index: number) => `Stop ${index + 1}`,
} as const;

export type RowsChange = (rows: readonly string[]) => readonly string[];

export interface FieldListContract extends SpecProps<typeof spec> {
  class?: string;
  label?: string;
  description?: string;
  error?: string;
  first?: readonly string[];
  field?: "city" | "none" | "pickup" | "stay" | "notes";
  min?: number;
  max?: number;
  onAdd?: () => void;
  onRemove?: (id: string) => void;
  onMove?: (id: string, to: number) => void;
  apply?: (change: () => void) => void;
}

export type Render = (props: FieldListContract, container: HTMLElement) => () => void;

const without = (rows: readonly string[], id: string) => rows.filter((row) => row !== id);

export const fieldListApp = (
  { apply = (change) => change(), ...given }: FieldListContract,
  change: (next: RowsChange) => void,
) => {
  let added = 0;
  return {
    onAdd: () => {
      given.onAdd?.();
      added += 1;
      const id = `new-${added}`;
      apply(() => change((rows) => [...rows, id]));
    },
    onRemove: (id: string) => {
      given.onRemove?.(id);
      apply(() => change((rows) => without(rows, id)));
    },
    onMove: (id: string, to: number) => {
      given.onMove?.(id, to);
      apply(() => change((rows) => without(rows, id).toSpliced(to, 0, id)));
    },
  };
};

const menuItem = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (entry) => entry.textContent === label,
  );

const heard = () => sharedAnnouncer().history().at(-1)?.text;

const focused = () => document.activeElement;

const alt = (key: "ArrowUp" | "ArrowDown") => userEvent.keyboard(`{Alt>}{${key}}{/Alt}`);

const remove = async (button: HTMLElement) => {
  await userEvent.click(button);
  await expect.poll(() => menuItem("Remove")).toBeDefined();
  await userEvent.click(menuItem("Remove")!);
};

export function describeFieldList(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];

  document.body.classList.add("culmen");

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const mount = (props: FieldListContract = {}, width = "36rem") => {
    const host = document.createElement("main");
    host.style.cssText = `inline-size: ${width}; background: var(--culmen-color-bg-canvas)`;
    document.body.append(host);
    const given = { label: fieldListFixture.label, ...props };
    disposers.push(render(given, host));
    const root = host.querySelector<HTMLFieldSetElement>(".culmen-field-list")!;
    const all = <E extends HTMLElement>(selector: string) => [
      ...root.querySelectorAll<E>(selector),
    ];
    const rows = () => all(".culmen-field-list__row");
    return {
      host,
      root,
      rows,
      cities: () => all<HTMLInputElement>('[name="city"]'),
      menus: () => all<HTMLButtonElement>(".culmen-field-list__menu"),
      names: () => all(".culmen-field-list__name").map((name) => name.textContent),
      add: () => all<HTMLButtonElement>(".culmen-field-list__add")[0]!,
    };
  };

  describe("FieldList spec conformance", () => {
    test.each([
      {},
      { description: "In this order.", error: "Add a stop in Pune." },
      { disabled: true },
    ])("renders the markup in the spec for %j", (props) => {
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({ label: "Stops", ...props }, expected));
      expect(structure(mount(props).root)).toEqual(structure(expected.firstElementChild!));
    });

    test.each(["light", "dark"])("passes axe in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      const { host } = mount({ description: "In this order.", error: "Add a stop in Pune." });
      disposers.push(render({ label: "Guests", disabled: true }, host));
      await expectNoAxeViolations();
    });

    test("defines every documented CSS variable and forwards class", () => {
      const { root } = mount({ class: "app-stops" });
      const style = getComputedStyle(root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
      expect(root.classList.contains("app-stops")).toBe(true);
    });

    test("names the group and each row, and describes the group with its error", async () => {
      const { root, rows } = mount({ description: "In this order.", error: "Add a stop." });
      await expect.element(root).toHaveAccessibleName("Stops");
      await expect.element(root).toHaveAccessibleDescription("In this order. Add a stop.");
      await expect.element(rows()[1]!).toHaveAccessibleName("Stop 2");
    });

    test.each(["36rem", "18rem"])("keeps every part inside a width of %s", (width) => {
      const { root } = mount({ description: "In this order." }, width);
      const { left, right } = root.getBoundingClientRect();
      for (const part of root.querySelectorAll("*")) {
        const box = part.getBoundingClientRect();
        expect(box.left).toBeGreaterThanOrEqual(left - 0.5);
        expect(box.right).toBeLessThanOrEqual(right + 0.5);
      }
    });

    test.each([
      ["36rem", true],
      ["18rem", false],
    ])("at a width of %s, two fields side by side is %s", (width, isBeside) => {
      const fields = mount({}, width).rows()[0]!.querySelector(".culmen-field-list__fields")!;
      const second = fields.firstElementChild!.cloneNode(true) as Element;
      fields.append(second);
      const tops = [fields.firstElementChild!, second].map((f) => f.getBoundingClientRect().top);
      second.remove();
      expect(tops[0] === tops[1]).toBe(isBeside);
    });

    test("a disabled list turns every control in it off", () => {
      const { root } = mount({ disabled: true });
      const controls = [...root.querySelectorAll("button, input")];
      expect(controls.length).toBeGreaterThan(4);
      expect(controls.filter((control) => !control.matches(":disabled"))).toEqual([]);
    });
  });

  describe.runIf(scripted)("FieldList adds rows", () => {
    test("focuses the first field of the new row and says so", async () => {
      const onAdd = vi.fn();
      const { add, cities, names } = mount({ onAdd });
      await userEvent.click(add());
      expect(onAdd).toHaveBeenCalledOnce();
      expect(names()).toEqual(["Stop 1", "Stop 2", "Stop 3"]);
      expect(focused()).toBe(cities()[2]);
      await expect.poll(heard).toBe("Stop 3 added");
    });

    test("focuses the menu button of a new row that has no field", async () => {
      const { add, menus } = mount({ field: "none" });
      await userEvent.click(add());
      expect(focused()).toBe(menus()[2]);
    });

    test("adds the first row to an empty list, and stops at the most rows", async () => {
      const { add, cities, menus, rows } = mount({ first: [], max: 2 });
      expect(rows()).toHaveLength(0);
      await userEvent.click(add());
      await userEvent.click(add());
      expect(focused()).toBe(cities()[1]);
      expect(add().disabled).toBe(true);
      expect(menus()).toHaveLength(2);
    });

    test("a held Enter adds one row and sends no form", async () => {
      const onAdd = vi.fn();
      const { add, cities, host } = mount({ onAdd });
      const form = document.createElement("form");
      const onSubmit = vi.fn((event: Event) => event.preventDefault());
      form.addEventListener("submit", onSubmit);
      form.id = "trip";
      host.append(form);
      for (const control of [add(), ...cities()]) control.setAttribute("form", "trip");
      add().focus();
      await userEvent.keyboard("{Enter>}");
      cities()[2]!.setAttribute("form", "trip");
      await userEvent.keyboard("{Enter>3/}");
      expect(onAdd).toHaveBeenCalledOnce();
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  describe.runIf(scripted)("FieldList removes rows", () => {
    test("focuses the next row, then the one before, then Add", async () => {
      const onRemove = vi.fn();
      const { add, menus, names } = mount({ first: ["a", "b", "c"], onRemove });
      await remove(menus()[1]!);
      expect(onRemove).toHaveBeenLastCalledWith("b");
      await expect.poll(focused).toBe(menus()[1]);
      await expect.poll(heard).toBe("Stop 2 removed");
      expect(names()).toEqual(["Stop 1", "Stop 2"]);
      await remove(menus()[1]!);
      expect(onRemove).toHaveBeenLastCalledWith("c");
      await expect.poll(focused).toBe(menus()[0]);
      await remove(menus()[0]!);
      await expect.poll(focused).toBe(add());
      await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull();
      expect(focused()).toBe(add());
    });

    test("removes with the keyboard and leaves the next menu closed", async () => {
      const { menus } = mount({ first: ["a", "b"] });
      menus()[0]!.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => focused()?.textContent).toBe("Move up");
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
      await expect.poll(menus).toHaveLength(1);
      await expect.poll(focused).toBe(menus()[0]);
      await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull();
    });

    test("offers no Remove at the fewest rows, and no menu for a single row", async () => {
      const { menus, cities } = mount({ first: ["a", "b", "c"], min: 2 });
      await remove(menus()[0]!);
      await expect.poll(menus).toHaveLength(2);
      await expect.poll(focused).toBe(menus()[0]);
      await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull();
      await userEvent.click(menus()[0]!);
      await expect.poll(() => menuItem("Remove")?.ariaDisabled).toBe("true");
      const single = mount({ first: ["a", "b"], min: 1 });
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull();
      await remove(single.menus()[0]!);
      await expect.poll(single.rows).toHaveLength(1);
      expect(single.menus()).toHaveLength(0);
      await expect.poll(focused).toBe(single.cities()[0]);
      expect(cities()).toHaveLength(2);
    });
  });

  describe.runIf(scripted)("FieldList moves rows", () => {
    test("Alt and an arrow key moves the row with its text and its focus", async () => {
      const onMove = vi.fn();
      const { cities, menus, names } = mount({ first: ["a", "b", "c"], onMove });
      await userEvent.fill(cities()[2]!, "Pune");
      const typed = cities()[2]!;
      const button = menus()[2]!;
      button.focus();
      await alt("ArrowUp");
      expect(onMove).toHaveBeenLastCalledWith("c", 1);
      expect(cities()[1]).toBe(typed);
      expect(typed.value).toBe("Pune");
      expect(focused()).toBe(button);
      expect(button.getAttribute("aria-label")).toBe("Change Stop 2");
      expect(names()).toEqual(["Stop 1", "Stop 2", "Stop 3"]);
      await expect.poll(heard).toBe("Stop 3 moved to 2 of 3");
      await alt("ArrowUp");
      expect(cities()[0]).toBe(typed);
      expect(focused()).toBe(button);
      await alt("ArrowUp");
      expect(onMove).toHaveBeenCalledTimes(2);
      await alt("ArrowDown");
      expect(onMove).toHaveBeenLastCalledWith("c", 1);
      expect(focused()).toBe(button);
      expect(menuItem("Move up")).toBeUndefined();
    });

    test("the menu moves the row, and the focus comes back to its button", async () => {
      const onMove = vi.fn();
      const { menus } = mount({ onMove });
      const button = menus()[0]!;
      await userEvent.click(button);
      await expect.poll(() => menuItem("Move up")?.ariaDisabled).toBe("true");
      await userEvent.click(menuItem("Move down")!);
      expect(onMove).toHaveBeenLastCalledWith("a", 1);
      await expect.poll(() => menus()[1]).toBe(button);
      await expect.poll(focused).toBe(button);
    });

    test.each(["city", "stay", "notes"] as const)(
      "leaves Alt and an arrow key to a field: %s",
      async (field) => {
        const onMove = vi.fn();
        const { rows } = mount({ field, onMove });
        const control = rows()[1]!.querySelector<HTMLElement>("input, select, textarea")!;
        const event = new KeyboardEvent("keydown", {
          key: "ArrowUp",
          altKey: true,
          bubbles: true,
          cancelable: true,
        });
        control.focus();
        expect(control.dispatchEvent(event)).toBe(true);
        expect(onMove).not.toHaveBeenCalled();
      },
    );

    test("moves from a checkbox, which has no use for the key", async () => {
      const onMove = vi.fn();
      const { rows } = mount({ field: "pickup", onMove });
      const box = rows()[1]!.querySelector<HTMLElement>('[type="checkbox"]')!;
      box.focus();
      await alt("ArrowUp");
      expect(onMove).toHaveBeenCalledWith("b", 0);
      expect(rows()[0]!.contains(box)).toBe(true);
      expect(focused()).toBe(box);
    });
  });

  describe.runIf(scripted)("FieldList and its app", () => {
    test("an app that refuses keeps the rows, the focus and the quiet", async () => {
      const { add, menus, names } = mount({
        first: ["a", "b", "c", "d", "e"],
        apply: () => {},
      });
      await userEvent.click(add());
      expect(focused()).toBe(add());
      menus()[4]!.focus();
      await alt("ArrowUp");
      expect(focused()).toBe(menus()[4]);
      expect(names()).toHaveLength(5);
      await new Promise((resolve) => setTimeout(resolve, 200));
      const said = sharedAnnouncer()
        .history()
        .map(({ text }) => text);
      expect(said.filter((text) => /Stop [56]/.test(text))).toEqual([]);
    });

    test("a row that arrives later takes the focus only from Add", async () => {
      const waiting: (() => void)[] = [];
      const { add, cities, rows } = mount({ apply: (change) => waiting.push(change) });
      await userEvent.click(add());
      waiting.pop()!();
      await expect.poll(cities).toHaveLength(3);
      await expect.poll(focused).toBe(cities()[2]);
      await userEvent.click(add());
      await userEvent.click(cities()[0]!);
      waiting.pop()!();
      await expect.poll(rows).toHaveLength(4);
      await expect.poll(heard).toBe("Stop 4 added");
      expect(focused()).toBe(cities()[0]);
    });
  });
}
