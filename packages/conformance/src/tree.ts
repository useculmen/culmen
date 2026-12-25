import "@culmen/tokens/theme.css";
import { changedBy } from "@culmen/core";
import type { TreeChangeDetails } from "@culmen/core/engines/tree-move";
import spec from "@culmen/core/specs/tree";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { animationsDone } from "./overlay.ts";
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

export interface TreeNode {
  value: string;
  label: string;
  disabled?: boolean;
  children?: TreeNode[];
}

const movingFixture: TreeNode[] = [
  {
    value: "docs",
    label: "docs",
    children: [
      { value: "guide", label: "guide.md" },
      { value: "api", label: "api.md" },
      { value: "faq", label: "faq.md" },
    ],
  },
  { value: "src", label: "src", children: [{ value: "main", label: "main.ts" }] },
  { value: "notes", label: "notes.md" },
  { value: "locked", label: "locked", disabled: true, children: [] },
];

export interface TreeContract {
  class?: string;
  mode?: "single" | "none";
  checkable?: boolean;
  defaultChecked?: string[];
  onValueChange?: (value: string | null) => void;
  onExpandedChange?: (expanded: string[]) => void;
  onCheckedChange?: (checked: string[]) => void;
  defaultItems?: TreeNode[];
  defaultExpanded?: string[];
  onItemsChange?: (items: TreeNode[], details: TreeChangeDetails) => void;
  accepts?: (item: TreeNode, parent: TreeNode | null) => boolean;
  loadChildren?: (value: string) => void | Promise<void>;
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

const said = () =>
  [...document.querySelectorAll('[aria-live], [role="alert"]')]
    .map((region) => region.textContent)
    .join(" ");

const outlineOf = (items: readonly TreeNode[]): string =>
  items
    .map(({ value, children }) => (children ? `${value}(${outlineOf(children)})` : value))
    .join(" ");

const watchMoves = (change?: TreeContract["onItemsChange"]) =>
  vi.fn<NonNullable<TreeContract["onItemsChange"]>>(change);

const press = async (...keys: string[]) => {
  for (const key of keys) await userEvent.keyboard(`{Alt>}{Arrow${key}}{/Alt}`);
};

const menu = () => document.querySelector<HTMLElement>('[role="menu"]');

const offered = () =>
  [...document.querySelectorAll('[role="menuitem"]')].map(({ textContent }) => textContent);

const choose = async (label: string) => {
  await expect.poll(offered).toContain(label);
  await userEvent.click(
    [...document.querySelectorAll('[role="menuitem"]')].find(
      ({ textContent }) => textContent === label,
    )!,
  );
};

const pressMenuKey = () =>
  document.activeElement!.dispatchEvent(
    new MouseEvent("contextmenu", { bubbles: true, cancelable: true }),
  );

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

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const pointAt = (element: Element, share: number): readonly [number, number] => {
  const { x, y, height } = element.getBoundingClientRect();
  return [x + 60, y + height * share];
};

const marks = () =>
  [...document.querySelectorAll<HTMLElement>("[data-drop]")].map(
    ({ dataset }) => `${dataset["item"] ?? "end"} ${dataset["drop"]}`,
  );

const zones = { before: 0.1, inside: 0.5, after: 0.9, below: 1.5 };

const drag = (from: Element, type = "mouse") => {
  pointer(from, "pointerdown", pointAt(from, 0.5), type);
  let last = pointAt(from, 0.5);
  return {
    over: async (to: Element, zone: keyof typeof zones) => {
      last = pointAt(to, zones[zone]);
      pointer(from, "pointermove", last, type);
      await frame();
      await frame();
    },
    drop: () => pointer(from, "pointerup", last, type),
  };
};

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

  const mountMoving = (props: TreeContract = {}) => {
    const onItemsChange = watchMoves(props.onItemsChange);
    const tree = mount({
      defaultItems: movingFixture,
      defaultExpanded: ["docs"],
      mode: "none",
      ...props,
      onItemsChange,
    });
    const outline = () => {
      const read = (element: Element): string =>
        [...element.querySelectorAll(":scope > .culmen-tree__item")]
          .map((item) => {
            const group = item.querySelector(":scope > .culmen-tree__group");
            const { item: value } = (item as HTMLElement).dataset;
            return group ? `${value}(${read(group)})` : value;
          })
          .join(" ");
      return read(tree.root);
    };
    return { ...tree, onItemsChange, outline };
  };

