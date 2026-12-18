import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/a2ui-surface";
import type { A2uiAction, A2uiSurface, A2uiValue } from "@culmen/core/adapters/a2ui";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

export interface A2uiSurfaceContract {
  surface: A2uiSurface;
  class?: string;
  onDataChange?: (path: string, value: A2uiValue) => void;
  onAction?: (action: A2uiAction) => void;
}

export type Render = (props: A2uiSurfaceContract, container: HTMLElement) => () => void;

export const a2uiSurfaceFixture: A2uiSurface = {
  id: "booking",
  catalogId: "https://a2ui.org/specification/v0_9/basic_catalog.json",
  sendDataModel: false,
  data: { name: "Ada", updates: true },
  components: Object.fromEntries(
    [
      { id: "root", component: "Card", child: "body" },
      { id: "body", component: "Column", children: ["title", "name", "updates", "actions"] },
      { id: "title", component: "Text", text: "Book a table", variant: "h3" },
      { id: "name", component: "TextField", label: "Name", value: { path: "/name" } },
      {
        id: "updates",
        component: "CheckBox",
        label: "Send me updates",
        value: { path: "/updates" },
      },
      { id: "actions", component: "Row", justify: "end", children: ["submit"] },
      {
        id: "submit",
        component: "Button",
        variant: "primary",
        child: "submitLabel",
        action: { event: { name: "book", context: { name: { path: "/name" } } } },
      },
      { id: "submitLabel", component: "Text", text: "Book" },
    ].map((component) => [component.id, component]),
  ),
};

export const a2uiControlsFixture: A2uiSurface = {
  id: "preferences",
  catalogId: a2uiSurfaceFixture.catalogId,
  sendDataModel: false,
  data: { seating: ["window"], party: 4, extras: ["wine"], date: "2026-12-24" },
  components: Object.fromEntries(
    [
      {
        id: "root",
        component: "Tabs",
        accessibility: { label: "Preferences" },
        tabs: [
          { title: "Table", child: "table" },
          { title: "Extras", child: "extras" },
        ],
      },
      { id: "table", component: "Column", children: ["seating", "party", "date"] },
      {
        id: "seating",
        component: "ChoicePicker",
        label: "Seating",
        value: { path: "/seating" },
        options: [
          { label: "Window", value: "window" },
          { label: "Bar", value: "bar" },
        ],
      },
      {
        id: "party",
        component: "Slider",
        label: "Guests",
        min: 1,
        max: 8,
        value: { path: "/party" },
      },
      {
        id: "date",
        component: "DateTimeInput",
        label: "Date",
        enableDate: true,
        value: { path: "/date" },
      },
      {
        id: "extras",
        component: "ChoicePicker",
        label: "Extras",
        variant: "multipleSelection",
        value: { path: "/extras" },
        options: [
          { label: "Wine pairing", value: "wine" },
          { label: "Dessert", value: "dessert" },
        ],
      },
    ].map((component) => [component.id, component]),
  ),
};

export function describeA2uiSurface(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<A2uiSurfaceContract> = {}) => {
    const element = document.createElement("main");
    element.style.cssText =
      "inline-size: 20rem; padding: 1rem; background: var(--culmen-color-bg-canvas); color: var(--culmen-color-fg-default)";
    document.body.append(element);
    disposers.push(render({ surface: a2uiSurfaceFixture, ...overrides }, element));
    const root = element.querySelector<HTMLElement>(".culmen-a2ui-surface")!;
    return {
      root,
      input: root.querySelector<HTMLInputElement>(".culmen-text-field")!,
      checkbox: root.querySelector<HTMLInputElement>(".culmen-checkbox__input")!,
      button: root.querySelector<HTMLButtonElement>(".culmen-button")!,
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("A2uiSurface in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe.runIf(scripted).each(["light", "dark"])("A2uiSurface controls in %s mode", (mode) => {
    test("pass axe", async () => {
      document.body.dataset.mode = mode;
      mount({ surface: a2uiControlsFixture });
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("A2uiSurface spec conformance", () => {
    test("renders the markup in the spec for the fixture surface", () => {
      const { root } = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(structure(root)).toEqual(structure(expected.firstElementChild!));
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      const { root } = mount({ class: "app-surface" });
      expect(root.classList.contains("culmen-a2ui-surface")).toBe(true);
      expect(root.classList.contains("app-surface")).toBe(true);
    });

    test("stacks a column and aligns a row's children to its justify value", () => {
      const { root, input, checkbox, button } = mount();
      const column = root.querySelector(".culmen-a2ui-surface__column")!;
      const row = root.querySelector(".culmen-a2ui-surface__row")!;
      expect(getComputedStyle(column).flexDirection).toBe("column");
      expect(checkbox.getBoundingClientRect().top).toBeGreaterThan(
        input.getBoundingClientRect().bottom,
      );
      expect(button.getBoundingClientRect().right).toBeCloseTo(
        row.getBoundingClientRect().right,
        0,
      );
    });
  });

  describe.runIf(scripted)("A2uiSurface behavior", () => {
    test("shows bound values and reports edits by their data path", async () => {
      const onDataChange = vi.fn();
      const { input, checkbox } = mount({ onDataChange });
      expect(input.value).toBe("Ada");
      expect(checkbox.checked).toBe(true);
      await userEvent.type(input, "m");
      await userEvent.click(checkbox);
      expect(onDataChange.mock.calls).toEqual([
        ["/name", "Adam"],
        ["/updates", false],
      ]);
    });

    test("sends the button's action with its resolved context", async () => {
      const onAction = vi.fn();
      const { button } = mount({ onAction });
      await userEvent.click(button);
      expect(onAction).toHaveBeenCalledWith({
        version: "v0.9",
        action: {
          name: "book",
          surfaceId: "booking",
          sourceComponentId: "submit",
          timestamp: expect.any(String),
          context: { name: "Ada" },
        },
      });
    });
  });
}
