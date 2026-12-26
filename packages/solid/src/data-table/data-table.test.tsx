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
import { render } from "@solidjs/web";
import { createSignal, createStore, flush, omit, snapshot } from "solid-js";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { DataTable, type DataTableProps } from "./data-table.tsx";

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
            <input aria-label={`${column.header} of ${person.name}`} value={person.role} />
          ),
        }
      : column,
  );

describeDataTable((props, container) => {
  const rest = omit(
    props,
    "people",
    "expandable",
    "nested",
    "totals",
    "columns",
    "onDraw",
    "editable",
  );
  const dispose = render(
    () => (
      <DataTable
        {...rest}
        caption={dataTableFixture.caption}
        data={props.people ?? (props.nested ? dataTableFixture.nested : dataTableFixture.people)}
        columns={drawn(
          editing(summed(props.columns ?? dataTableFixture.columns, props.totals), props.editable),
          props.onDraw,
        )}
        getRowId={(person) => person.id}
        defaultPageSize={dataTableFixture.defaultPageSize}
        {...(props.nested ? { getSubRows: (person: Person) => person.reports } : {})}
        {...(props.expandable
          ? { rowDetail: (person: Person) => `${person.name} is ${person.age}` }
          : {})}
      />
    ),
    container,
  );
  flush();
  return dispose;
});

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
    document.body.replaceChildren();
  });

  const mount = (props: Partial<DataTableProps<Person>> = {}) => {
    const host = document.createElement("main");
    document.body.append(host);
    disposers.push(
      render(
        () => (
          <DataTable
            caption={dataTableFixture.caption}
            data={dataTableFixture.people}
            columns={dataTableFixture.columns}
            getRowId={(person) => person.id}
            defaultPageSize={dataTableFixture.defaultPageSize}
            {...props}
          />
        ),
        host,
      ),
    );
    flush();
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
        <button type="button" class="remove" onClick={() => remove(ids())}>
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
      bulkActions: (ids) => <output>{ids().join()}</output>,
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
      bulkActions: (ids) => <output>{ids().join()}</output>,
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
          class="remove"
          onClick={() => setData((people) => people.filter(({ id }) => !ids().includes(id)))}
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
        <button type="button" class="remove" onClick={() => remove(ids(), allRows())}>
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

  test("follows rows, columns and filters that a store changes in place", () => {
    const [store, setStore] = createStore({
      people: [
        { name: "Ada", role: "Engineer" },
        { name: "Grace", role: "Admiral" },
      ],
      columns: [{ key: "name", header: "Name" }],
      filters: [{ key: "name", operator: "contains" as const, values: ["a"] }],
    });
    const container = document.body.appendChild(document.createElement("div"));
    const dispose = render(
      () => (
        <DataTable
          caption="People"
          data={store.people}
          getRowId={(_, index) => String(index)}
          columns={store.columns}
          filters={store.filters}
        />
      ),
      container,
    );
    const texts = () => {
      flush();
      return [...container.querySelectorAll("tbody tr")].map(({ textContent }) => textContent);
    };
    expect(texts()).toEqual(["Ada", "Grace"]);
    setStore((draft) => {
      draft.people[0]!.name = "Ada King";
      draft.people.push({ name: "Alan", role: "Analyst" });
    });
    expect(texts()).toEqual(["Ada King", "Grace", "Alan"]);
    setStore((draft) => {
      draft.columns.push({ key: "role", header: "Role" });
      draft.filters[0]!.values = ["ada"];
    });
    expect(texts()).toEqual(["Ada KingEngineer"]);
    dispose();
    container.remove();
  });

  test("follows nested rows that a store changes in place", async () => {
    interface Part {
      name: string;
      parts?: Part[];
    }
    const [store, setStore] = createStore<{ parts: Part[] }>({
      parts: [{ name: "Shop", parts: [{ name: "Cart" }] }],
    });
    const container = document.body.appendChild(document.createElement("div"));
    const seen: Part[] = [];
    const dispose = render(
      () => (
        <DataTable
          caption="Parts"
          data={store.parts}
          getSubRows={(part) => part.parts}
          defaultExpanded={["0"]}
          columns={[
            {
              key: "name",
              header: "Name",
              cell: (part) => (
                <button type="button" onClick={() => seen.push(part)}>
                  {part.name}
                </button>
              ),
            },
          ]}
        />
      ),
      container,
    );
    flush();
    const buttons = () => [
      ...container.querySelectorAll<HTMLElement>(".culmen-data-table__branch-content button"),
    ];
    const [, cart] = buttons();
    cart!.focus();
    setStore((draft) => {
      draft.parts[0]!.parts![0]!.name = "Basket";
      draft.parts[0]!.parts!.push({ name: "Search" });
    });
    flush();
    expect(buttons().map(({ textContent }) => textContent)).toEqual(["Shop", "Basket", "Search"]);
    expect(document.activeElement).toBe(cart);
    await userEvent.click(cart!);
    expect(seen[0]!.name).toBe("Basket");
    dispose();
    container.remove();
  });

  test("opens a nested row while a store removes the row before it", () => {
    interface Part {
      name: string;
      parts?: Part[];
    }
    const [store, setStore] = createStore<{ parts: Part[] }>({
      parts: [{ name: "Old" }, { name: "Shop", parts: [{ name: "Cart" }] }],
    });
    const [expanded, setExpanded] = createSignal<readonly string[]>([]);
    const container = document.body.appendChild(document.createElement("div"));
    const dispose = render(
      () => (
        <DataTable
          caption="Parts"
          data={store.parts}
          getRowId={(part) => part.name}
          getSubRows={(part) => part.parts}
          expanded={expanded()}
          columns={[{ key: "name", header: "Name" }]}
        />
      ),
      container,
    );
    flush();
    setStore((draft) => {
      draft.parts.splice(0, 1);
    });
    setExpanded(["Shop"]);
    flush();
    expect(
      [...container.querySelectorAll(".culmen-data-table__branch-content")].map(
        ({ textContent }) => textContent,
      ),
    ).toEqual(["Shop", "Cart"]);
    dispose();
    container.remove();
  });

  test("keeps the page, the row and the focus of a field while a person types into a store", async () => {
    const [store, setStore] = createStore({
      people: ["Ada", "Grace", "Alan"].map((name) => ({ name, role: "" })),
    });
    const field = (person: { name: string; role: string }, key: "name" | "role") => (
      <input
        aria-label={key}
        value={person[key]}
        onInput={({ currentTarget: { value } }) =>
          setStore((draft) => {
            draft.people.find(({ name }) => name === person.name)![key] = value;
          })
        }
      />
    );
    const container = document.body.appendChild(document.createElement("div"));
    const dispose = render(
      () => (
        <DataTable
          caption="People"
          data={store.people}
          getRowId={(_, index) => String(index)}
          columns={[{ key: "name", header: "Name", cell: (person) => field(person, "name") }]}
          filters={[{ key: "name", operator: "contains", values: ["a"] }]}
          pageSize={1}
          defaultPage={2}
          defaultExpanded={["1"]}
          rowDetail={(person) => field(person, "role")}
        />
      ),
      container,
    );
    flush();
    for (const key of ["name", "role"] as const) {
      const input = container.querySelector<HTMLInputElement>(`[aria-label="${key}"]`)!;
      const before = input.value;
      await userEvent.type(input, "xy");
      flush();
      expect(document.activeElement).toBe(input);
      expect(input.value).toBe(`${before}xy`);
      expect(snapshot(store).people[1]![key]).toBe(`${before}xy`);
    }
    dispose();
    container.remove();
  });

  test.each([false, true])(
    "goes to the last page left when rows leave a store, with the page controlled: %s",
    (isControlled) => {
      const [store, setStore] = createStore({
        people: ["Ada", "Grace", "Alan", "Edsger", "Barbara"].map((name) => ({ name })),
      });
      const [page, setPage] = createSignal(4);
      const asked: number[] = [];
      const container = document.body.appendChild(document.createElement("div"));
      const dispose = render(
        () => (
          <DataTable
            caption="People"
            data={store.people}
            getRowId={(_, index) => String(index)}
            columns={[{ key: "name", header: "Name" }]}
            filters={[{ key: "name", operator: "contains", values: ["a"] }]}
            pageSize={1}
            defaultPage={4}
            {...(isControlled ? { page: page() } : {})}
            onPageChange={(next) => {
              asked.push(next);
              setPage(next);
            }}
          />
        ),
        container,
      );
      const shown = () => {
        flush();
        return [
          container.querySelector("tbody")!.textContent,
          container.querySelector("[aria-current=page]")!.textContent,
        ];
      };
      const edit = (change: (people: { name: string }[]) => void) =>
        setStore((draft) => {
          change(draft.people);
        });
      expect(shown()).toEqual(["Barbara", "4"]);
      edit((people) => people.pop());
      expect(shown()).toEqual(["Alan", "3"]);
      edit((people) => (people[2]!.name = "Cy"));
      expect(shown()).toEqual(["Grace", "2"]);
      expect(asked).toEqual([3, 2]);
      edit((people) => people.splice(0));
      flush();
      edit((people) => people.push({ name: "Ada" }));
      expect(shown()).toEqual(["Ada", "1"]);
      expect(asked).toEqual([3, 2, 1]);
      dispose();
      container.remove();
    },
  );

  test("creates its toolbar once and fills a column added later", () => {
    const [columns, setColumns] = createSignal<DataTableProps<Person>["columns"]>([
      { key: "name", header: "Name" },
    ]);
    const created = vi.fn();
    const Tools = () => {
      created();
      return <span>Tools</span>;
    };
    const root = mount({
      get toolbar() {
        return <Tools />;
      },
      get columns() {
        return columns();
      },
    });
    expect(created).toHaveBeenCalledOnce();
    setColumns((shown) => [...shown, { key: "role", header: "Role" }]);
    flush();
    expect(root.querySelector("tbody tr")!.textContent).toBe("Ada LovelaceEngineer");
  });
});

