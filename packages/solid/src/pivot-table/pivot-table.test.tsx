import "@culmen/css/pivot-table.css";
import { describePivotTable, pivotFields } from "@culmen/conformance/pivot-table";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, vi, type MockInstance } from "vitest";
import { PivotTable } from "./pivot-table.tsx";

let reports: MockInstance[] = [];

beforeEach(() => {
  reports = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
});

afterEach(() => {
  expect(reports.flatMap((spy) => spy.mock.calls.map(String))).toEqual([]);
  for (const spy of reports) spy.mockRestore();
});

describePivotTable((props, container) => {
  const [given, setGiven] = createSignal(props);
  const dispose = render(
    () => <PivotTable aria-label="Sales" fields={pivotFields} {...given()} />,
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
