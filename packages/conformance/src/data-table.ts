import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/data-table";
import { propCases, type SpecProps } from "@culmen/core";
import type { FilterRule } from "@culmen/core/filter";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations, settle, shape } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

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
  people?: readonly Person[];
  onSelectionChange?: (ids: string[]) => void;
  pageSizes?: readonly number[];
  expandable?: boolean;
  nested?: boolean;
  defaultSelection?: readonly string[];
  filters?: readonly FilterRule[];
  totals?: boolean;
  onPageSizeChange?: (size: number) => void;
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
const header = (root: HTMLElement, text: string) =>
  [...root.querySelectorAll("th")].find((cell) => cell.textContent === text)!;
const topLevel = (root: Element) => [...root.children].map((child) => child.classList[0]);

export function describeDataTable(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (overrides: Partial<DataTableContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 36rem; background: var(--culmen-color-bg-canvas)";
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

    test("forwards class to the root", async () => {
      const root = await mount({ class: "app-team" });
      expect(root.classList.contains("culmen-data-table")).toBe(true);
      expect(root.classList.contains("app-team")).toBe(true);
    });
  });
}
