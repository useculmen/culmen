import "@culmen/css/pivot-table.css";
import {
  describePivotTable,
  pivotFields,
  type PivotTableContract,
} from "@culmen/conformance/pivot-table";
import { afterEach, beforeEach, expect, vi, type MockInstance } from "vitest";
import { mountWith } from "../story-support/mount.tsx";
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
  let shown = props;
  const { dispose, set } = mountWith<PivotTableContract>(
    props,
    ({ class: className, ...given }) => (
      <PivotTable aria-label="Sales" fields={pivotFields} {...given} className={className} />
    ),
    container,
  );
  return {
    dispose,
    setProps: (next) => {
      shown = { ...shown, ...next };
      set(shown);
    },
  };
});
