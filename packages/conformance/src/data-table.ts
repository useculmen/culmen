import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/data-table";
import { propCases, type ChangeDetails, type SpecProps } from "@culmen/core";
import type { DataTableColumn, DataTableSort } from "@culmen/core/data-table";
import type { ExportFormat, ExportRequest, ExportRowsOf } from "@culmen/core/engines/export";
import { openZip } from "@culmen/core/engines/zip";
import type { FilterRule } from "@culmen/core/filter";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations, settle, shape } from "./overlay.ts";
import { afterEach, beforeEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

export interface Person {
  id: string;
  name: string;
  role: string;
  age: number;
  reports?: readonly Person[];
}

export const dataTableFixture = {
  caption: "Team members",
  defaultPageSize: 3,
  people: [
    { id: "ada", name: "Ada Lovelace", role: "Engineer", age: 36 },
    { id: "grace", name: "Grace Hopper", role: "Admiral", age: 85 },
    { id: "alan", name: "Alan Turing", role: "Researcher", age: 41 },
    { id: "katherine", name: "Katherine Johnson", role: "Mathematician", age: 101 },
    { id: "edsger", name: "Edsger Dijkstra", role: "Professor", age: 72 },
  ] satisfies Person[],
  nested: [
    {
      id: "ada",
      name: "Ada",
      role: "Lead",
      age: 50,
      reports: [
        {
          id: "grace",
          name: "Grace",
          role: "Manager",
          age: 45,
          reports: [{ id: "alan", name: "Alan", role: "Engineer", age: 30 }],
        },
        { id: "bea", name: "Bea", role: "Engineer", age: 28 },
      ],
    },
    { id: "edsger", name: "Edsger", role: "Lead", age: 60 },
  ] satisfies Person[],
  columns: [
    { key: "name", header: "Name", sortable: true },
    { key: "role", header: "Role" },
    { key: "age", header: "Age", sortable: true, align: "end" },
  ] as const,
};

export interface DataTableContract extends SpecProps<typeof spec> {
  class?: string;
  id?: string;
  "data-testid"?: string;
  people?: readonly Person[];
  onSelectionChange?: (ids: string[]) => void;
  pageSizes?: readonly number[];
  expandable?: boolean;
  nested?: boolean;
  defaultSelection?: readonly string[];
  filters?: readonly FilterRule[];
  totals?: boolean;
  columns?: readonly DataTableColumn<Person>[];
  onDraw?: () => void;
  groupBy?: string;
  columnChoice?: boolean;
  hiddenColumns?: readonly string[];
  columnOrder?: readonly string[];
  defaultColumnOrder?: readonly string[];
  onColumnOrderChange?: (order: string[], details: ChangeDetails) => void;
  columnWidths?: Readonly<Record<string, number>>;
  defaultColumnWidths?: Readonly<Record<string, number>>;
  onColumnWidthsChange?: (widths: Record<string, number>, details: ChangeDetails) => void;
  onPageSizeChange?: (size: number) => void;
  exportFormats?: readonly ExportFormat[];
  exportName?: string;
  exportLimit?: number;
  onExport?: (request: ExportRequest, details: ChangeDetails) => void;
  exportRows?: ExportRowsOf<Person>;
  manual?: boolean;
  rowCount?: number;
  defaultAllRowsSelected?: boolean;
  defaultSort?: DataTableSort;
  onSortChange?: (sort: DataTableSort | null, details: ChangeDetails) => void;
  editable?: string;
  defaultHiddenColumns?: readonly string[];
}

export type Render = (props: DataTableContract, container: HTMLElement) => () => void;

const part = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-data-table__${name}`);
const names = (root: HTMLElement) =>
  [...root.querySelectorAll("tbody tr")].map((row) => row.querySelectorAll("td")[0]!.textContent);
const rowOf = (root: HTMLElement, name: string) =>
  [...root.querySelectorAll<HTMLElement>("tbody tr")].find(
    (row) =>
      row.querySelector(".culmen-data-table__branch-content")?.textContent === name && !row.hidden,
  )!;
const shownNames = (root: HTMLElement) =>
  [...root.querySelectorAll("tbody .culmen-data-table__branch-content")].map(
    (cell) => cell.textContent,
  );
const toggleOf = (root: HTMLElement, name: string) =>
  rowOf(root, name).querySelector<HTMLButtonElement>(".culmen-data-table__expand");
const boxOf = (root: HTMLElement, name: string) => rowOf(root, name).querySelector("input")!;
const openAll = async (root: HTMLElement, ...rows: string[]) => {
  for (const name of rows) {
    await userEvent.click(toggleOf(root, name)!);
    await settle();
  }
};
const nameOf = (cell: Element) => cell.ariaLabel ?? cell.textContent;
const header = (root: HTMLElement, text: string) =>
  [...root.querySelectorAll("th")].find((cell) => nameOf(cell) === text)!;
const headers = (root: HTMLElement) =>
  [...root.querySelectorAll("thead th:not(:has(> input))")].map(nameOf);
const widthOf = (root: HTMLElement, text: string) =>
  header(root, text).getBoundingClientRect().width / 16;
const tool = (root: HTMLElement, text: string, name: "column-options" | "resize" | "sort") =>
  header(root, text).querySelector<HTMLElement>(`.culmen-data-table__${name}`)!;
const menuItem = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (item) => item.textContent === label,
  );
const columnItems = () =>
  [...document.querySelectorAll('[role="menuitemcheckbox"]')].map((item) => item.textContent);
const right = (element: Element) => element.getBoundingClientRect().right;
const choose = async (root: HTMLElement, column: string, label: string) => {
  await userEvent.click(tool(root, column, "column-options"));
  await expect.poll(() => menuItem(label)).toBeDefined();
  await userEvent.click(menuItem(label)!);
  await settle();
  await expect.poll(() => menuItem(label)).toBeUndefined();
};
const dragOnto = async (from: Element, to: Element, x: number) => {
  const { width, height } = to.getBoundingClientRect();
  await userEvent.dragAndDrop(from, to, {
    targetPosition: { x: x < 0 ? width + x : x, y: height / 2 },
    steps: 6,
  } as object);
  await settle();
};
const hold = async (from: HTMLElement, by: number, pointerType = "mouse") => {
  const box = from.getBoundingClientRect();
  const send = (type: string, x: number, target: EventTarget = document) =>
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 7,
        pointerType,
        isPrimary: true,
        button: type === "pointermove" ? -1 : 0,
        buttons: type === "pointerup" ? 0 : 1,
        clientX: box.x + box.width / 2 + x,
        clientY: box.y + box.height / 2,
      }),
    );
  send("pointerdown", 0, from);
  for (const share of [0.2, 0.6, 1]) send("pointermove", by * share);
  await settle();
  await settle();
  return async () => {
    send("pointerup", by);
    await settle();
  };
};
const statusText = (root: HTMLElement) => part(root, "status")!.textContent;
const said = (root: HTMLElement) => {
  const heard: string[] = [];
  new MutationObserver(() => heard.push(statusText(root)!)).observe(part(root, "status")!, {
    childList: true,
    characterData: true,
    subtree: true,
  });
  return heard;
};
const noticeButton = (root: HTMLElement, text: string) =>
  [...part(root, "export-status")!.querySelectorAll("button")].find(
    (button) => nameOf(button) === text,
  )!;
const formatItems = () => [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
const exportGroups = () =>
  [...document.querySelectorAll('[role="menu"] [role="group"]')].map((group) =>
    [...group.children].map((child) => child.textContent),
  );
const openExport = async (root: HTMLElement) => {
  await userEvent.click(part(root, "export")!);
  await expect.poll(formatItems).not.toHaveLength(0);
};
const watchSaves = () => {
  const saved: { file: Blob; name: string }[] = [];
  const files = new Map<string, Blob>();
  const address = URL.createObjectURL.bind(URL);
  vi.spyOn(URL, "createObjectURL").mockImplementation((file) => {
    const url = address(file);
    if (file instanceof Blob) files.set(url, file);
    return url;
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function click(
    this: HTMLAnchorElement,
  ) {
    saved.push({ file: files.get(this.href)!, name: this.download });
  });
  return {
    saved,
    last: async (count = 1) => {
      await expect.poll(() => saved).toHaveLength(count);
      return saved.at(-1)!;
    },
  };
};
const csvLines = async ({ file }: { file: Blob }) =>
  (await file.text())
    .replace(/^\uFEFF/, "")
    .split("\r\n")
    .slice(0, -1);
const sheetRows = async ({ file }: { file: Blob }) => {
  const sheet = (await openZip(file)).get("xl/worksheets/sheet1.xml")!;
  const document = new DOMParser().parseFromString(await sheet(), "application/xml");
  return [...document.querySelectorAll("row")].map((row) => [
    Number(row.getAttribute("outlineLevel") ?? 0),
    ...[...row.children].map((cell) => cell.textContent),
  ]);
};
const phoneColumns: readonly DataTableColumn<Person>[] = [
  { key: "name", header: "Name", sortable: true },
  { key: "role", header: "Role", sortable: true },
  { key: "age", header: "Age", sortable: true, align: "end", essential: true },
  { key: "id", header: "Reference" },
];
const phone = "inline-size: 22rem";
const foldedRows = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLTableRowElement>("tbody .culmen-data-table__folded"),
];
const fieldsOf = (row: Element) =>
  [...row.querySelectorAll("dt")].map((term) => [
    term.textContent,
    term.nextElementSibling!.textContent,
  ]);
const records = (root: HTMLElement) =>
  [...root.querySelectorAll("tbody tr:has(+ .culmen-data-table__folded)")].map(
    (row) =>
      row.querySelector("td:not(:has(> input), .culmen-data-table__expand-column)")!.textContent,
  );
const isNarrow = (root: HTMLElement) => root.hasAttribute("data-narrow");
const resizeTo = async (root: HTMLElement, width: string) => {
  const wasNarrow = isNarrow(root);
  root.parentElement!.style.inlineSize = width;
  await expect.poll(() => isNarrow(root)).toBe(!wasNarrow);
  await settle();
};
const scrollsSideways = (root: HTMLElement) => {
  const frame = part(root, "scroll")!;
  return frame.scrollWidth > frame.clientWidth;
};
const textStart = (element: Element) => {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect().left;
};
const sortField = (root: HTMLElement) => part(root, "sort-by")?.querySelector("select") ?? null;

const topLevel = (root: Element) => [...root.children].map((child) => child.classList[0]);

export function describeDataTable(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (overrides: Partial<DataTableContract> = {}, style = "") => {
    const host = document.createElement("main");
    host.style.cssText = `inline-size: 36rem; background: var(--culmen-color-bg-canvas); ${style}`;
    document.body.append(host);
    disposers.push(render(overrides, host));
    await settle();
    return host.querySelector<HTMLElement>(".culmen-data-table")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = propCases(spec).map((props) => [JSON.stringify(props), props] as const);

  describe.each(["light", "dark"])("DataTable in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      await mount(props);
      await expectNoAxeViolations();
    });
  });

  describe("DataTable spec conformance", () => {
    test("renders the table in the spec part for part", async () => {
      const rendered = await mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(shape(rendered, spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    test.each(cases)("renders the spec's top-level parts with %s", async (_, props) => {
      const rendered = await mount(props);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(topLevel(rendered)).toEqual(topLevel(expected.firstElementChild!));
      expect(part(rendered, "table")!.dataset.density).toBe(
        props.density ?? spec.props.density.default,
      );
    });

    test("captions the table and marks only sortable columns with aria-sort", async () => {
      const root = await mount();
      expect(root.querySelector("caption")!.textContent).toBe(dataTableFixture.caption);
      expect(header(root, "Name").getAttribute("aria-sort")).toBe("none");
      expect(header(root, "Role").hasAttribute("aria-sort")).toBe(false);
      expect(names(root)).toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing"]);
    });

    test("defines every documented CSS variable", async () => {
      const style = getComputedStyle(await mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe.runIf(scripted)("DataTable behavior", () => {
    test("takes focus on the frame only when the frame scrolls", async () => {
      const frame = part(await mount(), "scroll")!;
      expect(frame.tabIndex).toBe(0);
      expect(frame.role).toBe("group");
      const still = part(await mount({ stickyHeader: true }), "scroll")!;
      expect(still.tabIndex).toBe(-1);
      expect(still.role).toBeNull();
      expect(still.ariaLabel).toBeNull();
    });

    test("sorts by a column, reverses it and announces each change", async () => {
      const root = await mount();
      await userEvent.click(header(root, "Name").querySelector("button")!);
      await settle();
      expect(header(root, "Name").getAttribute("aria-sort")).toBe("ascending");
      expect(names(root)).toEqual(["Ada Lovelace", "Alan Turing", "Edsger Dijkstra"]);
      expect(part(root, "status")!.textContent).toBe("Sorted by Name, ascending");
      await userEvent.click(header(root, "Name").querySelector("button")!);
      await settle();
      expect(header(root, "Name").getAttribute("aria-sort")).toBe("descending");
      expect(names(root)).toEqual(["Katherine Johnson", "Grace Hopper", "Edsger Dijkstra"]);
    });

    test("sorts numbers by value", async () => {
      const root = await mount();
      await userEvent.click(header(root, "Age").querySelector("button")!);
      await settle();
      expect(names(root)).toEqual(["Ada Lovelace", "Alan Turing", "Edsger Dijkstra"]);
    });

    test("pages with Pagination and announces the page", async () => {
      const root = await mount();
      await userEvent.click(root.querySelector<HTMLElement>('[data-step="next"]')!);
      await settle();
      expect(names(root)).toEqual(["Katherine Johnson", "Edsger Dijkstra"]);
      expect(part(root, "status")!.textContent).toBe("Page 2 of 2");
    });

    test("changes the rows per page from the footer and announces it", async () => {
      const onPageSizeChange = vi.fn();
      const root = await mount({ pageSizes: [3, 5], onPageSizeChange });
      const select = part(root, "page-size")!.querySelector("select")!;
      expect(select.value).toBe("3");
      await userEvent.selectOptions(select, "5");
      await settle();
      expect(names(root)).toHaveLength(5);
      expect(onPageSizeChange).toHaveBeenCalledWith(5, expect.anything());
      expect(part(root, "status")!.textContent).toBe("Showing 5 rows per page");
      expect(root.querySelectorAll(".culmen-pagination__link")).toHaveLength(1);
      await expectNoAxeViolations();
    });

    test("selects rows, counts them and shows a mixed header checkbox", async () => {
      const onSelectionChange = vi.fn();
      const root = await mount({ selectable: true, onSelectionChange });
      const [all, first] = root.querySelectorAll<HTMLInputElement>(".culmen-data-table__select");
      expect(first!.getAttribute("aria-label")).toBe("Select Ada Lovelace");
      await userEvent.click(first!);
      await settle();
      expect(root.querySelector("tbody tr")!.hasAttribute("data-selected")).toBe(true);
      expect(part(root, "count")!.textContent).toBe("1 of 5 rows selected");
      expect(all!.indeterminate).toBe(true);
      expect(onSelectionChange).toHaveBeenLastCalledWith(["ada"], expect.anything());
      await userEvent.click(all!);
      await settle();
      expect(part(root, "count")!.textContent).toBe("3 of 5 rows selected");
      expect(all!.checked).toBe(true);
      expect(all!.indeterminate).toBe(false);
    });

    test("shows a row's detail in a full-width row under it and hides it again", async () => {
      const root = await mount({ expandable: true, selectable: true });
      const button = root.querySelector<HTMLButtonElement>(".culmen-data-table__expand")!;
      expect(button.getAttribute("aria-label")).toBe("Details for Ada Lovelace");
      expect(button.getAttribute("aria-expanded")).toBe("false");
      const detail = document.getElementById(button.getAttribute("aria-controls")!)!;
      expect(detail.checkVisibility()).toBe(false);
      button.focus();
      await userEvent.keyboard("{Enter}");
      await settle();
      expect(button.getAttribute("aria-expanded")).toBe("true");
      expect(detail.checkVisibility()).toBe(true);
      expect(detail.textContent).toBe("Ada Lovelace is 36");
      expect(detail.previousElementSibling!.contains(button)).toBe(true);
      expect(detail.querySelector("td")!.colSpan).toBe(5);
      await expectNoAxeViolations();
      await userEvent.click(button);
      await settle();
      expect(detail.checkVisibility()).toBe(false);
      const { width, height } = button.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    });

    test("nests rows under a row, indents each level and says which one it is", async () => {
      const root = await mount({ nested: true });
      expect(shownNames(root)).toEqual(["Ada", "Edsger"]);
      expect(toggleOf(root, "Edsger")).toBe(null);
      const button = toggleOf(root, "Ada")!;
      expect(button.getAttribute("aria-label")).toBe("Rows under Ada");
      expect(button.getAttribute("aria-expanded")).toBe("false");
      button.focus();
      await userEvent.keyboard("{Enter}");
      await settle();
      expect(button.getAttribute("aria-expanded")).toBe("true");
      expect(document.activeElement).toBe(button);
      await openAll(root, "Grace");
      expect(shownNames(root)).toEqual(["Ada", "Grace", "Alan", "Bea", "Edsger"]);
      const starts = ["Ada", "Grace", "Alan"].map(
        (name) =>
          rowOf(root, name)
            .querySelector(".culmen-data-table__branch-content")!
            .getBoundingClientRect().x,
      );
      expect(starts[1]).toBeGreaterThan(starts[0]!);
      expect(starts[2]).toBeGreaterThan(starts[1]!);
      expect(rowOf(root, "Alan").querySelector("td")!.textContent).toBe("Level 3Alan");
      expect(rowOf(root, "Ada").querySelector("td")!.textContent).toBe("Ada");
      expect(root.querySelectorAll(".culmen-pagination__link")).toHaveLength(1);
      await expectNoAxeViolations();
      await userEvent.click(button);
      await settle();
      expect(shownNames(root)).toEqual(["Ada", "Edsger"]);
    });

    test("sorts nested rows inside their parent and totals only the top rows", async () => {
      const root = await mount({ nested: true, totals: true });
      await openAll(root, "Ada");
      await userEvent.click(header(root, "Age").querySelector("button")!);
      await settle();
      expect(shownNames(root)).toEqual(["Ada", "Bea", "Grace", "Edsger"]);
      expect(root.querySelector("tfoot td")!.textContent).toBe("110");
    });

    test("selects a row with the rows under it, and shows a mixed box above a part of them", async () => {
      const onSelectionChange = vi.fn();
      const root = await mount({ nested: true, selectable: true, onSelectionChange });
      await openAll(root, "Ada", "Grace");
      expect(part(root, "count")!.textContent).toBe("0 of 5 rows selected");
      await userEvent.click(boxOf(root, "Ada"));
      await settle();
      expect(onSelectionChange.mock.lastCall![0].toSorted()).toEqual([
        "ada",
        "alan",
        "bea",
        "grace",
      ]);
      await userEvent.click(boxOf(root, "Alan"));
      await settle();
      expect(onSelectionChange.mock.lastCall![0]).toEqual(["bea"]);
      expect(boxOf(root, "Ada").checked).toBe(false);
      expect(boxOf(root, "Ada").indeterminate).toBe(true);
      expect(boxOf(root, "Grace").indeterminate).toBe(false);
      await userEvent.click(boxOf(root, "Ada"));
      await settle();
      expect(boxOf(root, "Ada").checked).toBe(true);
      expect(boxOf(root, "Ada").indeterminate).toBe(false);
      expect(part(root, "count")!.textContent).toBe("4 of 5 rows selected");
    });

    test("keeps the rows above a match in view, but never selects them", async () => {
      const onSelectionChange = vi.fn();
      const root = await mount({
        nested: true,
        selectable: true,
        onSelectionChange,
        filters: [{ key: "role", operator: "is", values: ["Engineer"] }],
      });
      expect(shownNames(root)).toEqual(["Ada"]);
      await openAll(root, "Ada", "Grace");
      expect(shownNames(root)).toEqual(["Ada", "Grace", "Alan", "Bea"]);
      expect(part(root, "count")!.textContent).toBe("0 of 2 rows selected");
      await userEvent.click(boxOf(root, "Ada"));
      await settle();
      expect(onSelectionChange.mock.lastCall![0].toSorted()).toEqual(["alan", "bea"]);
      expect(boxOf(root, "Ada").checked).toBe(true);
      await userEvent.click(boxOf(root, "Ada"));
      await settle();
      expect(onSelectionChange.mock.lastCall![0]).toEqual([]);
    });

    test("counts only the matches once a filter leaves selected rows in view for their place", async () => {
      const root = await mount({
        nested: true,
        selectable: true,
        totals: true,
        defaultSelection: ["ada", "grace", "alan"],
        filters: [{ key: "role", operator: "is", values: ["Engineer"] }],
      });
      expect(part(root, "count")!.textContent).toBe("1 of 2 rows selected");
      expect(boxOf(root, "Ada").checked).toBe(false);
      expect(boxOf(root, "Ada").indeterminate).toBe(true);
      expect(root.querySelector("tfoot td")!.textContent).toBe("58");
    });

    test("one button shows a row's detail and its nested rows", async () => {
      const root = await mount({ nested: true, expandable: true });
      expect(root.querySelectorAll("thead th")).toHaveLength(3);
      await openAll(root, "Ada");
      expect(shownNames(root)).toEqual(["Ada", "Grace", "Bea", "Edsger"]);
      const detail = document.getElementById(
        toggleOf(root, "Ada")!.getAttribute("aria-controls")!,
      )!;
      expect(detail.textContent).toBe("Ada is 50");
      expect(rowOf(root, "Ada").nextElementSibling).toBe(detail);
      await expectNoAxeViolations();
    });

    test("shows placeholder rows, not an empty message, while the first rows load", async () => {
      const root = await mount({ people: [], loading: true, selectable: true });
      expect(part(root, "empty")).toBe(null);
      expect(root.querySelectorAll(".culmen-data-table__skeleton-row")).toHaveLength(3);
      expect(root.querySelector("table")!.getAttribute("aria-busy")).toBe("true");
      expect(part(root, "status")!.textContent).toBe("Loading rows");
      await expectNoAxeViolations();
    });

    test("keeps its rows while more load", async () => {
      const root = await mount({ loading: true });
      expect(names(root)).toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing"]);
      expect(root.querySelector("table")!.getAttribute("aria-busy")).toBe("true");
      expect(part(root, "status")!.textContent).toBe("Loading rows");
    });

    test("totals every row, not only the page, in a row with its own header", async () => {
      const root = await mount({ totals: true, selectable: true });
      const row = root.querySelector("tfoot tr")!;
      const head = row.querySelector("th")!;
      expect(head.textContent).toBe("Total");
      expect(head.scope).toBe("row");
      expect(head.colSpan).toBe(3);
      expect([...row.querySelectorAll("td")].map((cell) => cell.textContent)).toEqual(["335"]);
      await userEvent.click(root.querySelector<HTMLElement>('[data-step="next"]')!);
      await settle();
      expect(root.querySelector("tfoot td")!.textContent).toBe("335");
      await expectNoAxeViolations();
    });

    test("offers every row once the page is selected, then offers to clear", async () => {
      const onSelectionChange = vi.fn();
      const root = await mount({ selectable: true, selectAllRows: true, onSelectionChange });
      const all = root.querySelector<HTMLInputElement>(".culmen-data-table__select")!;
      expect(part(root, "select-all-rows")).toBe(null);
      await userEvent.click(all);
      await settle();
      const offer = part(root, "select-all-rows")!;
      expect(offer.textContent).toBe("Select all 5 rows");
      await userEvent.click(offer);
      await settle();
      expect(part(root, "count")!.textContent).toBe("5 of 5 rows selected");
      expect(part(root, "status")!.textContent).toBe("5 selected");
      expect(onSelectionChange.mock.lastCall![0]).toHaveLength(5);
      expect(part(root, "select-all-rows")).toBe(null);
      expect(document.activeElement).toBe(part(root, "count-clear"));
      await expectNoAxeViolations();
      await userEvent.click(part(root, "count-clear")!);
      await settle();
      expect(part(root, "count")!.textContent).toBe("0 of 5 rows selected");
      expect(part(root, "count-clear")).toBe(null);
      expect(document.activeElement).toBe(all);
    });

    test("shows an empty row when there is no data", async () => {
      const root = await mount({ people: [] });
      expect(part(root, "empty")!.textContent).toBe("No results.");
      expect(part(root, "empty")!.getAttribute("colspan")).toBe("3");
    });
  });

  describe.runIf(scripted)("DataTable columns", () => {
    const both = { columnMove: true, columnResize: true };

    test("draws nothing for columns that nobody can move or resize", async () => {
      const root = await mount();
      expect(root.querySelector("colgroup, .culmen-data-table__label")).toBe(null);
      expect(header(root, "Name").getAttributeNames().toSorted()).toEqual([
        "aria-sort",
        "class",
        "scope",
      ]);
    });

    test("a drag of a header moves its column, and a press still sorts", async () => {
      const onColumnOrderChange = vi.fn();
      const root = await mount({ ...both, onColumnOrderChange });
      await dragOnto(tool(root, "Name", "sort"), header(root, "Age"), -4);
      expect(headers(root)).toEqual(["Role", "Age", "Name"]);
      expect(names(root)).toEqual(["Engineer", "Admiral", "Researcher"]);
      expect(onColumnOrderChange).toHaveBeenCalledExactlyOnceWith(
        ["role", "age", "name"],
        expect.objectContaining({ reason: "drag", source: "mouse" }),
      );
      expect(header(root, "Name").getAttribute("aria-sort")).toBe("none");
      expect(part(root, "status")!.textContent).toBe("");
      await userEvent.click(tool(root, "Name", "sort"));
      await settle();
      expect(header(root, "Name").getAttribute("aria-sort")).toBe("ascending");
      expect(onColumnOrderChange).toHaveBeenCalledOnce();
    });

    test("marks where a dragged column lands, and Escape puts it back", async () => {
      const onColumnOrderChange = vi.fn();
      const root = await mount({ ...both, onColumnOrderChange });
      const marks = () =>
        ["Name", "Role", "Age"].map((name) => {
          const { moving, drop } = header(root, name).dataset;
          return moving === undefined ? drop : "moving";
        });
      const far = widthOf(root, "Name") * 16;
      const release = await hold(tool(root, "Name", "sort"), far * 1.6);
      expect(marks()).toEqual(["moving", "after", undefined]);
      expect(headers(root)).toEqual(["Name", "Role", "Age"]);
      await userEvent.keyboard("{Escape}");
      await settle();
      expect(marks()).toEqual([undefined, undefined, undefined]);
      await release();
      expect(headers(root)).toEqual(["Name", "Role", "Age"]);
      expect(onColumnOrderChange).not.toHaveBeenCalled();
      const back = await hold(header(root, "Age"), far * -2);
      expect(marks()).toEqual(["before", undefined, "moving"]);
      await back();
      expect(headers(root)).toEqual(["Age", "Name", "Role"]);
    });

    test("a drag of a header's edge resizes its column without drawing a row", async () => {
      const onColumnWidthsChange = vi.fn();
      const onDraw = vi.fn();
      const root = await mount({ ...both, onColumnWidthsChange, onDraw });
      const [name, role] = [widthOf(root, "Name"), widthOf(root, "Role")];
      onDraw.mockClear();
      const release = await hold(tool(root, "Role", "resize"), 32);
      expect(header(root, "Role").hasAttribute("data-resizing")).toBe(true);
      expect(widthOf(root, "Role")).toBeCloseTo(role + 2, 0);
      expect(widthOf(root, "Name")).toBeCloseTo(name, 0);
      expect(onDraw).not.toHaveBeenCalled();
      expect(onColumnWidthsChange).not.toHaveBeenCalled();
      await release();
      expect(header(root, "Role").hasAttribute("data-resizing")).toBe(false);
      expect(widthOf(root, "Role")).toBeCloseTo(role + 2, 0);
      expect(onColumnWidthsChange).toHaveBeenCalledExactlyOnceWith(
        { name: name, role: role + 2 },
        expect.objectContaining({ reason: "drag" }),
      );
      expect(part(root, "status")!.textContent).toBe("");
    });

    test("the edge follows a real pointer and never sorts, also on the last column", async () => {
      const root = await mount(both);
      const table = root.querySelector("table")!;
      const before = widthOf(root, "Age");
      await dragOnto(tool(root, "Age", "resize"), header(root, "Age"), 80);
      const narrow = widthOf(root, "Age");
      expect(narrow).toBeLessThan(before);
      expect(narrow).toBeCloseTo(5, 0);
      expect(table.getBoundingClientRect().width).toBeLessThan(570);
      expect(header(root, "Age").getAttribute("aria-sort")).toBe("none");
      expect(names(root)).toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing"]);
    });

    test("Escape puts the width back, and a double click gives the first one again", async () => {
      const onColumnWidthsChange = vi.fn();
      const root = await mount({
        ...both,
        onColumnWidthsChange,
        columns: dataTableFixture.columns.map((column) => ({ ...column, width: 10 })),
      });
      const release = await hold(tool(root, "Name", "resize"), 48);
      expect(widthOf(root, "Name")).toBe(13);
      await userEvent.keyboard("{Escape}");
      await settle();
      expect(widthOf(root, "Name")).toBe(10);
      await release();
      expect(onColumnWidthsChange).not.toHaveBeenCalled();
      await (
        await hold(tool(root, "Name", "resize"), 48)
      )();
      expect(widthOf(root, "Name")).toBe(13);
      await userEvent.dblClick(tool(root, "Name", "resize"));
      await settle();
      expect(widthOf(root, "Name")).toBe(10);
      expect(onColumnWidthsChange.mock.calls.map(([widths]) => widths)).toEqual([{ name: 13 }, {}]);
    });

    test("the options button moves a column by keyboard, keeps the focus and says it", async () => {
      const onColumnOrderChange = vi.fn();
      const root = await mount({ ...both, onColumnOrderChange });
      const button = tool(root, "Name", "column-options");
      expect(button.getAttribute("aria-label")).toBe("Column options, Name");
      expect(button.tabIndex).toBe(0);
      expect(header(root, "Name").ariaLabel).toBe("Name");
      for (const place of [2, 3]) {
        button.focus();
        await userEvent.keyboard("{Enter}");
        await expect.poll(() => menuItem("Move right")).toBeDefined();
        await expect.poll(() => document.activeElement?.role).toBe("menuitem");
        await expectNoAxeViolations();
        if (document.activeElement !== menuItem("Move right"))
          await userEvent.keyboard("{ArrowDown}");
        await userEvent.keyboard("{Enter}");
        await settle();
        expect(headers(root).indexOf("Name")).toBe(place - 1);
        await expect.poll(() => document.activeElement).toBe(button);
        expect(part(root, "status")!.textContent).toBe(`Name moved to column ${place} of 3`);
      }
      expect(onColumnOrderChange.mock.lastCall![1]).toMatchObject({
        reason: "item-press",
        source: "keyboard",
      });
      await userEvent.click(button);
      await expect.poll(() => menuItem("Move right")?.ariaDisabled).toBe("true");
      expect(menuItem("Move left")!.ariaDisabled).not.toBe("true");
    });

    test("the options button makes a column wider and narrower, within its limits", async () => {
      const root = await mount({
        columnResize: true,
        columns: [
          { key: "name", header: "Name", width: 12 },
          { key: "role", header: "Role", width: 9, minWidth: 8 },
        ],
      });
      await choose(root, "Name", "Make wider");
      expect(widthOf(root, "Name")).toBe(14);
      expect(part(root, "status")!.textContent).toBe("Name is wider");
      await choose(root, "Name", "Reset width");
      expect(widthOf(root, "Name")).toBe(12);
      expect(part(root, "status")!.textContent).toBe("Name has its first width again");
      await choose(root, "Role", "Make narrower");
      expect(widthOf(root, "Role")).toBe(8);
      expect(part(root, "status")!.textContent).toBe("Role is as narrow as it can be");
      await userEvent.click(tool(root, "Role", "column-options"));
      await expect.poll(() => menuItem("Make narrower")?.ariaDisabled).toBe("true");
      expect(menuItem("Move left")).toBeUndefined();
    });

    test("keeps an order and widths that the app does not change or refuses", async () => {
      const refuse = vi.fn((_: unknown, details: ChangeDetails) => details.cancel());
      const ask = vi.fn();
      const root = await mount({
        ...both,
        columnOrder: ["age", "name", "role"],
        columnWidths: { age: 8, name: 12, role: 10 },
        onColumnOrderChange: ask,
        onColumnWidthsChange: ask,
      });
      await dragOnto(header(root, "Age"), header(root, "Role"), -4);
      await dragOnto(tool(root, "Name", "resize"), header(root, "Role"), 40);
      expect(ask.mock.calls.map(([value]) => value)).toEqual([
        ["name", "role", "age"],
        { age: 8, name: expect.closeTo(14.5, 0), role: 10 },
      ]);
      expect(headers(root)).toEqual(["Age", "Name", "Role"]);
      expect(widthOf(root, "Name")).toBe(12);
      const free = await mount({
        ...both,
        defaultColumnWidths: { name: 12 },
        onColumnOrderChange: refuse,
        onColumnWidthsChange: refuse,
      });
      await dragOnto(header(free, "Role"), header(free, "Name"), 4);
      await dragOnto(tool(free, "Name", "resize"), header(free, "Role"), 40);
      await choose(free, "Name", "Make wider");
      expect(refuse).toHaveBeenCalledTimes(3);
      expect(headers(free)).toEqual(["Name", "Role", "Age"]);
      expect(widthOf(free, "Name")).toBe(12);
      expect(part(free, "status")!.textContent).toBe("");
    });

    test("a hidden column keeps its place, and the column menu follows the order", async () => {
      const onColumnOrderChange = vi.fn();
      const root = await mount({
        ...both,
        columnChoice: true,
        hiddenColumns: ["role"],
        onColumnOrderChange,
      });
      await dragOnto(header(root, "Age"), header(root, "Name"), 4);
      expect(headers(root)).toEqual(["Age", "Name"]);
      expect(onColumnOrderChange.mock.lastCall![0]).toEqual(["age", "role", "name"]);
      await userEvent.click(part(root, "columns")!);
      await expect.poll(columnItems).toEqual(["Age", "Role", "Name"]);
    });

    test("a column can refuse to move or to resize", async () => {
      const root = await mount({
        ...both,
        columns: [
          { key: "name", header: "Name", movable: false, resizable: false },
          { key: "role", header: "Role", resizable: false },
          { key: "age", header: "Age" },
        ],
      });
      expect(tool(root, "Name", "column-options")).toBe(null);
      expect(tool(root, "Name", "resize")).toBe(null);
      expect(tool(root, "Role", "resize")).toBe(null);
      await dragOnto(header(root, "Name"), header(root, "Age"), -4);
      expect(headers(root)).toEqual(["Name", "Role", "Age"]);
      await dragOnto(header(root, "Age"), header(root, "Name"), 4);
      expect(headers(root)).toEqual(["Name", "Age", "Role"]);
      await userEvent.click(tool(root, "Role", "column-options"));
      await expect.poll(() => menuItem("Move left")).toBeDefined();
      expect(menuItem("Make wider")).toBeUndefined();
    });

    test("a drag of a header is no drag of the text that is selected", async () => {
      const root = await mount(both);
      const name = header(root, "Name");
      const dragText = () =>
        name.dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true }));
      const drop = await hold(name, 300);
      expect(dragText()).toBe(false);
      await drop();
      expect(dragText()).toBe(true);
    });

    test("a finger resizes from the edge, but does not drag the header", async () => {
      const root = await mount(both);
      await (
        await hold(header(root, "Name"), 300, "touch")
      )();
      expect(headers(root)).toEqual(["Name", "Role", "Age"]);
      const before = widthOf(root, "Name");
      await (
        await hold(tool(root, "Name", "resize"), -48, "touch")
      )();
      expect(widthOf(root, "Name")).toBeCloseTo(before - 3, 0);
    });

    test("flips both drags in a right-to-left page", async () => {
      document.documentElement.dir = "rtl";
      try {
        const root = await mount(both);
        const before = widthOf(root, "Name");
        await (
          await hold(tool(root, "Name", "resize"), -32)
        )();
        expect(widthOf(root, "Name")).toBeCloseTo(before + 2, 0);
        await (
          await hold(header(root, "Name"), -320)
        )();
        expect(headers(root)).not.toEqual(["Name", "Role", "Age"]);
        expect(headers(root).indexOf("Name")).toBeGreaterThan(0);
      } finally {
        document.documentElement.removeAttribute("dir");
      }
    });

    test("fills its frame while a column has no width, and scrolls when they do not fit", async () => {
      const fits = [
        { columnWidths: {}, width: 36, scrolls: false },
        { columnWidths: { name: 20 }, width: 36, scrolls: false },
        { columnWidths: { name: 24 }, width: 40, scrolls: true },
        { columnWidths: { name: 6, role: 6, age: 6 }, width: 18, scrolls: false },
      ];
      for (const { columnWidths, width, scrolls } of fits) {
        const root = await mount({ columnResize: true, columnWidths });
        const frame = part(root, "scroll")!;
        expect(root.querySelector("table")!.getBoundingClientRect().width / 16).toBeCloseTo(width);
        expect(frame.scrollWidth > frame.clientWidth).toBe(scrolls);
      }
    });

    test("selection, details, nested rows, totals and groups follow the columns", async () => {
      const root = await mount({
        ...both,
        selectable: true,
        nested: true,
        totals: true,
        groupBy: "role",
        stickyHeader: true,
        defaultColumnOrder: ["role", "age", "name"],
      });
      expect(root.querySelectorAll("col")).toHaveLength(4);
      expect(getComputedStyle(header(root, "Name")).position).toBe("sticky");
      expect(shownNames(root)).toEqual(["Lead", "Lead"]);
      expect(root.querySelector("tfoot tr")!.textContent).toBe("Total110");
      const box = boxOf(root, "Lead");
      expect(box.ariaLabel).toBe("Select Ada");
      expect(right(box)).toBeLessThanOrEqual(right(box.closest("td")!));
      await dragOnto(header(root, "Name"), header(root, "Role"), 4);
      expect(shownNames(root)).toEqual(["Ada", "Edsger"]);
      expect(root.querySelector("tfoot tr")!.textContent).toBe("Total110");
      await openAll(root, "Ada");
      expect(shownNames(root)).toEqual(["Ada", "Grace", "Bea", "Edsger"]);
    });

    test("keeps placeholder rows in the new order while rows load", async () => {
      const root = await mount({
        ...both,
        people: [],
        loading: true,
        defaultColumnOrder: ["age"],
      });
      const row = root.querySelector(".culmen-data-table__skeleton-row")!;
      expect([...row.children].map((cell) => (cell as HTMLElement).dataset["align"])).toEqual([
        "end",
        undefined,
        undefined,
      ]);
    });

    test("never shrinks a column that shows wider than the widest width", async () => {
      const root = await mount(
        {
          columnResize: true,
          columns: [
            { key: "name", header: "Name" },
            { key: "role", header: "Role", width: 8 },
          ],
        },
        "inline-size: 90rem",
      );
      const shown = widthOf(root, "Name");
      expect(shown).toBeGreaterThan(60);
      await choose(root, "Name", "Make wider");
      expect(widthOf(root, "Name")).toBeCloseTo(shown, 0);
      expect(part(root, "status")!.textContent).toBe("Name is as wide as it can be");
      await (
        await hold(tool(root, "Name", "resize"), -32)
      )();
      expect(widthOf(root, "Name")).toBeCloseTo(shown - 2, 0);
    });

    test("says that a column at its narrowest is as narrow as it can be", async () => {
      const root = await mount({
        columnResize: true,
        columns: [{ key: "name", header: "Name", minWidth: 40 }],
      });
      expect(widthOf(root, "Name")).toBe(40);
      await choose(root, "Name", "Make narrower");
      expect(part(root, "status")!.textContent).toBe("Name is as narrow as it can be");
    });

    test("shows a width from the app no narrower than the column allows", async () => {
      const root = await mount({
        columnResize: true,
        columns: [
          { key: "name", header: "Name", minWidth: 6 },
          { key: "role", header: "Role", width: 9 },
        ],
        columnWidths: { name: 1 },
      });
      expect(widthOf(root, "Name")).toBe(6);
    });

    test("moves a column the way the menu says in a right-to-left page", async () => {
      document.documentElement.dir = "rtl";
      try {
        const root = await mount(both);
        await userEvent.click(tool(root, "Name", "column-options"));
        await expect.poll(() => menuItem("Move left")).toBeDefined();
        const moves = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].slice(0, 2);
        expect(moves.map(({ textContent, ariaDisabled }) => [textContent, ariaDisabled])).toEqual([
          ["Move left", expect.not.stringMatching("true")],
          ["Move right", "true"],
        ]);
        await userEvent.keyboard("{Escape}");
        await expect.poll(() => menuItem("Move left")).toBeUndefined();
        const x = () => header(root, "Name").getBoundingClientRect().x;
        const before = x();
        await choose(root, "Name", "Move left");
        expect(x()).toBeLessThan(before);
      } finally {
        document.documentElement.removeAttribute("dir");
      }
    });

    test("shows the options button and the edge on hover and on focus", async () => {
      const root = await mount(both);
      const button = tool(root, "Role", "column-options");
      const opacity = () =>
        [button, tool(root, "Role", "resize")].map((element) => getComputedStyle(element).opacity);
      const text = () => part(root, "label")!.getBoundingClientRect().x;
      const at = text();
      await userEvent.unhover(document.body);
      await expect.poll(opacity).toEqual(["0", "0"]);
      await userEvent.hover(header(root, "Role"));
      await expect.poll(opacity).toEqual(["1", "1"]);
      expect(text()).toBe(at);
      await userEvent.unhover(header(root, "Role"));
      button.focus();
      await expect.poll(opacity).toEqual(["1", "1"]);
      const { width, height } = button.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    });
  });

  describe.runIf(scripted)("DataTable export", () => {
    let saves: ReturnType<typeof watchSaves>;
    beforeEach(() => {
      saves = watchSaves();
    });
    afterEach(() => {
      vi.restoreAllMocks();
    });
    const csv = { exportFormats: ["csv"] } as const;
    const both = { exportFormats: ["csv", "xlsx"] } as const;
    test("shows no toolbar and no button without formats", async () => {
      expect(part(await mount(), "toolbar")).toBeNull();
      expect(part(await mount({ exportFormats: [] }), "toolbar")).toBeNull();
      const root = await mount({ exportFormats: ["csv"], manual: true });
      expect(part(root, "export")).toBeNull();
    });

    test("exports at once with one format and nothing selected", async () => {
      const root = await mount({ ...csv, exportName: "Team: 2026" });
      const heard = said(root);
      expect(part(root, "export")!.hasAttribute("aria-haspopup")).toBe(false);
      await userEvent.click(part(root, "export")!);
      const file = await saves.last();
      expect(file.name).toBe("Team 2026.csv");
      expect(await csvLines(file)).toEqual([
        "Name,Role,Age",
        "Ada Lovelace,Engineer,36",
        "Grace Hopper,Admiral,85",
        "Alan Turing,Researcher,41",
        "Katherine Johnson,Mathematician,101",
        "Edsger Dijkstra,Professor,72",
      ]);
      await expect.poll(() => statusText(root)).toBe("Export finished. Rows: 5");
      expect(heard).toEqual(["Exporting rows", "Export finished. Rows: 5"]);
      expect(part(root, "export-status")).toBeNull();
      expect(document.activeElement).toBe(part(root, "export"));
    });

    test("opens a menu of formats, from the keyboard too, and passes axe", async () => {
      const root = await mount({ ...both, defaultSelection: ["alan", "ada"], selectable: true });
      const button = part(root, "export")!;
      expect(button.getAttribute("aria-haspopup")).toBe("menu");
      button.focus();
      await userEvent.keyboard("{ArrowDown}");
      await expect.poll(exportGroups).toEqual([
        ["All rows", "CSV", "Excel"],
        ["Selected rows (2)", "CSV", "Excel"],
      ]);
      await expect.poll(() => document.activeElement).toBe(formatItems()[0]);
      await expectNoAxeViolations();
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
      expect(await csvLines(await saves.last())).toEqual([
        "Name,Role,Age",
        "Ada Lovelace,Engineer,36",
        "Alan Turing,Researcher,41",
      ]);
      await expect.poll(() => document.activeElement).toBe(button);
    });

    test("exports the shown columns as they are sorted, moved and filtered", async () => {
      const root = await mount({
        ...csv,
        filters: [{ key: "age", operator: "at-least", values: ["41"] }],
        hiddenColumns: ["role"],
        columnOrder: ["age", "role", "name"],
      });
      await userEvent.click(header(root, "Age").querySelector("button")!);
      await userEvent.click(part(root, "export")!);
      expect(await csvLines(await saves.last())).toEqual([
        "Age,Name",
        "41,Alan Turing",
        "72,Edsger Dijkstra",
        "85,Grace Hopper",
        "101,Katherine Johnson",
      ]);
    });

    test("exports as many selected rows as the bar counts, also those a filter hides", async () => {
      const root = await mount({
        ...csv,
        selectable: true,
        defaultSelection: ["ada", "grace"],
        filters: [{ key: "name", operator: "contains", values: ["Grace"] }],
      });
      await openExport(root);
      expect(exportGroups()).toEqual([
        ["All rows", "CSV"],
        ["Selected rows (2)", "CSV"],
      ]);
      await userEvent.click(formatItems()[1]!);
      expect(await csvLines(await saves.last())).toEqual([
        "Name,Role,Age",
        "Ada Lovelace,Engineer,36",
        "Grace Hopper,Admiral,85",
      ]);
      await settle();
      await openExport(root);
      await userEvent.click(formatItems()[0]!);
      expect(await csvLines(await saves.last(2))).toEqual([
        "Name,Role,Age",
        "Grace Hopper,Admiral,85",
      ]);
    });

    test("writes groups and closed nested rows as an outline in Excel", async () => {
      const root = await mount({ ...both, nested: true });
      await openExport(root);
      await userEvent.click(formatItems()[1]!);
      const file = await saves.last();
      expect(file.name).toBe("Team members.xlsx");
      expect(await sheetRows(file)).toEqual([
        [0, "Name", "Role", "Age"],
        [0, "Ada", "Lead", "50"],
        [1, "Grace", "Manager", "45"],
        [2, "Alan", "Engineer", "30"],
        [1, "Bea", "Engineer", "28"],
        [0, "Edsger", "Lead", "60"],
      ]);
      const grouped = await mount({
        exportFormats: ["xlsx"],
        groupBy: "role",
        people: dataTableFixture.nested[0]!.reports!,
      });
      await userEvent.click(part(grouped, "export")!);
      expect(await sheetRows(await saves.last(2))).toEqual([
        [0, "Name", "Role", "Age"],
        [0, "Manager"],
        [1, "Grace", "Manager", "45"],
        [0, "Engineer"],
        [1, "Bea", "Engineer", "28"],
      ]);
    });

    test("writes a day as a date and leaves out a column without an export value", async () => {
      const columns: DataTableColumn<Person>[] = [
        { key: "name", header: "Name", exportValue: ({ id }) => id },
        { key: "joined", header: "Joined", type: "date", value: () => "2026-03-01T00:00:00Z" },
        { key: "age", header: "Age", exportValue: false },
      ];
      const root = await mount({
        ...both,
        columns,
        people: dataTableFixture.people.slice(0, 1),
      });
      await openExport(root);
      await userEvent.click(formatItems()[0]!);
      expect(await csvLines(await saves.last())).toEqual(["Name,Joined", "ada,2026-03-01"]);
      await settle();
      await openExport(root);
      await userEvent.click(formatItems()[1]!);
      expect(await sheetRows(await saves.last(2))).toEqual([
        [0, "Name", "Joined"],
        [0, "ada", "46082"],
      ]);
    });

    test("writes nothing when the app takes the export over", async () => {
      const onExport = vi.fn((_: ExportRequest, details: ChangeDetails) => details.cancel());
      const root = await mount({
        ...csv,
        onExport,
        manual: true,
        rowCount: 40,
        selectable: true,
        selectAllRows: true,
        defaultAllRowsSelected: true,
        filters: [{ key: "age", operator: "at-least", values: ["1"] }],
      });
      await openExport(root);
      expect(exportGroups()[1]).toEqual(["Selected rows (40)", "CSV"]);
      await userEvent.click(formatItems()[1]!);
      await settle();
      expect(onExport.mock.calls[0]![0]).toEqual({
        format: "csv",
        rows: "all",
        name: "Team members",
        columns: ["name", "role", "age"],
        sorts: [],
        filters: [{ key: "age", operator: "at-least", values: ["1"] }],
        groupBy: null,
        selection: [],
      });
      expect(onExport.mock.calls[0]![1]).toMatchObject({ reason: "export-press", source: "mouse" });
      expect(statusText(root)).toBe("");
      expect(part(root, "export")!.hasAttribute("data-loading")).toBe(false);
      expect(saves.saved).toEqual([]);
    });

    test("shows how far a manual table is, and cancels without losing the focus", async () => {
      let signal: AbortSignal | undefined;
      const root = await mount({
        ...csv,
        manual: true,
        rowCount: 900,
        exportRows: async function* (_, given) {
          signal = given;
          yield dataTableFixture.people;
          await new Promise(() => {});
        },
      });
      const heard = said(root);
      await userEvent.click(part(root, "export")!);
      await expect
        .poll(() => part(root, "export-status")?.querySelector("span")!.textContent)
        .toBe("5 of 900 rows");
      expect(part(root, "export")!.ariaDisabled).toBe("true");
      await expectNoAxeViolations();
      await userEvent.click(part(root, "export-cancel")!);
      await settle();
      expect(signal!.aborted).toBe(true);
      expect(part(root, "export-status")).toBeNull();
      expect(document.activeElement).toBe(part(root, "export"));
      expect(heard).toEqual(["Exporting rows", "Export canceled"]);
      expect(saves.saved).toEqual([]);
    });

    test("says that the rows could not be read, and tries again", async () => {
      const report = vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
      const exportRows = vi
        .fn<ExportRowsOf<Person>>()
        .mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValue(dataTableFixture.people.slice(0, 1));
      const root = await mount({ ...csv, manual: true, rowCount: 1, exportRows });
      await userEvent.click(part(root, "export")!);
      const failed = "The rows could not be exported.";
      await expect.poll(() => statusText(root)).toBe(failed);
      expect(part(root, "export-status")!.querySelector("span")!.textContent).toBe(failed);
      expect(report.mock.calls).toEqual([[new Error("offline")]]);
      await expectNoAxeViolations();
      await userEvent.click(noticeButton(root, "Try again"));
      expect(await csvLines(await saves.last())).toEqual([
        "Name,Role,Age",
        "Ada Lovelace,Engineer,36",
      ]);
      await expect.poll(() => statusText(root)).toBe("Export finished. Rows: 1");
      expect(part(root, "export-status")).toBeNull();
      expect(document.activeElement).toBe(part(root, "export"));
    });

    test("writes nothing over the limit, and says both numbers until it is dismissed", async () => {
      const root = await mount({ ...csv, exportLimit: 4 });
      await userEvent.click(part(root, "export")!);
      const text =
        "There are 5 rows, and an export can hold 4. Filter the rows, then export again.";
      await expect.poll(() => statusText(root)).toBe(text);
      expect(noticeButton(root, "Try again")).toBeUndefined();
      await userEvent.click(noticeButton(root, "Dismiss"));
      await settle();
      expect(part(root, "export-status")).toBeNull();
      expect(document.activeElement).toBe(part(root, "export"));
      expect(saves.saved).toEqual([]);
    });
  });

  describe.runIf(scripted)("DataTable on a phone", () => {
    const columns = phoneColumns;

    test("folds the other columns into a row under each record, and fits", async () => {
      const root = await mount({ columns }, phone);
      expect(isNarrow(root)).toBe(true);
      expect(headers(root)).toEqual(["Name", "Age"]);
      expect(records(root)).toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing"]);
      const [first, ...others] = foldedRows(root);
      expect(others).toHaveLength(2);
      expect(fieldsOf(first!)).toEqual([
        ["Role", "Engineer"],
        ["Reference", "ada"],
      ]);
      expect(first!.cells).toHaveLength(1);
      expect(first!.cells[0]!.colSpan).toBe(2);
      expect(first!.querySelector("dl")!.className).toBe(
        "culmen-description-list culmen-data-table__fields",
      );
      expect(scrollsSideways(root)).toBe(false);
    });

    test.each(["light", "dark"])("passes axe with folded rows in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      const root = await mount(
        { columns, selectable: true, defaultSelection: ["ada"], columnChoice: true },
        phone,
      );
      expect(foldedRows(root)).toHaveLength(3);
      await expectNoAxeViolations();
    });

    test("without an essential column, watches nothing and folds nothing", async () => {
      const Observer = ResizeObserver;
      const watched: Element[] = [];
      vi.stubGlobal(
        "ResizeObserver",
        class extends Observer {
          override observe(target: Element, options?: ResizeObserverOptions) {
            watched.push(target);
            super.observe(target, options);
          }
        },
      );
      onTestFinished(() => void vi.unstubAllGlobals());
      const root = await mount({}, phone);
      expect(watched).not.toContain(root);
      expect(isNarrow(root)).toBe(false);
      expect(foldedRows(root)).toEqual([]);
      const essential = await mount({ columns }, phone);
      expect(watched).toContain(essential);
    });

    test("keeps every column in a table that is wide enough", async () => {
      const root = await mount({ columns }, "inline-size: 48rem");
      expect(isNarrow(root)).toBe(false);
      expect(headers(root)).toEqual(["Name", "Role", "Age", "Reference"]);
      expect(sortField(root)).toBe(null);
      root.style.setProperty("--culmen-data-table-breakpoint", "50rem");
      root.parentElement!.style.inlineSize = "47rem";
      await expect.poll(() => isNarrow(root)).toBe(true);
    });

    test("selects a record with its folded row, and counts it once", async () => {
      const root = await mount({ columns, selectable: true }, phone);
      const [all, first] = root.querySelectorAll<HTMLInputElement>(".culmen-data-table__select");
      expect(root.querySelectorAll(".culmen-data-table__select")).toHaveLength(4);
      expect(foldedRows(root)[0]!.cells[0]!.colSpan).toBe(3);
      await userEvent.click(first!);
      await settle();
      expect(all!.indeterminate).toBe(true);
      expect(foldedRows(root).map((row) => row.hasAttribute("data-selected"))).toEqual([
        true,
        false,
        false,
      ]);
      await userEvent.click(all!);
      await settle();
      expect(part(root, "count")!.textContent).toBe("3 of 5 rows selected");
      expect(all!.indeterminate).toBe(false);
      expect(root.querySelectorAll("[aria-rowcount], [aria-rowindex]")).toHaveLength(0);
      const [name] = root.querySelectorAll("tbody td:nth-child(2)");
      expect(textStart(root.querySelector("dt")!)).toBeCloseTo(textStart(name!), 0);
    });

    test("puts a row's detail after its folded row", async () => {
      const root = await mount({ columns, expandable: true, selectable: true }, phone);
      const button = root.querySelector<HTMLButtonElement>(".culmen-data-table__expand")!;
      await userEvent.click(button);
      await settle();
      const detail = document.getElementById(button.getAttribute("aria-controls")!)!;
      expect(detail.previousElementSibling).toBe(foldedRows(root)[0]);
      expect(detail.querySelector("td")!.colSpan).toBe(4);
      expect(scrollsSideways(root)).toBe(false);
      await expectNoAxeViolations();
    });

    test("indents the folded fields of three levels with their rows", async () => {
      const root = await mount({ columns, nested: true, selectable: true }, phone);
      await openAll(root, "Ada", "Grace");
      const lefts = (selector: string) =>
        [...root.querySelectorAll(selector)].map((element) =>
          Math.round(element.getBoundingClientRect().left),
        );
      const starts = lefts(".culmen-data-table__branch-content");
      expect(starts).toHaveLength(5);
      expect(new Set(starts).size).toBe(3);
      expect(lefts("dl > :first-child > dt")).toEqual(starts);
      expect(scrollsSideways(root)).toBe(false);
      await expectNoAxeViolations();
    });

    test("groups span only the columns that stay", async () => {
      const root = await mount({ columns, groupBy: "role" }, phone);
      const group = root.querySelector<HTMLTableCellElement>('th[scope="rowgroup"]')!;
      expect(group.colSpan).toBe(2);
      expect(group.textContent).toBe("Engineer1");
    });

    test("empty and placeholder rows span only the columns that stay", async () => {
      const empty = await mount({ columns, people: [] }, phone);
      expect(part(empty, "empty")!.getAttribute("colspan")).toBe("2");
      const loading = await mount({ columns, people: [], loading: true }, phone);
      expect(part(loading, "skeleton-row")!.children).toHaveLength(2);
      expect(foldedRows(loading)).toEqual([]);
    });

    test("totals a column that stays in its place", async () => {
      const root = await mount({ columns, totals: true, selectable: true }, phone);
      expect([...root.querySelectorAll("tfoot tr")].map((row) => row.textContent)).toEqual([
        "Total335",
      ]);
    });

    test("totals the columns that fold in a row of their own", async () => {
      const essential = columns.map((column) => ({ ...column, essential: column.key === "role" }));
      const root = await mount({ columns: essential, totals: true, selectable: true }, phone);
      const [row, folded, ...others] = root.querySelectorAll<HTMLTableRowElement>("tfoot tr");
      expect(others).toEqual([]);
      expect(row!.textContent).toBe("Total");
      expect(row!.cells[0]!.colSpan).toBe(3);
      expect(fieldsOf(folded!)).toEqual([["Age", "335"]]);
      expect(folded!.cells[0]!.colSpan).toBe(3);
      await expectNoAxeViolations();
    });

    test("sorts by a folded column from a field in the toolbar", async () => {
      const onSortChange = vi.fn();
      const defaultSort = { key: "age", direction: "descending" } as const;
      const root = await mount({ columns, defaultSort, onSortChange }, phone);
      const field = sortField(root)!;
      expect(part(root, "sort-by")!.firstChild!.textContent).toBe("Sort by");
      expect([...field.options].map((option) => option.textContent)).toEqual([
        "None",
        "Name, ascending",
        "Name, descending",
        "Role, ascending",
        "Role, descending",
        "Age, ascending",
        "Age, descending",
      ]);
      expect(field.selectedOptions[0]!.textContent).toBe("Age, descending");
      await userEvent.selectOptions(field, "Role, ascending");
      await settle();
      expect(records(root)).toEqual(["Grace Hopper", "Ada Lovelace", "Katherine Johnson"]);
      expect(onSortChange.mock.lastCall![0]).toEqual({ key: "role", direction: "ascending" });
      expect(onSortChange.mock.lastCall![1].reason).toBe("item-press");
      expect(statusText(root)).toBe("Sorted by Role, ascending");
      await userEvent.click(tool(root, "Name", "sort"));
      await settle();
      expect(field.selectedOptions[0]!.textContent).toBe("Name, ascending");
      await userEvent.selectOptions(field, "None");
      await settle();
      expect(records(root)).toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing"]);
    });

    test("the Sort by field shows a sort that the app refuses to change", async () => {
      const root = await mount(
        {
          columns,
          onSortChange: (_: DataTableSort | null, details: ChangeDetails) => details.cancel(),
        },
        phone,
      );
      await userEvent.selectOptions(sortField(root)!, "Role, ascending");
      await settle();
      expect(sortField(root)!.selectedOptions[0]!.textContent).toBe("None");
    });

    test("offers no Sort by field when every sortable column stays", async () => {
      const fixed = columns.map((column) =>
        column.key === "role" ? { ...column, sortable: false } : column,
      );
      const root = await mount({ columns: fixed }, phone);
      expect(foldedRows(root)).toHaveLength(3);
      expect(part(root, "toolbar")).toBe(null);
    });

    test("hides a folded column from the column menu", async () => {
      const root = await mount({ columns, columnChoice: true }, phone);
      await userEvent.click(part(root, "columns")!);
      await expect.poll(columnItems).toEqual(["Name", "Role", "Age", "Reference"]);
      await userEvent.click(
        [...document.querySelectorAll('[role="menuitemcheckbox"]')].find(
          (item) => item.textContent === "Role",
        )!,
      );
      await settle();
      expect(fieldsOf(foldedRows(root)[0]!)).toEqual([["Reference", "ada"]]);
      expect(sortField(root)).toBe(null);
      expect(headers(root)).toEqual(["Name", "Age"]);
    });

    test("a column moved to the first place stays, and the one it replaces folds", async () => {
      const onColumnOrderChange = vi.fn();
      const root = await mount({ columns, columnMove: true, onColumnOrderChange }, phone);
      expect(tool(root, "Name", "column-options")).toBe(null);
      await userEvent.click(tool(root, "Age", "column-options"));
      await expect.poll(() => menuItem("Move left")).toBeDefined();
      expect(menuItem("Move right")!.getAttribute("aria-disabled")).toBe("true");
      await userEvent.click(menuItem("Move left")!);
      await settle();
      expect(onColumnOrderChange.mock.lastCall![0]).toEqual(["age", "name", "role", "id"]);
      expect(headers(root)).toEqual(["Age"]);
      expect(records(root)).toEqual(["36", "85", "41"]);
      expect(fieldsOf(foldedRows(root)[0]!)).toEqual([
        ["Name", "Ada Lovelace"],
        ["Role", "Engineer"],
        ["Reference", "ada"],
      ]);
      expect(statusText(root)).toBe("Age moved to column 1 of 4");
      await expect.poll(() => document.activeElement).toBe(tool(root, "Age", "column-options"));
    });

    test("moves the only column that stays among all the shown ones", async () => {
      const essential = columns.map((column) => ({ ...column, essential: column.key === "name" }));
      const onColumnOrderChange = vi.fn();
      const root = await mount(
        { columns: essential, columnMove: true, onColumnOrderChange },
        phone,
      );
      await choose(root, "Name", "Move right");
      expect(onColumnOrderChange.mock.lastCall![0]).toEqual(["role", "name", "age", "id"]);
      expect(headers(root)).toEqual(["Role", "Name"]);
      expect(statusText(root)).toBe("Name moved to column 2 of 4");
      await choose(root, "Name", "Move left");
      expect(headers(root)).toEqual(["Name"]);
    });

    test("offers no options button when the only column that stays could only fold", async () => {
      const root = await mount({ columns, columnMove: true, defaultHiddenColumns: ["age"] }, phone);
      expect(headers(root)).toEqual(["Name"]);
      expect(part(root, "column-options")).toBe(null);
    });

    test("does not drop a header where it would fold", async () => {
      const onColumnOrderChange = vi.fn();
      const root = await mount({ columns, columnMove: true, onColumnOrderChange }, phone);
      await dragOnto(header(root, "Name"), header(root, "Age"), 4);
      expect(onColumnOrderChange).not.toHaveBeenCalled();
      expect(headers(root)).toEqual(["Name", "Age"]);
    });

    test("drags a header among the columns that stay", async () => {
      const essential = columns.map((column) => ({ ...column, essential: column.key !== "role" }));
      const onColumnOrderChange = vi.fn();
      const root = await mount(
        { columns: essential, columnMove: true, onColumnOrderChange },
        phone,
      );
      expect(headers(root)).toEqual(["Name", "Age", "Reference"]);
      await dragOnto(header(root, "Reference"), header(root, "Age"), 4);
      expect(onColumnOrderChange.mock.lastCall![0]).toEqual(["name", "role", "id", "age"]);
      expect(headers(root)).toEqual(["Name", "Reference", "Age"]);
    });

    test("gives no widths and no edges while columns are folded", async () => {
      const root = await mount({ columns, columnResize: true }, phone);
      expect(root.querySelector("colgroup")).toBe(null);
      expect(part(root, "resize")).toBe(null);
      expect(part(root, "column-options")).toBe(null);
      expect(part(root, "table")!.hasAttribute("data-resizable")).toBe(false);
      await resizeTo(root, "48rem");
      expect(root.querySelectorAll("col")).toHaveLength(4);
      expect(root.querySelectorAll(".culmen-data-table__resize")).toHaveLength(4);
    });

    test("exports every shown column, also the folded ones", async () => {
      const onExport = vi.fn((_: ExportRequest, details: ChangeDetails) => details.cancel());
      const root = await mount({ columns, exportFormats: ["csv"], onExport }, phone);
      await userEvent.click(part(root, "export")!);
      await expect.poll(() => onExport.mock.calls).toHaveLength(1);
      expect(onExport.mock.lastCall![0].columns).toEqual(["name", "role", "age", "id"]);
    });

    test("breaks a long word instead of scrolling sideways", async () => {
      const long = `${"a".repeat(40)}@${"b".repeat(27)}.com`;
      const people = [{ id: long, name: long, role: long, age: 36 }];
      const root = await mount({ columns, people, selectable: true, columnChoice: true }, phone);
      expect(scrollsSideways(root)).toBe(false);
      const edge = right(part(root, "scroll")!);
      for (const text of root.querySelectorAll("dd, dt"))
        expect(right(text)).toBeLessThanOrEqual(edge);
    });

    test("keeps a value on one line also where its column folds", async () => {
      const nowrap = columns.map((column) =>
        column.key === "role" ? { ...column, nowrap: true } : column,
      );
      const role = "Principal engineer of the flight planning and research team";
      const people = [{ id: "a", name: "Ada Lovelace", role, age: 36 }];
      const root = await mount({ columns: nowrap, people, selectable: true }, "inline-size: 320px");
      const [value, other] = foldedRows(root)[0]!.querySelectorAll("dd");
      expect(value!.parentElement!.hasAttribute("data-nowrap")).toBe(true);
      expect(other!.parentElement!.hasAttribute("data-nowrap")).toBe(false);
      expect(getComputedStyle(value!).whiteSpace).toBe("nowrap");
      const host = root.parentElement!;
      expect(host.scrollWidth).toBe(host.clientWidth);
      expect(scrollsSideways(root)).toBe(true);
    });

    test.each(["display: flex", "display: inline-block", "display: grid; justify-content: start"])(
      "unfolds again when a parent with %s grows",
      async (display) => {
        const { innerWidth, innerHeight } = window;
        onTestFinished(() => page.viewport(innerWidth, innerHeight));
        await page.viewport(1024, innerHeight);
        const outer = document.body.appendChild(document.createElement("div"));
        onTestFinished(() => outer.remove());
        const root = await mount({ columns }, `${display}; inline-size: 48rem`);
        outer.append(root.parentElement!);
        expect(isNarrow(root)).toBe(false);
        await resizeTo(root, "22rem");
        await resizeTo(root, "48rem");
        expect(headers(root)).toEqual(["Name", "Role", "Age", "Reference"]);
        expect(root.offsetWidth).toBe(root.parentElement!.offsetWidth);
      },
    );

    test("settles in a parent as wide as its content", async () => {
      const wide = [
        { key: "id", header: "Id", essential: true },
        { key: "role", header: "Note" },
      ];
      const people = [{ id: "a", name: "Ada", role: "n".repeat(65), age: 36 }];
      const changes: boolean[] = [];
      const seen = new MutationObserver((mutations) => {
        for (const { target } of mutations) changes.push(isNarrow(target as HTMLElement));
      });
      seen.observe(document.body, { subtree: true, attributeFilter: ["data-narrow"] });
      onTestFinished(() => seen.disconnect());
      await mount({ columns: wide, people }, "inline-size: max-content");
      for (let count = 0; count < 20; count += 1)
        await new Promise((resolve) => requestAnimationFrame(resolve));
      expect(changes.length).toBeLessThanOrEqual(3);
    });

    test("still scrolls when the essential columns are too wide", async () => {
      const wide = columns.map((column) => ({
        ...column,
        header: `${column.header} of the person in the team`,
        essential: true,
        nowrap: true,
      }));
      const people = [{ id: "a", name: "Ada Lovelace", role: "Principal engineer", age: 36 }];
      const root = await mount({ columns: wide, people }, phone);
      expect(foldedRows(root)).toEqual([]);
      expect(scrollsSideways(root)).toBe(true);
      expect(part(root, "scroll")!.tabIndex).toBe(0);
    });

    test("keeps the focus and the element of a control that stays across the breakpoint", async () => {
      const root = await mount(
        { columns, selectable: true, expandable: true },
        "inline-size: 48rem",
      );
      for (const find of [
        () => root.querySelector<HTMLElement>("tbody .culmen-data-table__select")!,
        () => root.querySelector<HTMLElement>(".culmen-data-table__expand")!,
        () => tool(root, "Age", "sort"),
      ]) {
        const control = find();
        control.focus();
        await resizeTo(root, "22rem");
        expect(document.activeElement).toBe(control);
        await resizeTo(root, "48rem");
        expect(document.activeElement).toBe(control);
      }
    });

    test("moves the focus with a control that folds, and back", async () => {
      const root = await mount({ columns, editable: "role" }, "inline-size: 48rem");
      const field = () =>
        root.querySelector<HTMLInputElement>('input[aria-label="Role of Grace Hopper"]')!;
      field().focus();
      await resizeTo(root, "22rem");
      expect(field().closest("dl")).not.toBe(null);
      expect(document.activeElement).toBe(field());
      await resizeTo(root, "48rem");
      expect(field().closest("dl")).toBe(null);
      expect(document.activeElement).toBe(field());
    });

    test("moves the focus from a folded header to the Sort by field, and back", async () => {
      const root = await mount({ columns }, "inline-size: 48rem");
      await userEvent.click(tool(root, "Role", "sort"));
      await resizeTo(root, "22rem");
      expect(document.activeElement).toBe(sortField(root));
      await resizeTo(root, "48rem");
      expect(document.activeElement).toBe(tool(root, "Role", "sort"));
    });

    test("leaves a focus outside the table alone", async () => {
      const root = await mount({ columns }, "inline-size: 48rem");
      const outside = document.body.appendChild(document.createElement("button"));
      outside.focus();
      await resizeTo(root, "22rem");
      expect(document.activeElement).toBe(outside);
    });
  });

  describe("DataTable layout", () => {
    test("meets the 24 by 24 CSS pixel target size", async () => {
      for (const button of (await mount()).querySelectorAll(".culmen-data-table__sort")) {
        const { width, height } = button.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test("draws the row checkboxes at the checkbox size", async () => {
      const root = await mount({ selectable: true });
      for (const box of root.querySelectorAll(".culmen-data-table__select"))
        expect(box.getBoundingClientRect().width).toBeGreaterThanOrEqual(16);
    });

    test.runIf(scripted)("forwards an id and data attributes to the root", async () => {
      const root = await mount({ id: "app-part", "data-testid": "part" });
      expect([root.id, root.dataset["testid"]]).toEqual(["app-part", "part"]);
    });

    test("forwards class to the root", async () => {
      const root = await mount({ class: "app-team" });
      expect(root.classList.contains("culmen-data-table")).toBe(true);
      expect(root.classList.contains("app-team")).toBe(true);
    });
  });
}
