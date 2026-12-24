import "@culmen/css/data-grid.css";
import { createMemoryRows } from "@culmen/core/engines/grid";
import { dataGridColumns, describeDataGrid } from "@culmen/conformance/data-grid";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test, vi, type MockInstance } from "vitest";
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