  const mountDragging = async (props: TreeContract = {}) => {
    const tree = mountMoving(props);
    await expect.poll(() => tree.root.style.getPropertyValue("--hold-delay")).not.toBe("");
    const dropped = async (from: string, to: string, zone: keyof typeof zones) => {
      const held = drag(tree.row(from));
      await held.over(tree.row(to), zone);
      held.drop();
      await frame();
      return tree.outline();
    };
    return { ...tree, dropped };
  };

  describe.runIf(scripted)("Tree with items that move by key", () => {
    test("Alt and an arrow key moves an item among its siblings and keeps the focus", async () => {
      const { item, outline, onItemsChange } = mountMoving();
      item("guide.md").focus();
      await press("Down");
      await expect.poll(outline).toBe("docs(api guide faq) src notes locked");
      await expect.poll(said).toContain("guide.md is now 2 of 3 in docs.");
      expect(document.activeElement).toBe(item("guide.md"));
      const [items, details] = onItemsChange.mock.calls[0]!;
      expect(outlineOf(items)).toBe("docs(api guide faq) src(main) notes locked()");
      expect(details.move).toEqual({
        item: "guide",
        from: { parent: "docs", index: 0 },
        to: { parent: "docs", index: 1 },
        before: "faq",
        after: "api",
      });
      expect([details.reason, details.source, changedBy(details)]).toEqual([
        "move-key",
        "keyboard",
        "person",
      ]);
      await press("Up", "Up");
      await expect.poll(said).toContain("guide.md can't go further that way.");
      expect(outline()).toBe("docs(guide api faq) src notes locked");
      expect(onItemsChange).toHaveBeenCalledTimes(2);
      expect(document.activeElement).toBe(item("guide.md"));
    });

    test("Alt with the right arrow moves an item into the branch above, and the left arrow out", async () => {
      const { item, outline } = mountMoving();
      item("notes.md").focus();
      await press("Right");
      await expect.poll(outline).toBe("docs(guide api faq) src(main notes) locked");
      await expect.poll(() => document.activeElement).toBe(item("notes.md"));
      expect(item("src").getAttribute("aria-expanded")).toBe("true");
      await expect.poll(said).toContain("notes.md is now 2 of 2 in src.");
      await press("Left");
      await expect.poll(outline).toBe("docs(guide api faq) src(main) notes locked");
      await expect.poll(() => document.activeElement).toBe(item("notes.md"));
      expect(item("notes.md").tabIndex).toBe(0);
      await expect.poll(said).toContain("notes.md is now 3 of 4.");
      item("src").focus();
      await press("Right");
      await expect.poll(outline).toBe("docs(guide api faq src(main)) notes locked");
      await expect.poll(() => document.activeElement).toBe(item("src"));
    });

    test("the left and right arrows swap in a tree that reads from right to left", async () => {
      const { root, item, outline } = mountMoving();
      root.dir = "rtl";
      item("notes.md").focus();
      await press("Left");
      await expect.poll(outline).toBe("docs(guide api faq) src(main notes) locked");
      await expect.poll(() => document.activeElement).toBe(item("notes.md"));
      await press("Right");
      await expect.poll(outline).toBe("docs(guide api faq) src(main) notes locked");
    });

    test("an item does not go into a leaf or a disabled branch, and a disabled item stays", async () => {
      const { item, outline, onItemsChange } = mountMoving();
      item("api.md").focus();
      await press("Right");
      await expect.poll(said).toContain("api.md can't go further that way.");
      item("locked").focus();
      await press("Up");
      await expect.poll(said).toContain("locked stays where it was.");
      expect(outline()).toBe("docs(guide api faq) src notes locked");
      expect(onItemsChange).not.toHaveBeenCalled();
    });

    test("the app says where an item may go, and can refuse a move", async () => {
      let refuses = true;
      const { item, outline, onItemsChange } = mountMoving({
        accepts: (_, parent) => parent !== null,
        onItemsChange: (_, details) => {
          if (refuses) details.cancel();
        },
      });
      item("guide.md").focus();
      await press("Left");
      await expect.poll(said).toContain("guide.md can't go further that way.");
      expect(onItemsChange).not.toHaveBeenCalled();
      await press("Down");
      await expect.poll(said).toContain("guide.md stays where it was.");
      await press("Down");
      expect(onItemsChange).toHaveBeenCalledTimes(2);
      expect(outline()).toBe("docs(guide api faq) src notes locked");
      refuses = false;
      await press("Down");
      await expect.poll(outline).toBe("docs(api guide faq) src notes locked");
      expect(document.activeElement).toBe(item("guide.md"));
    });

    test("a branch whose children are not loaded opens first and takes the item after that", async () => {
      const loadChildren = vi.fn<(value: string) => void>();
      const { item, outline, onItemsChange } = mountMoving({
        loadChildren,
        defaultItems: [
          { value: "later", label: "later", children: [] },
          { value: "notes", label: "notes.md" },
        ],
      });
      item("notes.md").focus();
      await press("Right");
      await expect.poll(() => item("later").getAttribute("aria-expanded")).toBe("true");
      expect(loadChildren.mock.calls[0]![0]).toBe("later");
      expect(onItemsChange).not.toHaveBeenCalled();
      await press("Right");
      await expect.poll(outline).toBe("later(notes)");
      await expect.poll(() => document.activeElement).toBe(item("notes.md"));
    });

    test("a second press leaves a branch loading, and it opens when its children are there", async () => {
      const loading = Promise.withResolvers<void>();
      const loadChildren = vi.fn(() => loading.promise);
      const { item, outline } = mountMoving({
        loadChildren,
        defaultItems: [
          { value: "later", label: "later", children: [] },
          { value: "notes", label: "notes.md" },
        ],
      });
      item("notes.md").focus();
      await press("Right");
      await expect.poll(() => item("later").getAttribute("aria-busy")).toBe("true");
      await press("Right");
      loading.resolve();
      await expect.poll(() => item("later").getAttribute("aria-expanded")).toBe("true");
      expect(loadChildren).toHaveBeenCalledOnce();
      await press("Right");
      await expect.poll(outline).toBe("later(notes)");
    });

    test("without onItemsChange, Alt with the right arrow opens a whole branch", async () => {
      const { root, item } = mount({ defaultItems: movingFixture, defaultExpanded: [] });
      expect(root.querySelector("[data-item]")).toBeNull();
      item("docs").focus();
      await press("Right");
      expect(item("docs").getAttribute("aria-expanded")).toBe("true");
      await press("Left");
      expect(item("docs").getAttribute("aria-expanded")).toBe("false");
    });

    test("rows outside the two branches of a move keep their elements", async () => {
      const { item, outline } = mountMoving({ defaultExpanded: ["docs", "src"] });
      const kept = ["docs", "guide.md", "api.md", "src", "main.ts", "locked"].map(item);
      item("notes.md").focus();
      await press("Right");
      await expect.poll(outline).toBe("docs(guide api faq) src(main notes) locked");
      expect(["docs", "guide.md", "api.md", "src", "main.ts", "locked"].map(item)).toEqual(kept);
    });
  });

