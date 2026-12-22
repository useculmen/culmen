import "@culmen/css/data-grid.css";
import { dataGridColumns, describeDataGrid } from "@culmen/conformance/data-grid";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, vi, type MockInstance } from "vitest";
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
