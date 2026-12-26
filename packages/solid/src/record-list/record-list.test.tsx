import "@culmen/css/data-grid.css";
import "@culmen/css/data-table.css";
import "@culmen/css/record-list.css";
import { describeRecordList } from "@culmen/conformance/record-list";
import {
  orderColumns,
  orderId,
  orders,
  orderSearchKeys,
  type Order,
} from "@culmen/conformance/samples/record-list";
import { recordView, type RecordView, type SavedRecordView } from "@culmen/core/engines/records";
import { render, type JSX } from "@solidjs/web";
import { createSignal, createStore, flush } from "solid-js";
import { afterEach, expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { DataGrid } from "../data-grid/data-grid.tsx";
import { DataTable } from "../data-table/data-table.tsx";
import { RecordList, type RecordListGridProps, type RecordListTableProps } from "./record-list.tsx";

describeRecordList((props, container) => {
  const { grid } = props;
  const [given, setGiven] = createSignal(props);
  const dispose = render(
    () =>
      grid ? (
        <RecordList {...({ ...given() } as Omit<RecordListGridProps<Order>, "children">)} grid>
          {(bound) => <DataGrid {...bound} />}
        </RecordList>
      ) : (
        <RecordList {...({ ...given() } as Omit<RecordListTableProps<Order>, "children">)}>
          {(bound) => (
            <DataTable
              {...bound}
              columnMove
              pageSizes={[10, 25]}
              selectAllRows={given().selectAllRows ?? bound.selectAllRows}
            />
          )}
        </RecordList>
      ),
    container,
  );
  flush();
  return {
    set: (next) => {
      setGiven((last) => ({ ...last, ...next }));
      flush();
    },
    dispose,
  };
});

const show = (view: () => JSX.Element) => {
  const root = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, root);
  flush();
  onTestFinished(() => {
    dispose();
    root.remove();
  });
  return root;
};

const idsIn = (root: HTMLElement) =>
  [...root.querySelectorAll("tbody tr")].flatMap((row) => row.textContent!.match(/SO-\d+/) ?? []);

afterEach(() => {
  vi.restoreAllMocks();
});

test("a row that leaves a store in place leaves the selection too", async () => {
  const [store, setStore] = createStore({
    rows: orders.slice(0, 3).map((order) => ({ ...order })),
  });
  const onSelectionChange = vi.fn();
  const root = show(() => (
    <RecordList
      label="Orders"
      columns={orderColumns}
      getRowId={orderId}
      rows={store.rows}
      defaultSelection={["SO-4120", "SO-4119"]}
      onSelectionChange={onSelectionChange}
      actions={[{ id: "archive", label: "Archive", run: async () => {} }]}
    >
      {(bound) => <DataTable {...bound} />}
    </RecordList>
  ));
  setStore((draft) => {
    draft.rows.splice(0, 1);
  });
  flush();
  await vi.waitFor(() => expect(onSelectionChange.mock.lastCall?.[0]).toEqual(["SO-4119"]));
  expect(root.querySelector(".culmen-data-table__bulk")!.textContent).toContain("1 selected");
});

test("reads a view, views and a selection in a store without a warning", async () => {
  const warn = vi.spyOn(console, "warn");
  const [store, setStore] = createStore<{
    view: RecordView;
    views: SavedRecordView[];
    selection: string[];
  }>({
    views: [{ id: "all", label: "All", hiddenColumns: ["status"] }],
    view: {
      ...recordView([]),
      filters: [{ key: "total", operator: "at-most", values: ["100"] }],
      columnWidths: { id: 8 },
    },
    selection: ["SO-4120"],
  });
  const root = show(() => (
    <RecordList
      label="Orders"
      columns={orderColumns}
      getRowId={orderId}
      rows={orders}
      views={store.views}
      view={store.view}
      onViewChange={(view) =>
        setStore((draft) => {
          draft.view = view;
        })
      }
      selection={store.selection}
      onSelectionChange={(ids) =>
        setStore((draft) => {
          draft.selection = ids;
        })
      }
      searchKeys={orderSearchKeys}
    >
      {(bound) => <DataTable {...bound} />}
    </RecordList>
  ));
  const search = root.querySelector<HTMLInputElement>('input[type="search"]')!;
  await userEvent.type(search, "carla");
  flush();
  const small = orders.filter(({ customer, total }) => customer === "Carla Ruiz" && total <= 100);
  expect(idsIn(root)).toEqual(small.map(orderId));
  setStore((draft) => {
    draft.view.query = "";
    draft.selection.push("SO-4119");
  });
  flush();
  expect(search.value).toBe("");
  expect(root.querySelectorAll('tbody input[type="checkbox"]:checked')).toHaveLength(2);
  expect(warn.mock.calls.map(([first]) => String(first))).toEqual([]);
});
