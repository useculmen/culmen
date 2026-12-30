import "@culmen/css/data-grid.css";
import "@culmen/css/popover.css";
import { createMemoryRows } from "@culmen/core/engines/grid";
import { clipboardEvent } from "@culmen/conformance/clipboard";
import {
  dataGridColumns,
  describeDataGrid,
  describeSharedGrid,
  type DataGridContract,
} from "@culmen/conformance/data-grid";
import { stockColumns } from "@culmen/conformance/samples/shared-grid";
import { afterEach, beforeEach, expect, test, vi, type MockInstance } from "vitest";
import { page, userEvent } from "vitest/browser";
import { useState } from "react";
import { createPortal } from "react-dom";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Popover } from "../popover/index.ts";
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
  let shown = props;
  const { dispose, set } = mountWith<DataGridContract>(
    props,
    ({ class: className, ...given }) => (
      <DataGrid aria-label="Tasks" columns={dataGridColumns} {...given} className={className} />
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

describeSharedGrid((you, container) =>
  mount(
    <DataGrid aria-label="Stock" source={you.source} columns={stockColumns} people={you.people} />,
    container,
  ),
);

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
  const dispose = mount(
    <DataGrid
      aria-label="Orders"
      source={source}
      columns={[{ key: "late", header: "Late", cell: (value) => (value ? "Late" : null) }]}
    />,
    document.body,
  );
  await expect.poll(cells).toEqual(["", "Late"]);
  dispose();
});

test("draws only the rows that change", async () => {
  const drawn: string[] = [];
  const columns = [
    {
      key: "name",
      header: "Name",
      cell: (value: unknown) => {
        drawn.push(String(value));
        return String(value);
      },
    },
  ];
  const source = createMemoryRows({
    rows: ["Ada", "Alan", "Grace"].map((name) => ({ name })),
    getRowId: ({ name }) => name,
  });
  const { dispose, set } = mountWith(
    "People",
    (label) => (
      <DataGrid
        aria-label={label}
        source={source}
        columns={columns.map((column) => ({ ...column }))}
        filters={[]}
      />
    ),
    document.body,
  );
  await expect.poll(cells).toEqual(["Ada", "Alan", "Grace"]);
  drawn.length = 0;
  set("Staff");
  expect(drawn).toEqual([]);
  document.querySelectorAll<HTMLElement>('[role="gridcell"]')[1]!.focus();
  await expect.poll(() => document.activeElement?.textContent).toBe("Alan");
  expect(new Set(drawn)).not.toContain("Grace");
  dispose();
});

const people = () =>
  createMemoryRows({
    rows: [
      { id: "1", name: "Ada" },
      { id: "2", name: "Alan" },
    ],
    getRowId: ({ id }) => id,
  });

const pasteInto = (field: Element) => {
  const clipboardData = new DataTransfer();
  clipboardData.setData("text/plain", "Pasted");
  const paste = clipboardEvent("paste", clipboardData);
  field.dispatchEvent(paste);
  return paste.defaultPrevented;
};

test("keeps the focus on a button in a cell when another row changes", async () => {
  const source = people();
  const columns = [
    { key: "name", header: "Name", cell: (value: unknown) => <button>{String(value)}</button> },
  ];
  const dispose = mount(
    <DataGrid aria-label="People" source={source} columns={columns} />,
    document.body,
  );
  await expect.poll(cells).toEqual(["Ada", "Alan"]);
  const button = page.getByRole("button", { name: "Ada" }).element() as HTMLElement;
  button.focus();
  await source.commit([{ rowId: "2", key: "name", value: "Bo", version: "0" }]);
  await expect.poll(cells).toEqual(["Ada", "Bo"]);
  expect(document.activeElement).toBe(button);
  dispose();
});

const countingColumns = (press: () => void) => [
  {
    key: "name",
    header: "Name",
    cell: (value: unknown) => <button onClick={press}>{String(value)}</button>,
  },
];

test("keeps the focus on a button in a cell when its press draws the app again", async () => {
  const source = people();
  function Counter() {
    const [count, setCount] = useState(0);
    return (
      <DataGrid
        aria-label={`Pressed ${count}`}
        source={source}
        columns={countingColumns(() => setCount((shown) => shown + 1))}
      />
    );
  }
  const dispose = mount(<Counter />, document.body);
  await userEvent.click(page.getByRole("button", { name: "Ada" }));
  await expect.element(page.getByRole("grid", { name: "Pressed 1" })).toBeVisible();
  expect(document.activeElement?.tagName).toBe("BUTTON");
  expect(document.activeElement?.textContent).toBe("Ada");
  dispose();
});

const noteColumns = (note: string, setNote: (note: string) => void) => [
  {
    key: "name",
    header: "Name",
    editable: true,
    cell: (value: unknown) =>
      value === "Ada" ? (
        <Popover.Root>
          <Popover.Trigger>Note</Popover.Trigger>
          <Popover.Content>
            <Popover.Title>Note about Ada</Popover.Title>
            <input
              aria-label="Text"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </Popover.Content>
        </Popover.Root>
      ) : (
        String(value)
      ),
  },
];

test("leaves typing and pasting in a popover of a cell to the popover", async () => {
  const source = people();
  const onCellsChange = vi.fn();
  function Notes() {
    const [note, setNote] = useState("");
    return (
      <DataGrid
        aria-label="People"
        source={source}
        onCellsChange={onCellsChange}
        columns={noteColumns(note, setNote)}
      />
    );
  }
  const dispose = mount(<Notes />, document.body);
  await userEvent.click(page.getByRole("button", { name: "Note" }));
  const field = page.getByRole("textbox", { name: "Text" });
  await userEvent.click(field);
  await userEvent.keyboard("abc");
  await expect.element(field).toHaveValue("abc");
  expect(document.activeElement).toBe(field.element());
  expect(pasteInto(field.element())).toBe(false);
  expect(onCellsChange).not.toHaveBeenCalled();
  dispose();
});

test("leaves copying in a field that a cell draws outside the grid to the field", async () => {
  const source = people();
  const columns = [
    {
      key: "name",
      header: "Name",
      cell: (value: unknown) => (
        <>
          {String(value)}
          {value === "Ada" && createPortal(<input aria-label="Outside" />, document.body)}
        </>
      ),
    },
  ];
  const dispose = mount(
    <DataGrid aria-label="People" source={source} columns={columns} />,
    document.body,
  );
  const field = page.getByRole("textbox", { name: "Outside" });
  await userEvent.click(field);
  const copy = clipboardEvent("copy", new DataTransfer());
  field.element().dispatchEvent(copy);
  expect(copy.defaultPrevented).toBe(false);
  dispose();
});

test("leaves pasting in a field that a cell draws to the field", async () => {
  const source = people();
  const onCellsChange = vi.fn();
  const columns = [
    {
      key: "name",
      header: "Name",
      editable: true,
      cell: (value: unknown) => <input aria-label={String(value)} defaultValue={String(value)} />,
    },
  ];
  const dispose = mount(
    <DataGrid
      aria-label="People"
      source={source}
      columns={columns}
      onCellsChange={onCellsChange}
    />,
    document.body,
  );
  const field = page.getByRole("textbox", { name: "Ada" });
  await userEvent.click(field);
  expect(pasteInto(field.element())).toBe(false);
  expect(onCellsChange).not.toHaveBeenCalled();
  dispose();
});