test("a column can keep its text on one line, and draw nothing for a value", () => {
  const container = document.body.appendChild(document.createElement("div"));
  container.style.inlineSize = "8rem";
  const dispose = render(
    () => (
      <DataTable
        caption="Orders"
        data={[{ id: "ORD 10 48 2026", late: false }]}
        columns={[
          { key: "id", header: "Order number", nowrap: true },
          { key: "late", header: "Late", cell: ({ late }) => (late ? "Late" : null) },
        ]}
      />
    ),
    container,
  );
  flush();
  const [id, late] = container.querySelectorAll("td");
  const lines = document.createRange();
  lines.selectNodeContents(id!);
  expect(lines.getClientRects()).toHaveLength(1);
  expect(late!.textContent).toBe("");
  dispose();
  container.remove();
});

test("a button in a cell or in the details of a row keeps focus while the row gets new data", async () => {
  const run = { id: "a", step: 1 };
  const [runs, setRuns] = createSignal([run]);
  const stop = vi.fn();
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <DataTable
        caption="Runs"
        data={runs()}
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
    container,
  );
  onTestFinished(() => {
    dispose();
    container.remove();
  });
  flush();
  const button = (text: string) =>
    [...container.querySelectorAll("button")].find((part) => part.textContent.startsWith(text))!;
  for (const [index, name] of ["Pause", "Stop"].entries()) {
    const pressed = button(name);
    pressed.focus();
    setRuns([{ ...run, step: index + 2 }]);
    flush();
    expect(document.activeElement).toBe(pressed);
    expect(pressed.textContent).toBe(`${name} at ${index + 2}`);
  }
  expect(container.querySelector("tbody td:nth-child(2)")!.textContent).toBe("Step 3");
  await userEvent.click(button("Stop"));
  expect(stop).toHaveBeenCalledExactlyOnceWith(3);
});
