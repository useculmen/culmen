import "@culmen/css/data-grid.css";
import { createMemoryRows } from "@culmen/core/engines/grid";
import { clipboardEvent } from "@culmen/conformance/clipboard";
import {
  dataGridColumns,
  describeDataGrid,
  describeSharedGrid,
} from "@culmen/conformance/data-grid";
import { stockColumns } from "@culmen/conformance/samples/shared-grid";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test, vi, type MockInstance } from "vitest";
import { page } from "vitest/browser";
import { DataGrid } from "./data-grid.tsx";

let reports: MockInstance[] = [];

beforeEach(() => {
  reports = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
});

afterEach(() => {
  expect(reports.flatMap((spy) => spy.mock.calls.map(String))).toEqual([]);
  for (const spy of reports) spy.mockRestore();
});

describeDataGrid((props, container) => {
  const [given, setGiven] = createSignal(props);
  const dispose = render(
    () => <DataGrid aria-label="Tasks" columns={dataGridColumns} {...given()} />,
    container,
  );
  flush();
  return {
    dispose,
    setProps: (next) => {
      setGiven((shown) => ({ ...shown, ...next }));
      flush();
    },
  };
});

describeSharedGrid((you, container) => {
  const dispose = render(
    () => (
      <DataGrid aria-label="Stock" source={you.source} columns={stockColumns} people={you.people} />
    ),
    container,
  );
  flush();
  return dispose;
});

const cells = () =>
  [...document.querySelectorAll('[role="gridcell"]')].map(({ textContent }) => textContent);

test("leaves a cell empty when its column draws nothing for the value", async () => {
  const source = createMemoryRows({
    rows: [
      { id: "1", late: false },
      { id: "2", late: true },
    ],
    getRowId: ({ id }) => id,
  });
  const dispose = render(
    () => (
      <DataGrid
        aria-label="Orders"
        source={source}
        columns={[{ key: "late", header: "Late", cell: (value) => (value ? "Late" : null) }]}
      />
    ),
    document.body,
  );
  flush();
  await expect.poll(cells).toEqual(["", "Late"]);
  dispose();
});

test("leaves pasting in a field that a cell draws to the field", async () => {
  const source = createMemoryRows({ rows: [{ id: "1", name: "Ada" }], getRowId: ({ id }) => id });
  const onCellsChange = vi.fn();
  const dispose = render(
    () => (
      <DataGrid
        aria-label="People"
        source={source}
        onCellsChange={onCellsChange}
        columns={[
          {
            key: "name",
            header: "Name",
            editable: true,
            cell: (value) => <input aria-label="Name" value={String(value)} />,
          },
        ]}
      />
    ),
    document.body,
  );
  const field = page.getByRole("textbox", { name: "Name" });
  await expect.element(field).toBeVisible();
  (field.element() as HTMLElement).focus();
  const clipboardData = new DataTransfer();
  clipboardData.setData("text/plain", "Pasted");
  const paste = clipboardEvent("paste", clipboardData);
  field.element().dispatchEvent(paste);
  flush();
  expect(paste.defaultPrevented).toBe(false);
  expect(onCellsChange).not.toHaveBeenCalled();
  dispose();
});
