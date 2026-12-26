import "@culmen/css/data-grid.css";
import "@culmen/css/data-table.css";
import "@culmen/css/record-list.css";
import { describeRecordList, type RecordListContract } from "@culmen/conformance/record-list";
import {
  orderColumns,
  orderId,
  orders,
  orderSource,
  type Order,
} from "@culmen/conformance/samples/record-list";
import type { RowSource } from "@culmen/core/engines/grid";
import type { RecordAction, RecordFailure } from "@culmen/core/engines/records";
import { Activity, useState, type ReactNode } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { DataGrid } from "../data-grid/data-grid.tsx";
import { DataTable } from "../data-table/data-table.tsx";
import { mountWith } from "../story-support/mount.tsx";
import { RecordList } from "./record-list.tsx";
import type { RecordListGridProps, RecordListTableProps } from "./types.ts";

const draw = ({ class: className, grid, selectAllRows, ...props }: RecordListContract) =>
  grid ? (
    <RecordList
      {...(props as Omit<RecordListGridProps<Order>, "children" | "grid">)}
      className={className}
      grid
    >
      {(bound) => <DataGrid {...bound} />}
    </RecordList>
  ) : (
    <RecordList
      {...(props as Omit<RecordListTableProps<Order>, "children" | "grid">)}
      className={className}
    >
      {(bound) => (
        <DataTable
          {...bound}
          columnMove
          pageSizes={[10, 25]}
          selectAllRows={selectAllRows ?? bound.selectAllRows}
        />
      )}
    </RecordList>
  );

describeRecordList((props, container) => {
  let given = props;
  const { set, dispose } = mountWith(given, draw, container);
  return {
    set: (next) => {
      given = { ...given, ...next };
      set(given);
    },
    dispose,
  };
});

const show = <T,>(first: T, view: (given: T) => ReactNode) => {
  const root = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(first, view, root);
  onTestFinished(() => {
    dispose();
    root.remove();
  });
  const button = (text: string) =>
    [...root.querySelectorAll("button")].find((entry) => entry.textContent!.trim() === text)!;
  return { root, set, button };
};

const failsLate = () => {
  const answer = Promise.withResolvers<readonly RecordFailure[] | void>();
  const run = vi.fn<RecordAction["run"]>(() => answer.promise);
  return { answer, run, action: { id: "archive", label: "Archive", run } };
};

test("a run that an Activity hides is canceled, and the list works again when it shows", async () => {
  const { action, run } = failsLate();
  const onSelectionChange = vi.fn();
  const { root, set, button } = show(false, (isHidden) => (
    <Activity mode={isHidden ? "hidden" : "visible"}>
      <RecordList
        label="Orders"
        columns={orderColumns}
        getRowId={orderId}
        rows={orders}
        defaultSelection={["SO-4120", "SO-4119"]}
        onSelectionChange={onSelectionChange}
        actions={[action]}
      >
        {(bound) => <DataTable {...bound} />}
      </RecordList>
    </Activity>
  ));
  await userEvent.click(button("Archive"));
  set(true);
  expect(run.mock.lastCall![1].signal.aborted).toBe(true);
  expect(onSelectionChange).not.toHaveBeenCalled();
  set(false);
  await expect
    .poll(() => root.querySelector(".culmen-record-list__notice")?.textContent)
    .toContain("Archive canceled after 0 of 2");
  expect(button("Cancel")).toBeUndefined();
  await userEvent.click(root.querySelector<HTMLElement>('tbody input[type="checkbox"]')!);
  expect(onSelectionChange.mock.lastCall![0]).toEqual(["SO-4119"]);
  await userEvent.click(button("Archive"));
  expect(run).toHaveBeenCalledTimes(2);
  set(true);
  set(false);
  await expect.poll(() => button("Cancel")).toBeUndefined();
  const count = onSelectionChange.mock.calls.length;
  set(true);
  set(false);
  expect(onSelectionChange).toHaveBeenCalledTimes(count);
});

test("rows that loaded stay when an Activity shows the list again", async () => {
  const from = orderSource();
  let wait = Promise.resolve();
  const query = vi.fn<RowSource<Order>["query"]>(async (wanted, signal) => {
    await wait;
    return from.query(wanted, signal);
  });
  const source: RowSource<Order> = { query };
  const { root, set } = show(false, (isHidden) => (
    <Activity mode={isHidden ? "hidden" : "visible"}>
      <RecordList label="Orders" columns={orderColumns} getRowId={orderId} source={source}>
        {(bound) => <DataTable {...bound} />}
      </RecordList>
    </Activity>
  ));
  const rows = () => root.querySelector("tbody")!.textContent;
  await expect.poll(rows).toContain("SO-4120");
  const later = Promise.withResolvers<void>();
  wait = later.promise;
  set(true);
  set(false);
  expect(query).toHaveBeenCalledTimes(2);
  expect(rows()).toContain("SO-4120");
  later.resolve();
  await expect.poll(rows).toContain("SO-4120");
});

test("a row that the action itself puts back stays selected when it failed", async () => {
  const { answer, action } = failsLate();
  function App() {
    const [rows, setRows] = useState(orders);
    const archive = async () => {
      setRows(orders.slice(1));
      const failures = await answer.promise;
      setRows(orders);
      return failures;
    };
    return (
      <RecordList
        label="Orders"
        columns={orderColumns}
        getRowId={orderId}
        rows={rows}
        defaultSelection={["SO-4120"]}
        actions={[{ ...action, run: archive }]}
      >
        {(bound) => <DataTable {...bound} />}
      </RecordList>
    );
  }
  const { root, button } = show(null, () => <App />);
  await userEvent.click(button("Archive"));
  await expect.poll(() => root.querySelector("tbody")!.textContent).not.toContain("SO-4120");
  answer.resolve([{ id: "SO-4120", message: "Locked" }]);
  await expect.poll(() => root.querySelector(".culmen-record-list__notice")).not.toBeNull();
  expect(root.querySelector(".culmen-data-table__bulk")?.textContent).toContain("1 selected");
});
