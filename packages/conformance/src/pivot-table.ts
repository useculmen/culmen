import "@culmen/tokens/theme.css";
import type { ChangeDetails, SpecProps } from "@culmen/core";
import type { DataTableSort } from "@culmen/core/data-table";
import {
  createMemoryPivot,
  type PivotField,
  type PivotLayout,
  type PivotSource,
} from "@culmen/core/engines/pivot";
import type { GridFilter } from "@culmen/core/filter";
import spec from "@culmen/core/specs/pivot-table";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { clipboardEvent } from "./clipboard.ts";
import { renderMarkup, structure } from "./markup.ts";
import { expectNoAxeViolations } from "./overlay.ts";

const sales = [
  { region: "North", product: "Desk", year: 2025, revenue: 10 },
  { region: "North", product: "Desk", year: 2026, revenue: 20 },
  { region: "North", product: "Lamp", year: 2026, revenue: 5 },
  { region: "South", product: "Desk", year: 2025, revenue: 40 },
  { region: "South", product: "Lamp", year: 2025, revenue: 1 },
];

export const pivotFields: readonly PivotField[] = [
  { key: "region", label: "Region" },
  { key: "product", label: "Product" },
  { key: "year", label: "Year", type: "number", format: String },
  { key: "revenue", label: "Revenue", type: "number" },
];

const revenue = { key: "revenue", summary: "sum" } as const;

const layout: PivotLayout = {
  rows: ["region", "product"],
  columns: ["year"],
  measures: [revenue],
};

export interface PivotTableContract extends SpecProps<typeof spec> {
  class?: string;
  id?: string;
  "data-testid"?: string;
  source: PivotSource;
  layout?: PivotLayout;
  defaultLayout?: PivotLayout;
  filters?: readonly GridFilter[];
  onLayoutChange?: (layout: PivotLayout, details: ChangeDetails) => void;
  onSortChange?: (sort: DataTableSort | null, details: ChangeDetails) => void;
  onCollapsedGroupsChange?: (keys: readonly string[], details: ChangeDetails) => void;
}

export type Render = (
  props: PivotTableContract,
  container: HTMLElement,
) => { setProps: (props: Partial<PivotTableContract>) => void; dispose: () => void };

export const renderPivotTableMarkup: Render = ({ density, class: className }, container) => ({
  dispose: renderMarkup(spec)(
    { ...(density && { density }), ...(className && { class: className }) },
    container,
  ),
  setProps: () => {},
});

const frame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
const settle = async () => {
  for (let index = 0; index < 3; index += 1) await frame();
};

const openMenu = () => document.querySelector<HTMLElement>('[role="menu"][data-open]');

const choice = (label: string) =>
  [
    ...document.querySelectorAll<HTMLElement>(
      '[data-open] [role="menuitem"], [data-open] [role="menuitemradio"]',
    ),
  ].find((item) => item.textContent!.trim() === label)!;

