import "@culmen/css/table.css";
import "@culmen/css/skeleton.css";
import "@culmen/css/checkbox.css";
import "@culmen/css/pagination.css";
import "@culmen/css/native-select.css";
import "@culmen/css/data-table.css";
import { dataTableFixture, describeDataTable, type Person } from "@culmen/conformance/data-table";
import { expectNoAxeViolations } from "@culmen/conformance/overlay";
import type { ChangeDetails } from "@culmen/core";
import type { DataTableSort } from "@culmen/core/data-table";
import type { GridFilter } from "@culmen/core/filter";
import {
  Activity,
  startTransition,
  Suspense,
  use,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount as mountIn, mountWith } from "../story-support/mount.tsx";
import { settle } from "../story-support/drawn.ts";
import { DataTable } from "./data-table.tsx";
import type { DataTableProps } from "./types.ts";

const sumOfAges = (people: readonly Person[]) => people.reduce((sum, { age }) => sum + age, 0);
const summed = (columns: DataTableProps<Person>["columns"], totals: boolean | undefined) =>
  totals
    ? columns.map((column) => (column.key === "age" ? { ...column, total: sumOfAges } : column))
    : columns;
const totalled = summed(dataTableFixture.columns, true);

const drawn = (columns: DataTableProps<Person>["columns"], onDraw: (() => void) | undefined) =>
  onDraw
    ? columns.map((column) => ({
        ...column,
        cell: (person: Person) => {
          onDraw();
          return person.name;
        },
      }))
    : columns;

const editing = (columns: DataTableProps<Person>["columns"], key: string | undefined) =>
  columns.map((column) =>
    column.key === key
      ? {
          ...column,
          cell: (person: Person) => (
            <input aria-label={`${column.header} of ${person.name}`} defaultValue={person.role} />
          ),
        }
      : column,
  );

describeDataTable(
  (
    { class: className, people, expandable, nested, totals, columns, onDraw, editable, ...props },
    container,
  ) =>
    mountIn(
      <DataTable
        {...props}
        className={className}
        caption={dataTableFixture.caption}
        data={people ?? (nested ? dataTableFixture.nested : dataTableFixture.people)}
        getSubRows={nested ? (person: Person) => person.reports : undefined}
        columns={drawn(
          editing(summed(columns ?? dataTableFixture.columns, totals), editable),
          onDraw,
        )}
        getRowId={(person) => person.id}
        defaultPageSize={dataTableFixture.defaultPageSize}
        rowDetail={expandable ? (person) => `${person.name} is ${person.age}` : undefined}
      />,
      container,
    ),
);

let refreshes: (() => void)[] = [];
const flush = () =>
  flushSync(() => {
    for (const refresh of refreshes) refresh();
  });
const createSignal = <T,>(first: T) => {
  let value = first;
  return [
    () => value,
    (next: T | ((last: T) => T)) => {
      value = typeof next === "function" ? (next as (last: T) => T)(value) : next;
      for (const refresh of refreshes) refresh();
    },
  ] as const;
};

const names = (root: HTMLElement) =>
  [...root.querySelectorAll("tbody tr")].map(
    (row) => row.querySelector("td:not(:has(input))")!.textContent,
  );
const sortButton = (root: HTMLElement, text: string) =>
  [...root.querySelectorAll<HTMLElement>(".culmen-data-table__sort")].find(
    (button) => button.textContent === text,
  )!;
const status = (root: HTMLElement) => root.querySelector(".culmen-data-table__status")!.textContent;

const groups = (root: HTMLElement) =>
  [...root.querySelectorAll("tbody")].map((body) => [
    body.querySelector('th[scope="rowgroup"]')?.textContent,
    ...[...body.querySelectorAll("tr:not(.culmen-data-table__group)")].map(
      (row) => row.querySelector("td")!.textContent,
    ),
  ]);
const boxes = (root: HTMLElement) =>
  root.querySelectorAll<HTMLInputElement>("tbody .culmen-data-table__select");

