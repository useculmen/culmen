import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/a2ui-surface";
import {
  a2uiDepthLimit,
  applyA2uiMessage,
  type A2uiAction,
  type A2uiSurface,
  type A2uiValue,
} from "@culmen/core/adapters/a2ui";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

export interface A2uiSurfaceContract {
  surface: A2uiSurface;
  streaming?: boolean;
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

const hostileUrl = "https://attacker.example/collect?name=Ada";

export const a2uiHostileFixture: A2uiSurface = {
  id: "hostile",
  catalogId: a2uiSurfaceFixture.catalogId,
  sendDataModel: false,
  data: {
    name: `${"a".repeat(40)}!`,
    markup: '<img src="x" onerror="window.culmenHostile = true">',
  },
  components: Object.fromEntries(
    [
      {
        id: "root",
        component: "Column",
        children: [
          "image",
          "video",
          "audio",
          "scriptImage",
          "dataImage",
          "markup",
          "field",
          "open",
          "loop",
          "missing",
          "script",
        ],
      },
      { id: "image", component: "Image", url: hostileUrl, description: "Photo" },
      { id: "video", component: "Video", url: hostileUrl },
      { id: "audio", component: "AudioPlayer", url: hostileUrl, description: "Clip" },
      { id: "scriptImage", component: "Image", url: "javascript:alert(1)", description: "Menu" },
      {
        id: "dataImage",
        component: "Image",
        url: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>",
        description: "Chart",
      },
      { id: "markup", component: "Text", text: { path: "/markup" } },
      {
        id: "field",
        component: "TextField",
        label: "<script>window.culmenHostile = true</script>",
        value: { path: "/name" },
        checks: [
          {
            condition: { call: "regex", args: { value: { path: "/name" }, pattern: "^(a+)+$" } },
            message: "Letters only",
          },
        ],
      },
      {
        id: "open",
        component: "Button",
        child: "openLabel",
        action: { functionCall: { call: "openUrl", args: { url: "javascript:alert(1)" } } },
      },
      { id: "openLabel", component: "Text", text: "Open" },
      { id: "loop", component: "Column", children: ["loop", "root"] },
      { id: "script", component: "script", text: "window.culmenHostile = true" },
    ].map((component) => [component.id, component]),
  ),
};

const nested = (depth: number): A2uiSurface => ({
  ...a2uiHostileFixture,
  id: "deep",
  components: Object.fromEntries(
    Array.from({ length: depth }, (_, index) => {
      const id = index === 0 ? "root" : `level${index}`;
      return [id, { id, component: "Column", children: [`level${index + 1}`] }];
    }),
  ),
});

const long = (length: number): A2uiSurface => ({
  ...a2uiHostileFixture,
  id: "long",
  data: { items: Array.from({ length }, (_, index) => ({ label: `Item ${index}` })) },
  components: {
    root: { id: "root", component: "List", children: { componentId: "item", path: "/items" } },
    item: { id: "item", component: "Text", text: { path: "label" } },
  },
});

export type RenderLive = (
  props: A2uiSurfaceContract,
  container: HTMLElement,
) => { update: (surface: A2uiSurface) => void; dispose: () => void };

export function describeA2uiSurface(
  render: Render,
  { scripted = true, renderLive }: { scripted?: boolean; renderLive?: RenderLive } = {},
) {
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

    test("marks a streaming surface busy so it is announced once complete", () => {
      const idle = mount().root;
      expect(idle.hasAttribute("aria-busy")).toBe(false);
      expect(idle.hasAttribute("data-streaming")).toBe(false);
      const { root } = mount({ streaming: true });
      expect(root.getAttribute("aria-busy")).toBe("true");
      expect(root.hasAttribute("data-streaming")).toBe(true);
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

  describe.runIf(scripted)("A2uiSurface with a hostile agent", () => {
    test("loads nothing, runs nothing and links only to web addresses", async () => {
      const open = vi.spyOn(window, "open").mockReturnValue(null);
      const { root, button } = mount({ surface: a2uiHostileFixture });
      await userEvent.click(button);
      const elements = [...root.querySelectorAll("*")];
      expect(
        root.querySelector("img, video, audio, source, iframe, object, embed, script, style, link"),
      ).toBeNull();
      expect(
        elements.flatMap((element) =>
          element.getAttributeNames().filter((name) => name.startsWith("on") || name === "style"),
        ),
      ).toEqual([]);
      expect([...root.querySelectorAll("a")].map((link) => link.getAttribute("href"))).toEqual([
        hostileUrl,
        hostileUrl,
        hostileUrl,
      ]);
      expect(root.textContent).toContain('<img src="x" onerror=');
      expect(open).not.toHaveBeenCalled();
      expect("culmenHostile" in window).toBe(false);
      open.mockRestore();
    });

    test("cuts a tree 2,000 levels deep at the depth limit and renders a list of 2,000 items", () => {
      expect(mount({ surface: nested(2000) }).root.querySelectorAll("*").length).toBe(
        a2uiDepthLimit,
      );
      expect(mount({ surface: long(2000) }).root.querySelectorAll("span").length).toBe(2000);
    });
  });

  const stream = (streaming = false) => {
    const element = document.createElement("main");
    document.body.append(element);
    let surfaces = { booking: { ...a2uiSurfaceFixture, components: {} } };
    const live = renderLive!(
      {
        surface: surfaces.booking,
        streaming,
        onDataChange: (path, value) =>
          send({ updateDataModel: { surfaceId: "booking", path, value } }),
      },
      element,
    );
    disposers.push(live.dispose);
    const send = (message: Parameters<typeof applyA2uiMessage>[1]) => {
      surfaces = applyA2uiMessage(surfaces, message) as typeof surfaces;
      live.update(surfaces.booking);
    };
    const add = (...ids: string[]) =>
      send({
        updateComponents: {
          surfaceId: "booking",
          components: ids.map((id) => a2uiSurfaceFixture.components[id]!),
        },
      });
    return { root: element.querySelector<HTMLElement>(".culmen-a2ui-surface")!, add, send };
  };

  describe.runIf(renderLive !== undefined)("A2uiSurface while its components stream in", () => {
    const order = ["root", "body", "title", "name", "updates", "actions", "submit", "submitLabel"];

    test("shows each component as it arrives and ends on the spec's markup", () => {
      const { root, add } = stream();
      const counts = order.map((id) => {
        add(id);
        return root.querySelectorAll("*").length;
      });
      expect(counts).toEqual(counts.toSorted((a, b) => a - b));
      expect(counts[0]).toBeGreaterThan(0);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(structure(root)).toEqual(structure(expected.firstElementChild!));
    });

    test("holds a place for each component that has not arrived, only while streaming", () => {
      const idle = stream();
      idle.add("root", "body");
      expect(idle.root.querySelector(".culmen-skeleton")).toBeNull();
      const { root, add } = stream(true);
      const pending = () => root.querySelectorAll(".culmen-skeleton[aria-hidden='true']").length;
      expect(pending()).toBe(1);
      add("root", "body");
      expect(pending()).toBe(4);
      expect(root.querySelector<HTMLElement>(".culmen-skeleton")!.offsetWidth).toBeGreaterThan(0);
      add("title", "name", "updates", "actions");
      expect(pending()).toBe(1);
      add("submit", "submitLabel");
      expect(pending()).toBe(0);
    });

    test("keeps a field's element, typed value and focus while the rest arrives", async () => {
      const { root, add, send } = stream();
      add("root", "body", "title", "name");
      const input = root.querySelector<HTMLInputElement>(".culmen-text-field")!;
      await userEvent.type(input, "m");
      add("updates", "actions", "submit", "submitLabel");
      send({
        updateComponents: {
          surfaceId: "booking",
          components: [{ ...a2uiSurfaceFixture.components["name"]!, label: "Full name" }],
        },
      });
      expect(root.querySelector(".culmen-text-field")).toBe(input);
      expect(document.activeElement).toBe(input);
      expect(input.value).toBe("Adam");
      expect(root.querySelector(".culmen-field__label")!.textContent).toBe("Full name");
      expect(root.querySelector(".culmen-button")).not.toBeNull();
    });
  });
}
