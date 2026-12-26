import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createChange } from "./change.ts";
import type { ExportRequest, ExportRow, ExportTable } from "./engines/export/index.ts";
import {
  createExportControl,
  type ExportControlView,
  type ExportSettings,
} from "./export-control.ts";
import { exportMessages } from "./messages/export.ts";
import { translateGroup } from "./translate.ts";

const press = () => createChange("export-press");

const tableOf = (rows: readonly ExportRow[], total: number | null = rows.length): ExportTable => ({
  name: "Orders",
  columns: [{ key: "id", header: "Order" }],
  total,
  pages: async function* () {
    yield rows;
  },
});

const saved: string[] = [];

beforeEach(() => {
  saved.length = 0;
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function click(
    this: HTMLAnchorElement,
  ) {
    saved.push(this.download);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

const setUp = (settings: Partial<ExportSettings> = {}) => {
  const said: string[] = [];
  const views: ExportControlView[] = [];
  const control = createExportControl(
    () => ({
      t: translateGroup(exportMessages),
      request: (format, rows): ExportRequest => ({
        format,
        rows,
        name: "Orders",
        columns: ["id"],
        sorts: [],
        filters: [],
        groupBy: null,
        selection: [],
      }),
      table: () => tableOf([{ cells: ["A-1"] }]),
      say: (text) => said.push(text),
      ...settings,
    }),
    (view) => views.push(view),
  );
  return { control, said, views };
};

test("runs one export at a time and shows no progress for a short one", async () => {
  await Promise.all([import("./engines/export/index.ts"), import("./engines/export/csv.ts")]);
  const { control, said, views } = setUp();
  control.start("csv", "all", press());
  control.start("csv", "all", press());
  await expect.poll(() => said).toEqual(["Exporting rows", "Export finished. Rows: 1"]);
  expect(saved).toEqual(["Orders.csv"]);
  expect(views.every(({ notice }) => notice === null)).toBe(true);
});

test("writes nothing when it is canceled or gone before the table is ready", async () => {
  const { promise, resolve } = Promise.withResolvers<ExportTable>();
  const { control, said, views } = setUp({ table: () => promise });
  control.start("csv", "all", press());
  control.cancel();
  control.start("csv", "all", press());
  control.stop();
  resolve(tableOf([]));
  await new Promise((done) => setTimeout(done, 500));
  expect(said).toEqual(["Exporting rows", "Export canceled", "Exporting rows"]);
  expect(views.at(-1)).toEqual({ isRunning: false, notice: null });
  expect(saved).toEqual([]);
  control.start("csv", "all", press());
  await expect.poll(() => saved).toEqual(["Orders.csv"]);
});

test("offers to try again when the table cannot be made", async () => {
  const report = vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
  const cause = new Error("no rows");
  const table = vi
    .fn<ExportSettings["table"]>()
    .mockImplementationOnce(() => {
      throw cause;
    })
    .mockReturnValue(tableOf([]));
  const { control, views } = setUp({ table });
  control.start("xlsx", "selected", press());
  await expect
    .poll(() => views.at(-1)?.notice)
    .toEqual({ status: "failed", text: "The rows could not be exported.", retry: "selected" });
  expect(report.mock.calls).toEqual([[cause]]);
  control.retry(press());
  await expect.poll(() => saved).toEqual(["Orders.xlsx"]);
  expect(table.mock.lastCall![0]).toMatchObject({ format: "xlsx", rows: "selected" });
});

test("gives only the limit when nobody knows how many rows there are", async () => {
  const rows = [{ cells: ["A-1"] }, { cells: ["A-2"] }];
  const { control, views } = setUp({ limit: 1, table: () => tableOf(rows, null) });
  control.start("csv", "all", press());
  await expect
    .poll(() => views.at(-1)?.notice?.text)
    .toBe(
      "There are more than 1 rows, which is the most an export can hold. Filter the rows, then export again.",
    );
});

test("shows how many cells were cut until it is dismissed", async () => {
  const { control, said, views } = setUp({
    table: () => tableOf([{ cells: ["x".repeat(40_000)] }]),
  });
  control.start("xlsx", "all", press());
  const cut = "Cells with text cut to the length Excel allows: 1";
  await expect.poll(() => views.at(-1)?.notice).toEqual({ status: "done", text: cut, retry: null });
  expect(said.at(-1)).toBe(`Export finished. Rows: 1. ${cut}`);
  control.dismiss();
  expect(views.at(-1)).toEqual({ isRunning: false, notice: null });
});