const items = () => [...document.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')];

const toggles = (root: HTMLElement) =>
  root.querySelectorAll<HTMLButtonElement>(".culmen-data-table__expand");
const openDetails = (root: HTMLElement) =>
  [...root.querySelectorAll(".culmen-data-table__detail:not([hidden])")].map(
    (row) => row.textContent,
  );

const footer = (root: HTMLElement) =>
  [...root.querySelectorAll("tfoot tr > *")].map((cell) => cell.textContent);

const offer = (root: HTMLElement) =>
  root.querySelector<HTMLElement>(".culmen-data-table__select-all-rows");
const selectedText = (root: HTMLElement) =>
  root.querySelector(".culmen-data-table__count")!.textContent;
const headerBox = (root: HTMLElement) => root.querySelector<HTMLInputElement>("thead input")!;

describe("DataTable state", () => {
  const disposers: (() => void)[] = [];
  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    refreshes = [];
    document.body.replaceChildren();
  });

  const mount = (props: Partial<DataTableProps<Person>> = {}) => {
    const host = document.body.appendChild(document.createElement("main"));
    const Shown = () => {
      const [, setCount] = useState(0);
      const [refresh] = useState(() => () => setCount((count) => count + 1));
      if (!refreshes.includes(refresh)) refreshes.push(refresh);
      return (
        <DataTable
          caption={dataTableFixture.caption}
          data={dataTableFixture.people}
          columns={dataTableFixture.columns}
          getRowId={(person) => person.id}
          defaultPageSize={dataTableFixture.defaultPageSize}
          {...props}
        />
      );
    };
    disposers.push(mountIn(<Shown />, host));
    return host;
  };

  test("shows a controlled sort and asks for a new one without applying it", async () => {
    const [sort, setSort] = createSignal<DataTableSort | null>({
      key: "age",
      direction: "descending",
    });
    const onSortChange = vi.fn();
    const root = mount({
      get sort() {
        return sort();
      },
      onSortChange,
    });
    expect(names(root)).toEqual(["Katherine Johnson", "Grace Hopper", "Edsger Dijkstra"]);
    await userEvent.click(sortButton(root, "Name"));
    flush();
    expect(onSortChange).toHaveBeenCalledOnce();
    expect(onSortChange).toHaveBeenCalledWith(
      { key: "name", direction: "ascending" },
      expect.anything(),
    );
    expect(names(root)).toEqual(["Katherine Johnson", "Grace Hopper", "Edsger Dijkstra"]);
    expect(status(root)).toBe("Sorted by Name, ascending");
    setSort({ key: "name", direction: "ascending" });
    flush();
    expect(names(root)).toEqual(["Ada Lovelace", "Alan Turing", "Edsger Dijkstra"]);
    expect(sortButton(root, "Name").dataset.direction).toBe("ascending");
    setSort(null);
    flush();
    expect(names(root)).toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing"]);
    expect(onSortChange).toHaveBeenCalledOnce();
  });

  test("pages only when the controlled page changes", async () => {
    const [page, setPage] = createSignal(1);
    const onPageChange = vi.fn();
    const root = mount({
      get page() {
        return page();
      },
      onPageChange,
    });
    await userEvent.click(root.querySelector<HTMLElement>('[data-step="next"]')!);
    flush();
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(2, expect.anything());
    expect(names(root)).toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing"]);
    expect(status(root)).toBe("Page 2 of 2");
    setPage(2);
    flush();
    expect(names(root)).toEqual(["Katherine Johnson", "Edsger Dijkstra"]);
    expect(root.querySelector("[aria-current=page]")!.textContent).toBe("2");
    setPage(1);
    flush();
    expect(names(root)).toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing"]);
    expect(onPageChange).toHaveBeenCalledOnce();
  });

  test("asks for the first page when a sort is requested on a controlled later page", async () => {
    const onPageChange = vi.fn();
    const onSortChange = vi.fn();
    const root = mount({ page: 2, onPageChange, onSortChange });
    await userEvent.click(sortButton(root, "Age"));
    flush();
    expect(onSortChange).toHaveBeenCalledExactlyOnceWith(
      { key: "age", direction: "ascending" },
      expect.anything(),
    );
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(1, expect.anything());
    expect(names(root)).toEqual(["Grace Hopper", "Katherine Johnson"]);
  });

  test("stays on the page while new data keeps most of its rows, and starts over when it does not", () => {
    const { people } = dataTableFixture;
    const edith = { id: "edith", name: "Edith Clarke", role: "Engineer", age: 76 };
    const [data, setData] = createSignal<readonly Person[]>(people);
    const onPageChange = vi.fn();
    const root = mount({
      defaultPage: 2,
      get data() {
        return data();
      },
      onPageChange,
    });
    const shown = names(root);
    setData([...people.map((person) => ({ ...person })), edith]);
    flush();
    expect(names(root)).toEqual([...shown, "Edith Clarke"]);
    expect(onPageChange).not.toHaveBeenCalled();
    setData(
      ["Mary", "Annie", "Radia", "Barbara"].map((name, age) => ({ ...edith, id: name, name, age })),
    );
    flush();
    expect(names(root)).toEqual(["Mary", "Annie", "Radia"]);
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(1, expect.anything());
  });

  test("goes to the page before when the last row of the last page is deleted", () => {
    const { people } = dataTableFixture;
    const added = ["Mary", "Annie"].map((name, age) => ({ id: name, name, role: "Engineer", age }));
    const [data, setData] = createSignal<readonly Person[]>([...people, ...added]);
    const onPageChange = vi.fn();
    const root = mount({
      defaultPage: 3,
      get data() {
        return data();
      },
      onPageChange,
    });
    expect(names(root)).toEqual(["Annie"]);
    setData((rows) => rows.slice(0, -1));
    flush();
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(2, expect.anything());
    expect(names(root)).toHaveLength(3);
  });

  test("returns an uncontrolled table to the first page on a sort or new data", async () => {
    const [people, setPeople] = createSignal<readonly Person[]>(dataTableFixture.people);
    const onPageChange = vi.fn();
    const root = mount({
      defaultPage: 2,
      get data() {
        return people();
      },
      onPageChange,
    });
    await userEvent.click(sortButton(root, "Age"));
    flush();
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(1, expect.anything());
    expect(names(root)).toEqual(["Ada Lovelace", "Alan Turing", "Edsger Dijkstra"]);
    await userEvent.click(root.querySelector<HTMLElement>('[data-step="next"]')!);
    setPeople(dataTableFixture.people.filter(({ id }) => id !== "grace" && id !== "katherine"));
    flush();
    expect(onPageChange).toHaveBeenLastCalledWith(1, expect.anything());
    expect(onPageChange).toHaveBeenCalledTimes(3);
    expect(names(root)).toEqual(["Ada Lovelace", "Alan Turing", "Edsger Dijkstra"]);
  });

  test("starts from defaultPage and defaultSelection", () => {
    const root = mount({ selectable: true, defaultPage: 2, defaultSelection: ["katherine"] });
    expect(names(root)).toEqual(["Katherine Johnson", "Edsger Dijkstra"]);
    expect(root.querySelector("tbody tr")!.hasAttribute("data-selected")).toBe(true);
    expect(root.querySelector(".culmen-data-table__count")!.textContent).toBe(
      "1 of 5 rows selected",
    );
  });

  test("shows a controlled selection and asks for a change without applying it", async () => {
    const [selection, setSelection] = createSignal<readonly string[]>([]);
    const onSelectionChange = vi.fn();
    const root = mount({
      selectable: true,
      get selection() {
        return selection();
      },
      onSelectionChange,
    });
    const first = root.querySelectorAll<HTMLInputElement>("tbody .culmen-data-table__select")[0]!;
    await userEvent.click(first);
    flush();
    expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith(["ada"], expect.anything());
    expect(first.checked).toBe(false);
    setSelection(["ada", "grace"]);
    flush();
    expect(first.checked).toBe(true);
    expect(root.querySelector(".culmen-data-table__count")!.textContent).toBe(
      "2 of 5 rows selected",
    );
    expect(onSelectionChange).toHaveBeenCalledOnce();
  });

  test("controls the page and page size of a manual table", async () => {
    const [page, setPage] = createSignal(2);
    const [pageSize, setPageSize] = createSignal(2);
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();
    const rows = () =>
      dataTableFixture.people.slice((page() - 1) * pageSize(), page() * pageSize());
    const root = mount({
      manual: true,
      rowCount: 5,
      pageSizes: [2, 3],
      get data() {
        return rows();
      },
      get page() {
        return page();
      },
      get pageSize() {
        return pageSize();
      },
      onPageChange,
      onPageSizeChange,
    });
    expect(names(root)).toEqual(["Alan Turing", "Katherine Johnson"]);
    expect(root.querySelectorAll(".culmen-pagination__link")).toHaveLength(3);
    await userEvent.click(root.querySelector<HTMLElement>('[data-step="next"]')!);
    flush();
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(3, expect.anything());
    const select = root.querySelector("select")!;
    await userEvent.selectOptions(select, "3");
    flush();
    expect(onPageSizeChange).toHaveBeenCalledExactlyOnceWith(3, expect.anything());
    expect(select.value).toBe("2");
    setPage(1);
    setPageSize(3);
    flush();
    expect(names(root)).toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing"]);
    expect(select.value).toBe("3");
    expect(onPageChange).toHaveBeenCalledTimes(2);
  });

  test("shows only the rows that match its filters and returns to the first page", () => {
    const [filters, setFilters] = createSignal<readonly GridFilter[]>([]);
    const onPageChange = vi.fn();
    const root = mount({
      defaultPage: 2,
      onPageChange,
      get filters() {
        return filters();
      },
    });
    expect(names(root)).toEqual(["Katherine Johnson", "Edsger Dijkstra"]);
    setFilters([{ key: "age", operator: "at-least", values: ["80"] }]);
    flush();
    expect(names(root)).toEqual(["Grace Hopper", "Katherine Johnson"]);
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(1, expect.anything());
  });

  test("keeps groups in data order, counts them whole and sorts inside them", async () => {
    const people = [
      { id: "1", name: "Cy", role: "Web", age: 1 },
      { id: "2", name: "Bo", role: "App", age: 2 },
      { id: "3", name: "Al", role: "Web", age: 3 },
      { id: "4", name: "Di", role: "", age: 4 },
      { id: "5", name: "Ed", role: "App", age: 5 },
    ];
    const root = mount({ data: people, groupBy: "role" });
    expect(groups(root)).toEqual([
      ["Web2", "Cy", "Al"],
      ["App2", "Bo"],
    ]);
    await userEvent.click(sortButton(root, "Name"));
    flush();
    expect(groups(root)[0]).toEqual(["Web2", "Al", "Cy"]);
    await userEvent.click(root.querySelector<HTMLElement>('[data-step="next"]')!);
    flush();
    expect(groups(root)).toEqual([
      ["App2", "Ed"],
      ["None1", "Di"],
    ]);
    await expectNoAxeViolations();
  });

  test("hides and shows columns from the column menu, but never the last one", async () => {
    const onHiddenColumnsChange = vi.fn();
    const root = mount({
      columnChoice: true,
      defaultHiddenColumns: ["role"],
      columns: [
        { key: "name", header: "Name" },
        { key: "role", header: "Role" },
      ],
      onHiddenColumnsChange,
    });
    const headers = () => [...root.querySelectorAll("thead th")].map((cell) => cell.textContent);
    expect(headers()).toEqual(["Name"]);
    await userEvent.click(root.querySelector<HTMLElement>(".culmen-data-table__columns")!);
    await expect.poll(() => items().length).toBeGreaterThan(0);
    expect(items()[0]!.getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(items()[1]!);
    flush();
    expect(headers()).toEqual(["Name", "Role"]);
    expect(onHiddenColumnsChange).toHaveBeenLastCalledWith([], expect.anything());
    expect(items()[0]!.getAttribute("aria-disabled")).not.toBe("true");
  });

  test("opens the column menu at its first item with a key, and closes it from the button", async () => {
    const root = mount({ columnChoice: true });
    const button = root.querySelector<HTMLElement>(".culmen-data-table__columns")!;
    button.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => items().indexOf(document.activeElement as HTMLElement)).toBe(0);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => document.activeElement).toBe(button);
    await userEvent.click(button);
    await expect.poll(() => button.getAttribute("aria-expanded")).toBe("true");
    await userEvent.click(button);
    await expect.poll(() => button.getAttribute("aria-expanded")).toBe("false");
  });

  test("keeps a controlled page and page size that the handler applies at once", async () => {
    const [page, setPage] = createSignal(1);
    const [pageSize, setPageSize] = createSignal(3);
    const root = mount({
      pageSizes: [2, 3],
      get page() {
        return page();
      },
      get pageSize() {
        return pageSize();
      },
      onPageChange: (next) => {
        setPage(next);
        flush();
      },
      onPageSizeChange: (next) => {
        setPageSize(next);
        flush();
      },
    });
    await userEvent.click(root.querySelector<HTMLElement>('[data-step="next"]')!);
    flush();
    expect(names(root)).toEqual(["Katherine Johnson", "Edsger Dijkstra"]);
    expect(root.querySelector('[aria-current="page"]')!.textContent).toBe("2");
    await userEvent.selectOptions(root.querySelector("select")!, "2");
    flush();
    expect(names(root)).toEqual(["Alan Turing", "Katherine Johnson"]);
    expect(root.querySelector("select")!.value).toBe("2");
  });

  test("leaves the columns, the rows and the announcement alone when a change is refused", async () => {
    const refuse = vi.fn((_value: unknown, details: ChangeDetails) => details.cancel());
    const root = mount({
      columnChoice: true,
      defaultHiddenColumns: ["role"],
      defaultPage: 2,
      pageSizes: [3, 5],
      onHiddenColumnsChange: refuse,
      onSortChange: refuse,
      onPageSizeChange: refuse,
    });
    const before = names(root);
    const headers = () => root.querySelectorAll("thead th").length;
    const shown = headers();
    await userEvent.click(sortButton(root, "Name"));
    await userEvent.selectOptions(root.querySelector("select")!, "5");
    await userEvent.click(root.querySelector<HTMLElement>(".culmen-data-table__columns")!);
    await expect.poll(() => items().length).toBeGreaterThan(0);
    await userEvent.click(items().find((item) => item.getAttribute("aria-checked") === "false")!);
    flush();
    expect(refuse.mock.calls.map(([, details]) => details.reason)).toEqual([
      "sort-press",
      "item-press",
      "item-press",
    ]);
    expect(names(root)).toEqual(before);
    expect(headers()).toBe(shown);
    expect(root.querySelector("select")!.value).toBe("3");
    expect(status(root)).toBe("");
  });

  test("says that a sort, or new data, is what moved the page", async () => {
    const [data, setData] = createSignal<readonly Person[]>(dataTableFixture.people);
    const reasons: string[] = [];
    const root = mount({
      defaultPage: 2,
      get data() {
        return data();
      },
      onPageChange: (page, { reason, source }) => reasons.push(`${page} ${reason} ${source}`),
    });
    await userEvent.click(sortButton(root, "Name"));
    await userEvent.click(root.querySelector<HTMLElement>('[data-step="next"]')!);
    setData(dataTableFixture.people.filter(({ id }) => id !== "grace" && id !== "katherine"));
    flush();
    expect(reasons).toEqual([
      "1 sort-press mouse",
      "2 next-press mouse",
      "1 data-change programmatic",
    ]);
  });

  test("offers actions for the selected rows, says how many a filter hides and clears them", async () => {
    const [filters, setFilters] = createSignal<readonly GridFilter[]>([]);
    const [data, setData] = createSignal<readonly Person[]>(dataTableFixture.people);
    const remove = vi.fn();
    const root = mount({
      selectable: true,
      get data() {
        return data();
      },
      get filters() {
        return filters();
      },
      bulkActions: (ids) => (
        <button type="button" className="remove" onClick={() => remove(ids)}>
          Remove
        </button>
      ),
    });
    const bar = () => root.querySelector<HTMLElement>(".culmen-data-table__bulk");
    const count = () => root.querySelector(".culmen-data-table__bulk-count")!.textContent;
    expect(bar()).toBe(null);
    await userEvent.click(boxes(root)[0]!);
    flush();
    const action = root.querySelector<HTMLElement>(".remove")!;
    await userEvent.click(boxes(root)[1]!);
    flush();
    expect(root.querySelector(".remove")).toBe(action);
    expect(count()).toBe("2 selected");
    expect(status(root)).toBe("2 selected");
    setFilters([{ key: "name", operator: "contains", values: ["ada"] }]);
    flush();
    expect(count()).toBe("2 selected, 1 not shown");
    await userEvent.click(action);
    expect(remove).toHaveBeenCalledExactlyOnceWith(["ada", "grace"]);
    setData(dataTableFixture.people.slice(1));
    setFilters([]);
    flush();
    expect(count()).toBe("1 selected");
    await userEvent.click(root.querySelector<HTMLElement>(".culmen-data-table__bulk-clear")!);
    flush();
    expect(bar()).toBe(null);
    expect(document.activeElement).toBe(root.querySelector("thead input"));
  });

  test("counts every id of a controlled selection when the app filters the rows itself", async () => {
    const [data, setData] = createSignal<readonly Person[]>(dataTableFixture.people);
    const [selection, setSelection] = createSignal<readonly string[]>([]);
    const onSelectionChange = vi.fn((ids: string[]) => void setSelection(ids));
    const root = mount({
      selectable: true,
      get data() {
        return data();
      },
      get selection() {
        return selection();
      },
      onSelectionChange,
      bulkActions: (ids) => <output>{ids.join()}</output>,
    });
    await userEvent.click(boxes(root)[0]!);
    flush();
    await userEvent.click(boxes(root)[1]!);
    flush();
    setData((people) => people.filter(({ id }) => id !== "ada"));
    flush();
    expect(root.querySelector(".culmen-data-table__bulk-count")!.textContent).toBe(
      "2 selected, 1 not shown",
    );
    expect(root.querySelector("output")!.textContent).toBe("ada,grace");
    await userEvent.click(boxes(root)[1]!);
    flush();
    expect(onSelectionChange).toHaveBeenLastCalledWith(
      ["ada", "grace", expect.any(String)],
      expect.anything(),
    );
  });

  test("counts a controlled selection that starts with rows the app has filtered out", () => {
    const root = mount({
      selectable: true,
      data: dataTableFixture.people.filter(({ id }) => id !== "ada"),
      selection: ["ada", "grace"],
      bulkActions: (ids) => <output>{ids.join()}</output>,
    });
    expect(root.querySelector(".culmen-data-table__bulk-count")!.textContent).toBe(
      "2 selected, 1 not shown",
    );
    expect(root.querySelector("output")!.textContent).toBe("ada,grace");
  });

  test("asks for the first page when filters leave a controlled page past the end", () => {
    const [filters, setFilters] = createSignal<readonly GridFilter[]>([]);
    const onPageChange = vi.fn();
    mount({
      page: 2,
      onPageChange,
      get filters() {
        return filters();
      },
    });
    setFilters([{ key: "name", operator: "contains", values: ["a"] }]);
    flush();
    expect(onPageChange).not.toHaveBeenCalled();
    setFilters([{ key: "name", operator: "contains", values: ["ada"] }]);
    flush();
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(1, expect.anything());
  });

  test("moves focus to the header checkbox and forgets the rows when an action removes them", async () => {
    const [data, setData] = createSignal<readonly Person[]>(dataTableFixture.people);
    const onSelectionChange = vi.fn();
    const root = mount({
      selectable: true,
      onSelectionChange,
      get data() {
        return data();
      },
      bulkActions: (ids) => (
        <button
          type="button"
          className="remove"
          onClick={() => setData((people) => people.filter(({ id }) => !ids.includes(id)))}
        >
          Remove
        </button>
      ),
    });
    await userEvent.click(boxes(root)[0]!);
    flush();
    await userEvent.click(root.querySelector<HTMLElement>(".remove")!);
    flush();
    await Promise.resolve();
    expect(document.activeElement).toBe(root.querySelector("thead input"));
    await userEvent.click(boxes(root)[0]!);
    flush();
    expect(status(root)).toBe("1 selected");
    expect(onSelectionChange).toHaveBeenLastCalledWith(["grace"], expect.anything());
  });

  test("keeps the focused row clear of the bar of actions", async () => {
    const root = mount({
      selectable: true,
      defaultPageSize: 60,
      defaultSelection: ["n0"],
      data: Array.from({ length: 60 }, (_, index) => ({
        id: `n${index}`,
        name: `Person ${index}`,
        role: "Engineer",
        age: index,
      })),
      bulkActions: () => <button type="button">Remove</button>,
    });
    const bar = root.querySelector(".culmen-data-table__bulk")!;
    boxes(root)[0]!.focus();
    for (const box of [...boxes(root)].slice(1, 40)) {
      await userEvent.tab();
      expect(document.activeElement).toBe(box);
      expect(box.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        bar.getBoundingClientRect().top,
      );
    }
  });
  test("shows a controlled set of open rows and asks for a change that it can be refused", async () => {
    const [expanded, setExpanded] = createSignal<readonly string[]>(["grace"]);
    const onExpandedChange = vi.fn();
    const root = mount({
      rowDetail: (person) => person.role,
      rowExpandable: (person) => person.id !== "alan",
      get expanded() {
        return expanded();
      },
      onExpandedChange,
    });
    expect(openDetails(root)).toEqual(["Admiral"]);
    expect(toggles(root)).toHaveLength(2);
    await userEvent.click(toggles(root)[0]!);
    flush();
    expect(onExpandedChange).toHaveBeenCalledExactlyOnceWith(["grace", "ada"], expect.anything());
    expect(openDetails(root)).toEqual(["Admiral"]);
    setExpanded(["ada"]);
    flush();
    expect(openDetails(root)).toEqual(["Engineer"]);
    disposers.push(() => root.remove());
    const refused = mount({
      rowDetail: (person) => person.role,
      onExpandedChange: (_, change) => change.cancel(),
    });
    await userEvent.click(toggles(refused)[0]!);
    flush();
    expect(openDetails(refused)).toEqual([]);
    expect(toggles(refused)[0]!.getAttribute("aria-expanded")).toBe("false");
  });

  test("keeps what is typed in an open row when the rows are filtered", async () => {
    const [filters, setFilters] = createSignal<readonly GridFilter[]>([]);
    const root = mount({
      defaultExpanded: ["ada"],
      rowDetail: (person) => <input aria-label={`Note for ${person.name}`} />,
      get filters() {
        return filters();
      },
    });
    const field = root.querySelector<HTMLInputElement>("[aria-label^=Note]")!;
    await userEvent.type(field, "hello");
    setFilters([{ key: "name", operator: "contains", values: ["Ada"] }]);
    flush();
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe("hello");
  });

  test("keeps a row open through groups, sorting, paging and a hidden column", async () => {
    const [hidden, setHidden] = createSignal<readonly string[]>([]);
    const root = mount({
      groupBy: "role",
      defaultExpanded: ["ada"],
      rowDetail: (person) => person.name,
      get hiddenColumns() {
        return hidden();
      },
    });
    const span = () => root.querySelector<HTMLTableCellElement>(".culmen-data-table__detail td")!;
    expect(span().colSpan).toBe(4);
    setHidden(["age"]);
    await userEvent.click(sortButton(root, "Name"));
    flush();
    expect(span().colSpan).toBe(3);
    await userEvent.click(root.querySelector<HTMLElement>('[data-step="next"]')!);
    flush();
    expect(openDetails(root)).toEqual([]);
    await userEvent.click(root.querySelector<HTMLElement>('[data-step="previous"]')!);
    flush();
    expect(openDetails(root)).toEqual(["Ada Lovelace"]);
  });

  test("swaps placeholders for rows and stops saying that it is loading", () => {
    const [loading, setLoading] = createSignal(true);
    const [data, setData] = createSignal<readonly Person[]>([]);
    const root = mount({
      get loading() {
        return loading();
      },
      get data() {
        return data();
      },
    });
    setData(dataTableFixture.people);
    setLoading(false);
    flush();
    expect(names(root)).toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing"]);
    expect(root.querySelector("table")!.hasAttribute("aria-busy")).toBe(false);
    expect(status(root)).toBe("");
  });

  test("totals the rows that pass the filters, and labels a total in the first column", () => {
    const [filters, setFilters] = createSignal<readonly GridFilter[]>([]);
    const [hidden, setHidden] = createSignal<readonly string[]>([]);
    const root = mount({
      columns: totalled,
      get filters() {
        return filters();
      },
      get hiddenColumns() {
        return hidden();
      },
    });
    setFilters([{ key: "age", operator: "at-least", values: ["80"] }]);
    flush();
    expect(footer(root)).toEqual(["Total", "186"]);
    setHidden(["name", "role"]);
    flush();
    expect(footer(root)).toEqual(["Total 186"]);
    setHidden(["age"]);
    flush();
    expect(root.querySelector("tfoot")).toBe(null);
  });

  test("totals a manual table only with what the app gives", () => {
    const total = vi.fn(sumOfAges);
    const columns = dataTableFixture.columns.map((column) =>
      column.key === "age" ? { ...column, total } : column,
    );
    const root = mount({ manual: true, rowCount: 40, columns });
    expect(root.querySelector("tfoot")).toBe(null);
    disposers.push(() => root.remove());
    const supplied = mount({ manual: true, rowCount: 40, columns, totals: { age: "2,410" } });
    expect(footer(supplied)).toEqual(["Total", "2,410"]);
    expect(total).not.toHaveBeenCalled();
  });

  test("selects the rows that pass the filters on every page", async () => {
    const onSelectionChange = vi.fn();
    const root = mount({
      selectable: true,
      selectAllRows: true,
      defaultPageSize: 2,
      filters: [{ key: "age", operator: "at-least", values: ["41"] }],
      defaultSelection: ["ada"],
      onSelectionChange,
    });
    await userEvent.click(headerBox(root));
    flush();
    expect(offer(root)!.textContent).toBe("Select all 4 rows");
    await userEvent.click(offer(root)!);
    flush();
    expect(onSelectionChange.mock.lastCall![0].toSorted()).toEqual([
      "ada",
      "alan",
      "edsger",
      "grace",
      "katherine",
    ]);
    expect(selectedText(root)).toBe("4 of 4 rows selected");
  });

  const server = (props: Partial<DataTableProps<Person>> = {}) => {
    const [page, setPage] = createSignal(1);
    const [filters, setFilters] = createSignal<readonly GridFilter[]>([]);
    const onAllRowsSelectedChange = vi.fn();
    const onSelectionChange = vi.fn();
    const remove = vi.fn();
    const options: Partial<DataTableProps<Person>> = {
      manual: true,
      selectable: true,
      selectAllRows: true,
      rowCount: 40,
      defaultPageSize: 2,
      get data() {
        return dataTableFixture.people.slice((page() - 1) * 2, page() * 2);
      },
      get page() {
        return page();
      },
      get filters() {
        return filters();
      },
      onPageChange: setPage,
      onAllRowsSelectedChange,
      onSelectionChange,
      bulkActions: (ids, allRows) => (
        <button type="button" className="remove" onClick={() => remove(ids, allRows)}>
          Remove
        </button>
      ),
    };
    const root = mount(Object.defineProperties(options, Object.getOwnPropertyDescriptors(props)));
    const selectEveryRow = async () => {
      await userEvent.click(headerBox(root));
      flush();
      await userEvent.click(offer(root)!);
      flush();
    };
    const next = async () => {
      await userEvent.click(root.querySelector<HTMLElement>('[data-step="next"]')!);
      flush();
    };
    const bulk = () => root.querySelector(".culmen-data-table__bulk-count")?.textContent;
    const checked = () => [...boxes(root)].map((box) => box.checked);
    return {
      root,
      setFilters,
      selectEveryRow,
      next,
      bulk,
      checked,
      remove,
      onAllRowsSelectedChange,
      onSelectionChange,
    };
  };

  test("tells a manual table's app that every row is selected, on every page", async () => {
    const table = server();
    await table.selectEveryRow();
    expect(table.onAllRowsSelectedChange).toHaveBeenCalledExactlyOnceWith(true, expect.anything());
    expect(table.bulk()).toBe("40 selected");
    expect(selectedText(table.root)).toBe("40 of 40 rows selected");
    expect(document.activeElement).toBe(table.root.querySelector(".culmen-data-table__bulk-clear"));
    await table.next();
    expect(table.checked()).toEqual([true, true]);
    await userEvent.click(table.root.querySelector<HTMLElement>(".remove")!);
    expect(table.remove).toHaveBeenCalledExactlyOnceWith(["ada", "grace"], true);
    await userEvent.click(table.root.querySelector<HTMLElement>(".culmen-data-table__bulk-clear")!);
    flush();
    expect(table.onAllRowsSelectedChange).toHaveBeenLastCalledWith(false, expect.anything());
    expect(table.bulk()).toBe(undefined);
    expect(table.checked()).toEqual([false, false]);
  });

  test("stops claiming every row once one is unselected", async () => {
    const table = server();
    await table.selectEveryRow();
    await table.next();
    await userEvent.click(boxes(table.root)[0]!);
    flush();
    expect(table.onAllRowsSelectedChange).toHaveBeenLastCalledWith(false, expect.anything());
    expect(table.onSelectionChange).toHaveBeenLastCalledWith(
      ["ada", "grace", "katherine"],
      expect.anything(),
    );
    expect(table.checked()).toEqual([false, true]);
    expect(table.bulk()).toBe("3 selected");
  });

  test("stops claiming every row when the page is unselected or the filters change", async () => {
    const table = server();
    await table.selectEveryRow();
    await userEvent.click(headerBox(table.root));
    flush();
    expect(table.onAllRowsSelectedChange).toHaveBeenLastCalledWith(false, expect.anything());
    expect(table.checked()).toEqual([false, false]);
    await table.selectEveryRow();
    table.setFilters([{ key: "name", operator: "contains", values: ["a"] }]);
    flush();
    expect(table.onAllRowsSelectedChange).toHaveBeenLastCalledWith(false, expect.anything());
    expect(table.bulk()).toBe("2 selected");
  });

  test("keeps the claim of every row when a change to it is refused", async () => {
    const onSelectionChange = vi.fn();
    const table = server({
      defaultAllRowsSelected: true,
      onSelectionChange,
      onAllRowsSelectedChange: (_, details) => details.cancel(),
    });
    await userEvent.click(boxes(table.root)[0]!);
    await userEvent.click(headerBox(table.root));
    await userEvent.click(table.root.querySelector<HTMLElement>(".culmen-data-table__bulk-clear")!);
    flush();
    expect(table.checked()).toEqual([true, true]);
    expect(headerBox(table.root).checked).toBe(true);
    expect(table.bulk()).toBe("40 selected");
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  test("leaves the ids alone while an app holds the claim of every row", async () => {
    const onSelectionChange = vi.fn();
    const table = server({ allRowsSelected: true, onSelectionChange });
    await userEvent.click(boxes(table.root)[0]!);
    flush();
    expect(table.checked()).toEqual([true, true]);
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  test("drops the claim when the app takes ids out of a controlled selection", () => {
    const [selection, setSelection] = createSignal<readonly string[]>(["ada", "grace"]);
    const table = server({
      defaultAllRowsSelected: true,
      get selection() {
        return selection();
      },
    });
    setSelection([]);
    flush();
    expect(table.onAllRowsSelectedChange).toHaveBeenCalledExactlyOnceWith(false, expect.anything());
    expect(table.checked()).toEqual([false, false]);
  });

  test("moves the focus to Clear when the app holds the selection that its button completes", async () => {
    const [selection, setSelection] = createSignal<readonly string[]>([]);
    const root = mount({
      selectable: true,
      selectAllRows: true,
      get selection() {
        return selection();
      },
      onSelectionChange: setSelection,
    });
    await userEvent.click(headerBox(root));
    await userEvent.click(offer(root)!);
    expect(selection()).toHaveLength(5);
    expect(document.activeElement).toBe(root.querySelector(".culmen-data-table__count-clear"));
  });

  test("keeps the page when the app renders again with equal lists or edits a row", () => {
    const onPageChange = vi.fn();
    const [people, setPeople] = createSignal<readonly Person[]>(dataTableFixture.people);
    const root = mount({
      defaultPage: 2,
      onPageChange,
      get data() {
        return people().map((person) => ({ ...person }));
      },
      get filters() {
        return [{ key: "age", operator: "at-least" as const, values: ["1"] }];
      },
    });
    flush();
    setPeople(people().map((person) => ({ ...person, name: `${person.name}!` })));
    flush();
    expect(names(root)).toEqual(["Katherine Johnson!", "Edsger Dijkstra!"]);
    expect(onPageChange).not.toHaveBeenCalled();
  });

  test("keeps the page, the row and the focus of a field while a person types", async () => {
    const [people, setPeople] = createSignal<readonly { name: string }[]>(
      ["Ada", "Grace", "Alan"].map((name) => ({ name })),
    );
    const root = mount({
      defaultPage: 2,
      defaultPageSize: 1,
      getRowId: undefined,
      get data() {
        return people() as readonly Person[];
      },
      get columns() {
        return [
          {
            key: "name",
            header: "Name",
            cell: (person: Person) => (
              <input
                aria-label="Name"
                value={person.name}
                onChange={({ currentTarget: { value } }) =>
                  setPeople((last) =>
                    last.map((entry) => (entry === person ? { name: value } : entry)),
                  )
                }
              />
            ),
          },
        ];
      },
    });
    const input = root.querySelector<HTMLInputElement>("tbody input")!;
    await userEvent.type(input, "xy");
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe("Gracexy");
    expect(people()[1]!.name).toBe("Gracexy");
  });

  test("never draws a row that left with the cells of the new data", () => {
    const [people, setPeople] = createSignal<readonly Person[]>(dataTableFixture.people);
    const root = mount({
      get data() {
        return people();
      },
      get columns() {
        const known = new Map(people().map((person) => [person.id, person.name]));
        return [
          { key: "name", header: "Name", cell: ({ id }: Person) => known.get(id)!.toUpperCase() },
        ];
      },
    });
    setPeople(dataTableFixture.people.slice(1));
    flush();
    expect(names(root)).toEqual(["GRACE HOPPER", "ALAN TURING", "KATHERINE JOHNSON"]);
  });

  test("draws only the row that a person selects", async () => {
    const cell = vi.fn(({ name }: Person) => name);
    const root = mount({ selectable: true, columns: [{ key: "name", header: "Name", cell }] });
    cell.mockClear();
    await userEvent.click(boxes(root)[1]!);
    expect(boxes(root)[1]!.checked).toBe(true);
    const others = cell.mock.calls.filter(([person]) => person !== dataTableFixture.people[1]);
    expect(others).toEqual([]);
  });

  test("fills a column added later", () => {
    const [columns, setColumns] = createSignal<DataTableProps<Person>["columns"]>([
      { key: "name", header: "Name" },
    ]);
    const root = mount({
      get columns() {
        return columns();
      },
    });
    setColumns([...columns(), { key: "role", header: "Role" }]);
    flush();
    expect(root.querySelector("tbody tr")!.textContent).toBe("Ada LovelaceEngineer");
  });
});

const container = () => {
  const main = document.body.appendChild(document.createElement("main"));
  onTestFinished(() => main.remove());
  return main;
};
const rowNames = (root: HTMLElement) =>
  [...root.querySelectorAll("[data-name]")].map((cell) => cell.getAttribute("data-name"));
type Named = { id: string };
const named = (...ids: string[]): Named[] => ids.map((id) => ({ id }));

interface Late extends Named {
  text: Promise<string>;
}

function LateText({ id, text }: Late) {
  return <span data-name={id}>{use(text)}</span>;
}

const lateText = (row: Late) => <LateText {...row} />;

const removeButton = (id: string, remove: (id: string) => void) => (
  <button type="button" data-name={id} onClick={() => remove(id)}>
    Remove
  </button>
);

describe("new rows", () => {
  test("are drawn before the app's effects run", async () => {
    const root = container();
    const seen: unknown[] = [];
    function People() {
      const [rows, setRows] = useState(() => named("Ada", "Alan", "Grace"));
      const remove = (gone: string) => setRows((now) => now.filter(({ id }) => id !== gone));
      useLayoutEffect(() => {
        seen.push([rows.length, ...rowNames(root)]);
      }, [rows]);
      useEffect(() => {
        if (rows.length < 3) root.querySelector<HTMLElement>("[data-name]")!.focus();
      }, [rows]);
      return (
        <DataTable
          caption="People"
          data={rows}
          getRowId={(row) => row.id}
          columns={[{ key: "id", header: "Name", cell: ({ id }) => removeButton(id, remove) }]}
        />
      );
    }
    onTestFinished(mountIn(<People />, root));
    await userEvent.click(root.querySelector("[data-name]")!);
    await expect
      .poll(() => seen)
      .toEqual([
        [3, "Ada", "Alan", "Grace"],
        [2, "Alan", "Grace"],
      ]);
    await expect.poll(() => document.activeElement?.getAttribute("data-name")).toBe("Alan");
  });

  test("that wait for data in a transition leave the old rows on screen", async () => {
    const root = container();
    const slow = Promise.withResolvers<string>();
    const ready = Promise.resolve("ready");
    function People() {
      const [rows, setRows] = useState<Late[]>(() => [{ id: "Ada", text: ready }]);
      const next = () => startTransition(() => setRows([{ id: "Grace", text: slow.promise }]));
      return (
        <>
          <DataTable
            caption="People"
            data={rows}
            columns={[{ key: "id", header: "Name", cell: lateText }]}
          />
          <button type="button" id="next" onClick={next}>
            Next
          </button>
        </>
      );
    }
    onTestFinished(
      mountIn(
        <Suspense fallback={<p>Loading</p>}>
          <People />
        </Suspense>,
        root,
      ),
    );
    await expect.poll(() => rowNames(root)).toEqual(["Ada"]);
    await userEvent.click(root.querySelector("#next")!);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect([rowNames(root), root.textContent!.includes("Loading")]).toEqual([["Ada"], false]);
    slow.resolve("late");
    await expect.poll(() => rowNames(root)).toEqual(["Grace"]);
  });
});

const never = new Promise<never>(() => {});

let shownAgain: PromiseWithResolvers<unknown>;

function Waiting({ on }: { on: Promise<unknown> | null }) {
  if (on) use(on);
  return null;
}

test.each<[string, (isHidden: boolean, table: ReactNode) => ReactNode]>([
  [
    "a Suspense boundary that suspends again",
    (isHidden, table) => (
      <Suspense fallback={<p>Loading</p>}>
        {table}
        <Waiting on={isHidden ? shownAgain.promise : null} />
      </Suspense>
    ),
  ],
  [
    "an Activity",
    (isHidden, table) => <Activity mode={isHidden ? "hidden" : "visible"}>{table}</Activity>,
  ],
])("an export that %s hides is idle when it shows again", async (_, around) => {
  shownAgain = Promise.withResolvers();
  const root = document.body.appendChild(document.createElement("div"));
  const signals: AbortSignal[] = [];
  const exportRows = (_request: unknown, signal: AbortSignal) => {
    signals.push(signal);
    return never;
  };
  const { dispose, set } = mountWith(
    false,
    (isHidden) =>
      around(
        isHidden,
        <DataTable
          caption="People"
          data={[{ id: "Ada" }]}
          columns={[{ key: "id", header: "Name" }]}
          manual
          exportFormats={["csv"]}
          exportRows={exportRows}
        />,
      ),
    root,
  );
  onTestFinished(() => {
    dispose();
    root.remove();
  });
  const button = () => root.querySelector<HTMLButtonElement>(".culmen-data-table__export")!;
  await userEvent.click(button());
  await expect.poll(() => signals.length).toBe(1);
  set(true);
  expect(signals[0]!.aborted).toBe(true);
  set(false);
  shownAgain.resolve(null);
  await expect.poll(() => button().checkVisibility()).toBe(true);
  await expect.poll(() => button().hasAttribute("data-loading")).toBe(false);
  await userEvent.click(button());
  await expect.poll(() => signals.length).toBe(2);
});

test("a column can keep its text on one line, and draw nothing for a value", () => {
  const root = document.body.appendChild(document.createElement("div"));
  root.style.inlineSize = "8rem";
  onTestFinished(
    mountIn(
      <DataTable
        caption="Orders"
        data={[{ id: "ORD 10 48 2026", late: false }]}
        columns={[
          { key: "id", header: "Order number", nowrap: true },
          { key: "late", header: "Late", cell: ({ late }) => (late ? "Late" : null) },
        ]}
      />,
      root,
    ),
  );
  const [id, late] = root.querySelectorAll("td");
  const lines = document.createRange();
  lines.selectNodeContents(id!);
  expect(lines.getClientRects()).toHaveLength(1);
  expect(late!.textContent).toBe("");
});

test("a button in a cell or in the details of a row keeps focus while the row gets new data", async () => {
  const run = { id: "a", step: 1 };
  const stop = vi.fn();
  const place = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(
    [run],
    (runs) => (
      <DataTable
        caption="Runs"
        data={runs}
        getRowId={({ id }) => id}
        columns={[
          { key: "step", header: "Step", cell: ({ step }) => `Step ${step}` },
          {
            key: "id",
            header: "Actions",
            cell: (row) => <button onClick={() => stop(row.id)}>Pause at {row.step}</button>,
          },
        ]}
        defaultExpanded={["a"]}
        rowDetail={(row) => <button onClick={() => stop(row.step)}>Stop at {row.step}</button>}
      />
    ),
    place,
  );
  onTestFinished(() => {
    dispose();
    place.remove();
  });
  const button = (text: string) =>
    [...place.querySelectorAll("button")].find((part) => part.textContent.startsWith(text))!;
  for (const [index, name] of ["Pause", "Stop"].entries()) {
    const pressed = button(name);
    pressed.focus();
    set([{ ...run, step: index + 2 }]);
    expect(document.activeElement).toBe(pressed);
    expect(pressed.textContent).toBe(`${name} at ${index + 2}`);
  }
  expect(place.querySelector("tbody td:nth-child(2)")!.textContent).toBe("Step 3");
  await userEvent.click(button("Stop"));
  expect(stop).toHaveBeenCalledExactlyOnceWith(3);
});

test("a resize leaves the columns of a table in the details of a row alone", async () => {
  const place = document.body.appendChild(document.createElement("div"));
  const inner = [{ key: "name", header: "Name", width: 5 }] as const;
  const { dispose } = mountWith(
    [dataTableFixture.people],
    (people) => (
      <DataTable
        caption="Outer"
        data={people[0]!}
        getRowId={({ id }) => id}
        columns={dataTableFixture.columns}
        columnResize
        defaultExpanded={[people[0]![0]!.id]}
        rowDetail={() => (
          <DataTable
            caption="Inner"
            data={people[0]!}
            getRowId={({ id }) => id}
            columns={inner}
            columnResize
          />
        )}
      />
    ),
    place,
  );
  onTestFinished(() => {
    dispose();
    place.remove();
  });
  const tables = () => [...place.querySelectorAll("table")];
  const widths = () =>
    [...tables()[1]!.querySelectorAll("col")].map(({ style }) => style.inlineSize);
  const before = widths();
  const handle = tables()[0]!.querySelector<HTMLElement>(".culmen-data-table__resize")!;
  const { x, y } = handle.getBoundingClientRect();
  const send = (type: string, clientX: number, target: EventTarget = document) =>
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 7,
        isPrimary: true,
        button: type === "pointermove" ? -1 : 0,
        buttons: type === "pointerup" ? 0 : 1,
        clientX,
        clientY: y,
      }),
    );
  send("pointerdown", x, handle);
  send("pointermove", x + 48);
  await settle();
  expect(tables()[0]!.querySelector("th[data-resizing]")).not.toBeNull();
  expect(widths()).toEqual(before);
  send("pointerup", x + 48);
  await settle();
  expect(widths()).toEqual(before);
});
