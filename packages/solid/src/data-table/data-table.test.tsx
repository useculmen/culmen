import "@culmen/css/table.css";
import "@culmen/css/checkbox.css";
import "@culmen/css/pagination.css";
import "@culmen/css/native-select.css";
import "@culmen/css/data-table.css";
import { dataTableFixture, describeDataTable, type Person } from "@culmen/conformance/data-table";
import type { DataTableSort } from "@culmen/core/data-table";
import { render } from "@solidjs/web";
import { createSignal, flush, omit } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { DataTable, type DataTableProps } from "./data-table.tsx";

describeDataTable((props, container) => {
  const rest = omit(props, "people");
  const dispose = render(
    () => (
      <DataTable
        {...rest}
        caption={dataTableFixture.caption}
        data={props.people ?? dataTableFixture.people}
        columns={dataTableFixture.columns}
        getRowId={(person) => person.id}
        defaultPageSize={dataTableFixture.defaultPageSize}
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
    expect(onSortChange).toHaveBeenCalledWith({ key: "name", direction: "ascending" });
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
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(2);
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
    expect(onSortChange).toHaveBeenCalledExactlyOnceWith({ key: "age", direction: "ascending" });
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(1);
    expect(names(root)).toEqual(["Grace Hopper", "Katherine Johnson"]);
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
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(1);
    expect(names(root)).toEqual(["Ada Lovelace", "Alan Turing", "Edsger Dijkstra"]);
    await userEvent.click(root.querySelector<HTMLElement>('[data-step="next"]')!);
    setPeople([...dataTableFixture.people]);
    flush();
    expect(onPageChange).toHaveBeenLastCalledWith(1);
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
    expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith(["ada"]);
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
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(3);
    const select = root.querySelector("select")!;
    await userEvent.selectOptions(select, "3");
    flush();
    expect(onPageSizeChange).toHaveBeenCalledExactlyOnceWith(3);
    expect(select.value).toBe("2");
    setPage(1);
    setPageSize(3);
    flush();
    expect(names(root)).toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing"]);
    expect(select.value).toBe("3");
    expect(onPageChange).toHaveBeenCalledTimes(2);
  });
});