export function describePivotTable(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (overrides: Partial<PivotTableContract> = {}, style = "") => {
    const host = document.createElement("main");
    host.style.cssText = `block-size: 26rem; inline-size: 44rem; background: var(--culmen-color-bg-canvas); ${style}`;
    document.body.append(host);
    const { dispose, setProps } = render(
      { source: createMemoryPivot({ rows: sales }), defaultLayout: layout, ...overrides },
      host,
    );
    disposers.push(dispose);
    await settle();
    const root = host.querySelector<HTMLElement>(".culmen-pivot-table")!;
    const zone = (name: string) => root.querySelector<HTMLElement>(`[data-zone="${name}"]`)!;
    const field = (name: string, at: number) =>
      zone(name).querySelectorAll<HTMLElement>(".culmen-pivot-table__field")[at]!;
    return {
      root,
      setProps,
      field,
      add: (name: string) => zone(name).querySelector<HTMLElement>(".culmen-pivot-table__add")!,
      fields: (name: string) =>
        [...zone(name).querySelectorAll(".culmen-pivot-table__field")].map(
          ({ textContent }) => textContent,
        ),
      lines: () =>
        [...root.querySelectorAll(".culmen-data-grid__rows > *")].map((line) =>
          [...line.children].map(({ textContent }) => textContent).join(" "),
        ),
      headers: () =>
        [...root.querySelectorAll(".culmen-data-grid__header")].map(
          ({ textContent }) => textContent,
        ),
      said: () => root.querySelector(".culmen-pivot-table__status")!.textContent,
      press: async (keys: string) => {
        await userEvent.keyboard(keys);
        await settle();
      },
      pick: async (button: HTMLElement, label: string) => {
        await userEvent.click(button);
        await vi.waitFor(() => expect(openMenu()).not.toBe(null));
        await settle();
        await userEvent.click(choice(label));
        await vi.waitFor(() => expect(openMenu()).toBe(null));
        await settle();
      },
    };
  };

  const everyLine = [
    "North 10 25 35",
    "Desk 10 20 30",
    "Lamp  5 5",
    "South 41  41",
    "Desk 40  40",
    "Lamp 1  1",
    "Total 51 25 76",
  ];

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("PivotTable in %s mode", (mode) => {
    test.each(spec.props.density.type)("passes axe at %s density", async (density) => {
      document.body.dataset.mode = mode;
      await mount({ density });
      await expectNoAxeViolations();
    });

    test.runIf(scripted)("passes axe with several levels of headers", async () => {
      document.body.dataset.mode = mode;
      await mount({
        defaultLayout: {
          rows: ["region"],
          columns: ["year", "product"],
          measures: [revenue, { key: "revenue", summary: "count" }],
        },
      });
      await expectNoAxeViolations();
    });
  });

  describe("PivotTable spec conformance", () => {
    test("renders the markup in the spec", async () => {
      const { root } = await mount({
        source: createMemoryPivot({ rows: [sales[0]!, { ...sales[3]!, year: 2026, revenue: 20 }] }),
        defaultLayout: { ...layout, rows: ["region"] },
      });
      const rendered = root.cloneNode(true) as Element;
      for (const element of rendered.querySelectorAll("[style]")) element.removeAttribute("style");
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });

    test("defines every documented CSS variable", async () => {
      const style = getComputedStyle((await mount()).root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test.runIf(scripted)("forwards an id and data attributes to the root", async () => {
      const { root } = await mount({ id: "app-part", "data-testid": "part" });
      expect([root.id, root.dataset["testid"]]).toEqual(["app-part", "part"]);
    });

    test("forwards class to the root", async () => {
      expect((await mount({ class: "app-sales" })).root.classList).toContain("app-sales");
    });

    test("fits a phone without scrolling the page", async () => {
      const { root } = await mount({}, "inline-size: 20rem");
      expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
      expect(root.getBoundingClientRect().width).toBeLessThanOrEqual(320);
    });
  });

  describe.runIf(scripted)("PivotTable groups", () => {
    test("shows each group with its subtotals, and the totals", async () => {
      const { root, lines, headers } = await mount();
      expect(headers()).toEqual(["Region / Product", "2025", "2026", "Total"]);
      expect(lines()).toEqual(everyLine);
      const rows = [...root.querySelectorAll('.culmen-data-grid__rows > [role="row"]')];
      expect(rows.map(({ ariaLevel }) => ariaLevel)).toEqual(["1", "2", "2", "1", "2", "2", "1"]);
      expect(rows.map(({ ariaExpanded }) => ariaExpanded)).toEqual([
        "true",
        null,
        null,
        "true",
        null,
        null,
        null,
      ]);
    });

    test("opens, closes and sorts groups from the keyboard", async () => {
      const onSortChange = vi.fn();
      const { lines, press, root } = await mount({ onSortChange });
      const grid = root.querySelector<HTMLElement>('[role="treegrid"]')!;
      grid.querySelector<HTMLElement>('[tabindex="0"]')!.focus();
      await press("{ArrowLeft}");
      expect(lines()).toEqual([everyLine[0], ...everyLine.slice(3)]);
      expect(document.activeElement!.textContent).toBe("North");
      await press("{ArrowRight}");
      expect(lines()).toEqual(everyLine);
      await press("{Enter}{ArrowDown} ");
      expect(lines()).toEqual([everyLine[0], everyLine[3], everyLine[6]]);
      await press("{Control>}{Home}{/Control}{ArrowUp}{End}{Enter}{Enter}");
      expect(onSortChange.mock.lastCall![0]).toMatchObject({ direction: "descending" });
      expect(lines()).toEqual([everyLine[3], everyLine[0], everyLine[6]]);
      expect(root.querySelector(".culmen-data-grid__status")!.textContent).toBe(
        "Sorted by Total, descending",
      );
    });

    test("keeps the active cell in view under several levels of headers", async () => {
      const { root, press } = await mount(
        {
          defaultLayout: { rows: ["region"], columns: ["year", "product"], measures: [revenue] },
        },
        "inline-size: 22rem",
      );
      const grid = root.querySelector<HTMLElement>('[role="treegrid"]')!;
      grid.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')!.focus();
      for (let step = 0; step < 7; step += 1) {
        await press("{ArrowRight}");
        const cell = document.activeElement!.getBoundingClientRect();
        const edge = grid.getBoundingClientRect().left + grid.clientLeft + grid.clientWidth;
        const pinned = grid.querySelector('[role="gridcell"][data-pin]')!.getBoundingClientRect();
        expect(cell.right).toBeLessThanOrEqual(edge + 1);
        expect(cell.left).toBeGreaterThanOrEqual(pinned.right - 1);
      }
    });

    test("copies the labels it shows", async () => {
      const { root, press } = await mount({
        defaultLayout: { rows: ["region"], columns: [], measures: [revenue] },
      });
      root.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')!.focus();
      await press("{Control>}a{/Control}");
      const copied = new DataTransfer();
      document.activeElement!.dispatchEvent(clipboardEvent("copy", copied));
      expect(copied.getData("text/plain")).toBe("North\t35\nSouth\t41\nTotal\t76");
    });

    test("asks again after a failure when the fields change", async () => {
      const memory = createMemoryPivot({ rows: sales });
      const { root, lines, setProps } = await mount({
        layout,
        source: {
          query: async (query, signal) => {
            if (query.rows.includes("product")) throw new Error("Down");
            return memory.query(query, signal);
          },
        },
      });
      expect(root.querySelector(".culmen-data-grid__failure")).not.toBe(null);
      setProps({ layout: { ...layout, rows: ["region"] } });
      await settle();
      expect(root.querySelector(".culmen-data-grid__failure")).toBe(null);
      expect(lines()).toEqual([everyLine[0], everyLine[3], everyLine[6]]);
    });

    test("moves from a hidden row to its group when every group closes", async () => {
      const { root, press, lines } = await mount();
      root.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')!.focus();
      await press("{ArrowDown}{ArrowDown}");
      expect(document.activeElement!.textContent).toBe("Lamp");
      await userEvent.click(root.querySelector(".culmen-pivot-table__fold")!);
      await settle();
      expect(lines()).toHaveLength(3);
      expect(root.querySelector('[role="gridcell"][tabindex="0"]')!.textContent).toBe("North");
    });

    test("closes and opens every group at once", async () => {
      const onCollapsedGroupsChange = vi.fn();
      const { root, lines } = await mount({ onCollapsedGroupsChange });
      const fold = root.querySelector<HTMLElement>(".culmen-pivot-table__fold")!;
      await userEvent.click(fold);
      await settle();
      expect(lines()).toHaveLength(3);
      expect(fold.ariaLabel).toBe("Open all groups");
      await userEvent.click(fold);
      await settle();
      expect(lines()).toEqual(everyLine);
      expect(onCollapsedGroupsChange).toHaveBeenCalledTimes(2);
    });

    test("puts the names of column groups over their columns", async () => {
      const { root, headers, press } = await mount({
        defaultLayout: { rows: ["region"], columns: ["year", "product"], measures: [revenue] },
      });
      const bands = [...root.querySelectorAll('.culmen-data-grid__band[role="columnheader"]')];
      expect(bands.map((band) => [band.textContent, band.ariaColIndex, band.ariaColSpan])).toEqual([
        ["2025", "2", "3"],
        ["2026", "5", "3"],
      ]);
      expect(headers()).toEqual([
        "Region",
        "Desk",
        "Lamp",
        "Total",
        "Desk",
        "Lamp",
        "Total",
        "Total",
      ]);
      const first = root.querySelector<HTMLElement>(".culmen-data-grid__rows > *")!;
      expect(first.ariaRowIndex).toBe("3");
      const top = bands[0]!.getBoundingClientRect();
      const desk = root.querySelectorAll(".culmen-data-grid__header")[1]!.getBoundingClientRect();
      expect(top.left).toBeCloseTo(desk.left, 0);
      expect(top.bottom).toBeCloseTo(desk.top, 0);
      root.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')!.focus();
      await press("{ArrowUp}{ArrowRight}{Enter}");
      expect(root.querySelector(".culmen-data-grid__status")!.textContent).toBe(
        "Sorted by 2025, Desk, ascending",
      );
    });

    test("follows new filters, and says when nothing matches", async () => {
      const { root, lines, setProps } = await mount();
      setProps({ filters: [{ key: "region", operator: "is", values: ["South"] }] });
      await settle();
      expect(lines().at(-1)).toBe("Total 41 41");
      setProps({ filters: [{ key: "region", operator: "is", values: ["West"] }] });
      await settle();
      expect(lines()).toEqual([]);
      expect(root.querySelector(".culmen-data-grid__empty")!.textContent).toBe("No results.");
    });

    test("keeps the focused group when new data comes in", async () => {
      const { root, setProps, lines } = await mount();
      root.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')!.focus();
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
      await settle();
      expect(document.activeElement!.textContent).toBe("South");
      const rows = [{ region: "East", product: "Desk", year: 2026, revenue: 3 }, ...sales];
      setProps({ source: createMemoryPivot({ rows }) });
      await settle();
      expect(lines()[0]).toBe("East  3 3");
      expect(document.activeElement!.textContent).toBe("South");
    });
  });

  describe.runIf(scripted)("PivotTable fields", () => {
    test("adds, changes, moves and removes fields, and keeps the focus near", async () => {
      const onLayoutChange = vi.fn();
      const { add, field, fields, pick, said, headers } = await mount({ onLayoutChange });
      await pick(add("measures"), "Revenue");
      expect(fields("measures")).toEqual(["Sum of Revenue", "Count of Revenue"]);
      expect(document.activeElement).toBe(field("measures", 1));
      expect(said()).toBe("Revenue added to Values");
      expect(onLayoutChange.mock.lastCall![1]).toMatchObject({
        reason: "field-add",
        source: "mouse",
      });
      await pick(field("measures", 1), "Average of Revenue");
      expect(headers().slice(1, 3)).toEqual(["Sum of Revenue", "Average of Revenue"]);
      await pick(field("rows", 1), "Move earlier");
      expect(fields("rows")).toEqual(["Product", "Region"]);
      expect(document.activeElement).toBe(field("rows", 0));
      expect(said()).toBe("Product moved to Rows, position 1");
      await pick(field("rows", 0), "Move to columns");
      expect([fields("rows"), fields("columns")]).toEqual([["Region"], ["Year", "Product"]]);
      expect(document.activeElement).toBe(field("columns", 1));
      await pick(field("rows", 0), "Remove");
      expect(fields("rows")).toEqual([]);
      expect(document.activeElement).toBe(add("rows"));
      expect(headers()[0]).toBe("Group");
    });

    test("offers no step past the first or the last place", async () => {
      const { field, press } = await mount();
      for (const [at, off, on] of [
        [0, "Move earlier", "Move later"],
        [1, "Move later", "Move earlier"],
      ] as const) {
        await userEvent.click(field("rows", at));
        await vi.waitFor(() => expect(openMenu()).not.toBe(null));
        expect(choice(off).ariaDisabled).toBe("true");
        expect(choice(on).ariaDisabled).not.toBe("true");
        await press("{Escape}");
        await vi.waitFor(() => expect(openMenu()).toBe(null));
      }
    });

    test("does it all from the keyboard", async () => {
      const { field, fields, press } = await mount();
      field("rows", 0).focus();
      await press("{Enter}");
      await vi.waitFor(() => expect(openMenu()).not.toBe(null));
      await settle();
      await press("{ArrowDown}{Enter}");
      await vi.waitFor(() => expect(openMenu()).toBe(null));
      await settle();
      expect(fields("rows")).toEqual(["Product", "Region"]);
      expect(document.activeElement).toBe(field("rows", 1));
      await press("{Enter}");
      await vi.waitFor(() => expect(openMenu()).not.toBe(null));
      await press("{End}{Enter}");
      await vi.waitFor(() => expect(openMenu()).toBe(null));
      await settle();
      expect(fields("rows")).toEqual(["Product"]);
    });

    test("leaves the layout alone when the app refuses the change", async () => {
      const { field, fields, pick } = await mount({
        onLayoutChange: (_, details) => details.cancel(),
      });
      await pick(field("rows", 0), "Remove");
      expect(fields("rows")).toEqual(["Region", "Product"]);
      expect(document.activeElement).toBe(field("rows", 0));
    });

    test("shows a controlled layout until the app changes it", async () => {
      const onLayoutChange = vi.fn();
      const { field, fields, pick, setProps } = await mount({ layout, onLayoutChange });
      await pick(field("rows", 0), "Remove");
      expect(fields("rows")).toEqual(["Region", "Product"]);
      setProps({ layout: onLayoutChange.mock.lastCall![0] });
      expect(fields("rows")).toEqual(["Product"]);
    });

    test("keeps the focus near when the app removes a field later", async () => {
      const onLayoutChange = vi.fn();
      const { add, field, pick, setProps } = await mount({
        layout: { ...layout, rows: ["region"] },
        onLayoutChange,
      });
      await pick(field("rows", 0), "Remove");
      setProps({ layout: onLayoutChange.mock.lastCall![0] });
      await settle();
      expect(document.activeElement).toBe(add("rows"));
    });

    test.each([
      ["the menu", ""],
      ["a menu that does not fade", ".culmen-menu { transition: none !important; }"],
    ])("returns the focus when its button closes %s", async (_, css) => {
      const { root, field } = await mount();
      root.append(Object.assign(document.createElement("style"), { textContent: css }));
      const box = field("rows", 0).getBoundingClientRect();
      await userEvent.click(field("rows", 0));
      await vi.waitFor(() => expect(openMenu()).not.toBe(null));
      await settle();
      await userEvent.click(document.body, { position: { x: box.left + 9, y: box.top + 9 } });
      await vi.waitFor(() => expect(openMenu()).toBe(null));
      await vi.waitFor(() => expect(document.activeElement).toBe(field("rows", 0)));
    });

    test("leaves out the menus when the layout is fixed", async () => {
      const { root } = await mount({ fixed: true });
      expect(root.querySelector(".culmen-pivot-table__fields")).toBe(null);
      expect(root.querySelector('[role="treegrid"]')).not.toBe(null);
    });
  });
}