  describe.runIf(scripted)("Tree with items that move from a menu", () => {
    test("the menu key offers the moves that are possible, and gives the focus back", async () => {
      const { item, outline, onItemsChange } = mountMoving();
      await expect.poll(() => item("api.md").closest("[style*='--hold-delay']")).not.toBeNull();
      item("guide.md").focus();
      pressMenuKey();
      await expect.poll(offered).toEqual(["Move down", "Move out of docs"]);
      expect(menu()!.getAttribute("aria-label")).toBe("Move guide.md");
      await expect.poll(() => document.activeElement?.textContent).toBe("Move down");
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => document.activeElement).toBe(item("guide.md"));
      pressMenuKey();
      await expect.poll(() => document.activeElement?.textContent).toBe("Move down");
      await userEvent.keyboard("{ArrowDown}{Enter}");
      await expect.poll(outline).toBe("docs(api faq) guide src notes locked");
      await expect.poll(menu).toBeNull();
      expect(document.activeElement).toBe(item("guide.md"));
      expect(onItemsChange.mock.calls[0]![1].reason).toBe("item-press");
    });

    test("a right click opens the menu of that row", async () => {
      const { item, row, outline } = mountMoving();
      await userEvent.click(row("notes.md"), { button: "right" });
      await expect.poll(offered).toEqual(["Move up", "Move down", "Move into src"]);
      await animationsDone();
      const { violations } = await axe.run(document.body, nestedItemsShareText);
      expect(violations.map((violation) => violation.id)).toEqual([]);
      await choose("Move into src");
      await expect.poll(outline).toBe("docs(guide api faq) src(main notes) locked");
      await expect.poll(menu).toBeNull();
      expect(document.activeElement).toBe(item("notes.md"));
    });

    test("a right click before the code for moving loads opens the menu once it does", async () => {
      const { row } = mountMoving();
      const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
      row("notes.md").dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      await expect.poll(offered).toEqual(["Move up", "Move down", "Move into src"]);
    });

    test("offers only what the app accepts, and nothing for an item that cannot move", async () => {
      const { row } = mountMoving({ accepts: (_, parent) => parent?.value === "docs" });
      await userEvent.click(row("guide.md"), { button: "right" });
      await expect.poll(offered).toEqual(["Move down"]);
      await userEvent.keyboard("{Escape}");
      await expect.poll(menu).toBeNull();
      const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
      row("notes.md").dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    test("a finger that holds a row opens its menu", async () => {
      const { root, row, item, outline } = mountMoving();
      await expect.poll(() => root.style.getPropertyValue("--hold-delay")).not.toBe("");
      const { x, y } = row("notes.md").getBoundingClientRect();
      const finger = (type: string) =>
        row("notes.md").dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId: 5,
            isPrimary: true,
            pointerType: "touch",
            clientX: x + 20,
            clientY: y + 10,
          }),
        );
      finger("pointerdown");
      await expect.poll(offered).toEqual(["Move up", "Move down", "Move into src"]);
      finger("pointerup");
      await choose("Move up");
      await expect.poll(outline).toBe("docs(guide api faq) notes src locked");
      await expect.poll(() => document.activeElement).toBe(item("notes.md"));
    });
  });

  describe.runIf(scripted)("Tree with items that move by dragging", () => {
    test("a mouse drags a row, and the click after it selects nothing", async () => {
      const onValueChange = vi.fn();
      const { row, item, outline, onItemsChange } = await mountDragging({
        mode: "single",
        onValueChange,
      });
      await userEvent.dragAndDrop(row("notes.md"), row("api.md"), {
        steps: 6,
        targetPosition: { x: 60, y: 2 },
      });
      await expect.poll(outline).toBe("docs(guide notes api faq) src locked");
      await expect.poll(() => document.activeElement).toBe(item("notes.md"));
      await expect.poll(said).toContain("notes.md is now 2 of 4 in docs.");
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onItemsChange).toHaveBeenCalledOnce();
      const [, details] = onItemsChange.mock.calls[0]!;
      expect([details.reason, details.source]).toEqual(["drag", "mouse"]);
      expect(
        document.querySelector("[data-dragging], [data-drop], [data-drag-preview]"),
      ).toBeNull();
    });

    test("drops before, after and inside a row, and at the end below the last one", async () => {
      const { dropped, item, outline } = await mountDragging();
      expect(await dropped("faq.md", "guide.md", "before")).toBe(
        "docs(faq guide api) src notes locked",
      );
      expect(await dropped("faq.md", "api.md", "after")).toBe(
        "docs(guide api faq) src notes locked",
      );
      expect(await dropped("notes.md", "docs", "after")).toBe(
        "docs(notes guide api faq) src locked",
      );
      await dropped("notes.md", "src", "inside");
      await expect.poll(outline).toBe("docs(guide api faq) src(main notes) locked");
      await expect.poll(() => document.activeElement).toBe(item("notes.md"));
      expect(await dropped("main.ts", "locked", "below")).toBe(
        "docs(guide api faq) src(notes) locked main",
      );
    });

    test("shows where the item goes, and never takes it into itself", async () => {
      const { row, item, outline, onItemsChange } = await mountDragging();
      const held = drag(row("docs"));
      await held.over(row("src"), "inside");
      expect(marks()).toEqual(["src inside"]);
      expect(item("docs").hasAttribute("data-dragging")).toBe(true);
      expect(document.querySelector("[data-drag-preview]")!.textContent).toBe("docs");
      await held.over(row("locked"), "inside");
      expect(marks()).toEqual(["locked after"]);
      await held.over(row("locked"), "below");
      expect(marks()).toEqual(["end after"]);
      await held.over(row("api.md"), "after");
      expect(marks()).toEqual([]);
      held.drop();
      expect(outline()).toBe("docs(guide api faq) src notes locked");
      expect(onItemsChange).not.toHaveBeenCalled();
    });

    test("Escape puts the item back, and the app can refuse where it goes and the drop", async () => {
      const { row, outline, dropped, onItemsChange } = await mountDragging({
        accepts: (_, parent) => parent?.value === "docs",
        onItemsChange: (_, details) => details.cancel(),
      });
      const held = drag(row("notes.md"));
      await held.over(row("api.md"), "before");
      expect(marks()).toEqual(["api before"]);
      await userEvent.keyboard("{Escape}");
      expect(marks()).toEqual([]);
      held.drop();
      expect(await dropped("guide.md", "src", "before")).toBe(outline());
      expect(onItemsChange).not.toHaveBeenCalled();
      await dropped("notes.md", "api.md", "before");
      await dropped("notes.md", "api.md", "before");
      await expect.poll(said).toContain("notes.md stays where it was.");
      expect(onItemsChange).toHaveBeenCalledTimes(2);
      expect(outline()).toBe("docs(guide api faq) src notes locked");
    });

    test("a closed branch opens when the pointer rests on it, and loads before it takes", async () => {
      const loadChildren = vi.fn<(value: string) => void>();
      const { row, item, outline } = await mountDragging({
        loadChildren,
        defaultItems: [
          { value: "later", label: "later", children: [] },
          { value: "src", label: "src", children: [{ value: "main", label: "main.ts" }] },
          { value: "notes", label: "notes.md" },
        ],
      });
      const held = drag(row("notes.md"));
      await held.over(row("later"), "inside");
      expect(marks()).toEqual([]);
      expect(loadChildren).not.toHaveBeenCalled();
      await expect.poll(() => item("later").getAttribute("aria-expanded")).toBe("true");
      expect(loadChildren).toHaveBeenCalledOnce();
      await expect.poll(marks).toEqual(["later inside"]);
      await held.over(row("src"), "inside");
      await expect.poll(() => item("src").getAttribute("aria-expanded")).toBe("true");
      await held.over(row("main.ts"), "before");
      held.drop();
      await expect.poll(outline).toBe("later() src(notes main)");
    });

    test("a second rest leaves a branch loading, and the mark shows when it has loaded", async () => {
      const loading = Promise.withResolvers<void>();
      const loadChildren = vi.fn(() => loading.promise);
      const { row, item } = await mountDragging({
        loadChildren,
        defaultItems: [
          { value: "later", label: "later", children: [] },
          { value: "notes", label: "notes.md" },
        ],
      });
      const held = drag(row("notes.md"));
      await held.over(row("later"), "inside");
      await expect.poll(() => item("later").getAttribute("aria-busy")).toBe("true");
      await held.over(row("later"), "before");
      await held.over(row("later"), "inside");
      await new Promise((resolve) => setTimeout(resolve, 1000));
      loading.resolve();
      await expect.poll(() => item("later").getAttribute("aria-expanded")).toBe("true");
      expect(loadChildren).toHaveBeenCalledOnce();
      await expect.poll(marks).toEqual(["later inside"]);
      held.drop();
    });

    test("a finger does not drag, and a press that barely moves is a click", async () => {
      const onExpandedChange = vi.fn();
      const { row, outline } = await mountDragging({ onExpandedChange });
      const held = drag(row("notes.md"), "touch");
      await held.over(row("guide.md"), "before");
      expect(marks()).toEqual([]);
      held.drop();
      expect(outline()).toBe("docs(guide api faq) src notes locked");
      await userEvent.click(row("src"));
      expect(onExpandedChange).toHaveBeenCalledOnce();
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
