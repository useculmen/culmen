import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/tree";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const treeFixture = [
  {
    value: "src",
    label: "src",
    children: [
      { value: "index", label: "index.ts" },
      { value: "lib", label: "lib", children: [{ value: "format", label: "format.ts" }] },
    ],
  },
  { value: "readme", label: "README.md" },
  { value: "license", label: "LICENSE", disabled: true },
];

export interface TreeContract {
  class?: string;
  mode?: "single" | "none";
  checkable?: boolean;
  defaultChecked?: string[];
  onValueChange?: (value: string | null) => void;
  onExpandedChange?: (expanded: string[]) => void;
  onCheckedChange?: (checked: string[]) => void;
}

export type Render = (props: TreeContract, container: HTMLElement) => () => void;

const nestedItemsShareText = { rules: { "label-content-name-mismatch": { enabled: false } } };

const ignored = new Set(["data-slot", "style"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => !ignored.has(name)),
  ),
  children: node.children.map(contract),
});

export function describeTree(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: TreeContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 16rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    const root = host.querySelector<HTMLElement>(".culmen-tree")!;
    const item = (label: string) =>
      [...root.querySelectorAll<HTMLElement>(".culmen-tree__item")].find(
        (entry) => entry.querySelector(".culmen-tree__text")!.textContent === label,
      )!;
    const row = (label: string) => item(label).querySelector<HTMLElement>(".culmen-tree__label")!;
    return { root, item, row };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Tree in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      const { violations } = await axe.run(document.body, nestedItemsShareText);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });

    test.runIf(scripted)("passes axe with checkboxes", async () => {
      document.body.dataset.mode = mode;
      mount({ checkable: true, mode: "none", defaultChecked: ["index"] });
      const { violations } = await axe.run(document.body, nestedItemsShareText);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Tree spec conformance", () => {
    test("renders the markup in the spec", () => {
      const { root } = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(contract(structure(root))).toEqual(contract(structure(expected.firstElementChild!)));
    });

    test("is a tree whose items say their level, position and state", () => {
      const { root, item } = mount();
      expect(root.getAttribute("role")).toBe("tree");
      expect(item("src").getAttribute("aria-expanded")).toBe("true");
      expect(item("lib").getAttribute("aria-expanded")).toBe("false");
      expect(item("lib").getAttribute("aria-level")).toBe("2");
      expect(item("index.ts").getAttribute("aria-selected")).toBe("true");
      expect(item("LICENSE").getAttribute("aria-disabled")).toBe("true");
      expect(item("README.md").getAttribute("aria-posinset")).toBe("2");
      expect(item("README.md").getAttribute("aria-setsize")).toBe("3");
    });

    test("has one tab stop, on the selected item", () => {
      const { root, item } = mount();
      const stops = [...root.querySelectorAll('[tabindex="0"]')];
      expect(stops).toEqual([item("index.ts")]);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      const { root } = mount({ class: "app-files" });
      expect(root.classList.contains("culmen-tree")).toBe(true);
      expect(root.classList.contains("app-files")).toBe(true);
    });
  });

  describe("Tree layout", () => {
    test("indents each level and lines leaves up with branch labels", () => {
      const { row } = mount();
      const text = (label: string) =>
        row(label).querySelector(".culmen-tree__text")!.getBoundingClientRect().left;
      expect(text("index.ts") - text("src")).toBe(16);
      expect(text("lib")).toBe(text("index.ts"));
      expect(text("README.md")).toBe(text("src"));
    });

    test("fills the row so the whole width takes the pointer", () => {
      const { root, row } = mount();
      expect(row("index.ts").getBoundingClientRect().width).toBe(
        root.getBoundingClientRect().width,
      );
      expect(row("src").getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    });

    test("marks the selected row with more than color", () => {
      const { row } = mount();
      const selected = getComputedStyle(row("index.ts"));
      const plain = getComputedStyle(row("README.md"));
      expect(selected.backgroundColor).not.toBe(plain.backgroundColor);
      expect(selected.fontWeight).not.toBe(plain.fontWeight);
    });
  });

  describe.runIf(scripted)("Tree behavior", () => {
    test("arrow keys move focus, open a branch and close it", async () => {
      const { item } = mount();
      item("index.ts").focus();
      await userEvent.keyboard("{ArrowDown}");
      expect(document.activeElement).toBe(item("lib"));
      await userEvent.keyboard("{ArrowRight}");
      expect(item("lib").getAttribute("aria-expanded")).toBe("true");
      await userEvent.keyboard("{ArrowRight}");
      expect(document.activeElement).toBe(item("format.ts"));
      await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
      expect(document.activeElement).toBe(item("lib"));
      expect(item("lib").getAttribute("aria-expanded")).toBe("false");
      await userEvent.keyboard("{Home}");
      expect(document.activeElement).toBe(item("src"));
    });

    test("Enter selects the focused item and reports its value", async () => {
      const onValueChange = vi.fn();
      const { item } = mount({ onValueChange });
      item("README.md").focus();
      await userEvent.keyboard("{Enter}");
      expect(onValueChange.mock.calls[0]![0]).toBe("readme");
      expect(item("README.md").getAttribute("aria-selected")).toBe("true");
      expect(item("index.ts").getAttribute("aria-selected")).toBe("false");
    });

    test("pressing a branch row toggles it and reports the open branches", async () => {
      const onExpandedChange = vi.fn();
      const { row, item } = mount({ onExpandedChange });
      await userEvent.click(row("lib"));
      expect(item("lib").getAttribute("aria-expanded")).toBe("true");
      expect(onExpandedChange.mock.calls[0]![0]).toEqual(["src", "lib"]);
    });

    test("a disabled item cannot be selected", async () => {
      const onValueChange = vi.fn();
      const { row } = mount({ onValueChange });
      await userEvent.click(row("LICENSE"));
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test("Space checks an item, and its branch shows mixed until all are checked", async () => {
      const onCheckedChange = vi.fn();
      const { item } = mount({ checkable: true, mode: "none", onCheckedChange });
      item("src").focus();
      await userEvent.keyboard("{ArrowDown} ");
      expect(item("index.ts").getAttribute("aria-checked")).toBe("true");
      expect(item("src").getAttribute("aria-checked")).toBe("mixed");
      expect(onCheckedChange.mock.calls[0]![0]).toEqual(["index"]);
      await userEvent.keyboard("{ArrowUp} ");
      expect(item("src").getAttribute("aria-checked")).toBe("true");
      expect(item("lib").getAttribute("aria-checked")).toBe("true");
    });
  });

  describe("Tree in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps the selected row visible", async () => {
      await commands.emulateForcedColors(true);
      try {
        const { row } = mount();
        expect(getComputedStyle(row("index.ts")).backgroundColor).not.toBe(
          getComputedStyle(row("README.md")).backgroundColor,
        );
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
