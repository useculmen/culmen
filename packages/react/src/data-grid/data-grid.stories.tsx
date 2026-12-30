import "@culmen/css/badge.css";
import "@culmen/css/data-grid.css";
import "@culmen/css/filter-bar.css";
import {
  createMemoryRows,
  writeToRows,
  type GridColumn,
  type RowSource,
} from "@culmen/core/engines/grid";
import { createStagedChanges } from "@culmen/core/engines/operate";
import type { FilterField, GridFilter } from "@culmen/core/filter";
import spec from "@culmen/core/specs/data-grid";
import { createReferences, type Reference } from "@culmen/core";
import { orderColumns, orderFilters, type Order } from "@culmen/conformance/samples/ten-million";
import { openSharedGrid, stockColumns } from "@culmen/conformance/samples/shared-grid";
import { startOrders } from "@culmen/conformance/samples/start-ten-million";
import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button.tsx";
import { Badge } from "../badge/badge.tsx";
import type { BadgeVariant } from "../badge/types.ts";
import { changeFrom } from "@culmen/core/controls";
import { FilterBar } from "../filter-bar/filter-bar.tsx";
import { DataGrid } from "./data-grid.tsx";
import type { DataGridColumnProps, DataGridProps } from "./types.ts";

interface Invoice {
  id: string;
  customer: string;
  total: number;
  due: string;
  status: string;
  owner: string;
  city: string;
  note: string;
}

const customers = ["Northwind", "Contoso", "Fabrikam", "Adatum", "Litware", "Proseware"];
const owners = ["Mona Lee", "Silas Okafor", "Carla Ruiz", "Ken Adams"];
const cities = ["Lisbon", "Osaka", "Nairobi", "Toronto", "Oslo"];
const notes = ["", "Call before delivery", "Second reminder sent", ""];
const statuses: Record<string, BadgeVariant> = {
  Draft: "neutral",
  Sent: "accent",
  Paid: "success",
  Late: "danger",
};

const pick = <V,>(values: readonly V[], at: number) => values[at % values.length]!;

const invoices = (count: number): Invoice[] =>
  Array.from({ length: count }, (_, at) => ({
    id: `INV-${1001 + at}`,
    customer: pick(customers, at * 5 + Math.floor(at / 7)),
    total: 120 + ((at * 7919) % 9000),
    due: new Date(Date.UTC(2026, 0, 5 + ((at * 13) % 300))).toISOString().slice(0, 10),
    status: pick(Object.keys(statuses), at * 3 + 1),
    owner: pick(owners, at),
    city: pick(cities, at * 2),
    note: pick(notes, at),
  }));

const source = (count: number) =>
  createMemoryRows({
    rows: invoices(count),
    getRowId: ({ id }) => id,
    validate: ({ key, value }) =>
      key === "total" && Number(value) < 0 ? "A total cannot be negative." : undefined,
  });

const id: DataGridColumnProps<Invoice> = { key: "id", header: "Invoice", width: 7, sortable: true };
const customer: GridColumn<Invoice> = {
  key: "customer",
  header: "Customer",
  sortable: true,
  editable: true,
  minWidth: 9,
};
const total: GridColumn<Invoice> = {
  key: "total",
  header: "Total",
  type: "number",
  width: 7,
  sortable: true,
  editable: true,
};
const due: GridColumn<Invoice> = {
  key: "due",
  header: "Due",
  type: "date",
  width: 9,
  sortable: true,
  editable: true,
};
const status: DataGridColumnProps<Invoice> = {
  key: "status",
  header: "Status",
  width: 7,
  options: Object.keys(statuses),
  editable: true,
  cell: (value) => <Badge variant={statuses[String(value)] ?? "neutral"}>{String(value)}</Badge>,
};
const more: GridColumn<Invoice>[] = [
  { key: "owner", header: "Owner", width: 9, sortable: true, editable: true },
  { key: "city", header: "City", width: 8, sortable: true, editable: true },
  { key: "note", header: "Note", width: 14, editable: true },
];

const meta = {
  title: "Components/Data display/DataGrid",
  component: DataGrid<Invoice>,
  parameters: { spec, screenshot: { width: 720, height: 480 } },
  args: {
    "aria-label": "Invoices",
    source: source(200),
    columns: [id, customer, total, due, status],
  },
  render: (args) => (
    <div style={{ inlineSize: "42rem", blockSize: "22rem" }}>
      <DataGrid {...args} />
    </div>
  ),
} satisfies Meta<typeof DataGrid<Invoice>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EditableCells: Story = {};

export const CompactDensity: Story = { args: { density: "compact" } };

export const RowLinks: Story = {
  args: {
    columns: [{ ...id, href: (row) => `#${row.id}` }, customer, total, due, status],
  },
};

export const PinnedColumns: Story = {
  args: {
    columns: [
      { ...id, pin: "start" },
      { ...customer, width: 9 },
      total,
      due,
      ...more,
      { ...status, pin: "end" },
    ],
  },
};

export const ArrangedColumns: Story = {
  args: {
    columnResize: true,
    columnMove: true,
    defaultColumnOrder: ["id", "customer", "due", "total", "status", "city", "owner", "note"],
    defaultColumnWidths: { customer: 11, total: 9 },
    columns: [
      { ...id, width: 9, pin: "start" },
      { ...customer, width: 9 },
      { ...total, width: 8, bands: ["Payment"] },
      { ...due, bands: ["Payment"] },
      { ...status, width: 8, bands: ["Payment"] },
      ...more.map((column) => ({ ...column, bands: ["Follow-up"] })),
    ],
  },
};

const byStatus: GridFilter = { key: "status", operator: "is", values: ["Sent", "Late"] };

const filterFields: FilterField[] = [
  { key: "customer", label: "Customer", options: customers },
  { key: "status", label: "Status", options: Object.keys(statuses) },
];

function Filtered(props: DataGridProps<Invoice>) {
  const [filters, setFilters] = useState<readonly GridFilter[]>([byStatus]);
  return (
    <DataGrid
      {...props}
      filters={filters}
      toolbar={<FilterBar fields={filterFields} filters={filters} onFiltersChange={setFilters} />}
    />
  );
}

export const ToolbarWithExport: Story = {
  args: { exportFormats: ["csv", "xlsx"] },
  render: (args) => (
    <div style={{ inlineSize: "42rem", blockSize: "22rem" }}>
      <Filtered {...args} />
    </div>
  ),
};

export const HundredThousandRows: Story = {
  args: {
    source: source(100_000),
    columns: [{ ...id, pin: "start" }, { ...customer, width: 9 }, total, due, status, ...more],
    defaultSort: { key: "total", direction: "descending" },
  },
};

const noOrders = createMemoryRows<Order>({ rows: [], getRowId: (order) => String(order.id) });

function TenMillionOrders() {
  const [orders, setOrders] = useState<ReturnType<typeof startOrders>>();
  const [filters, setFilters] = useState<GridFilter[]>([]);
  useEffect(() => () => orders?.stop(), [orders]);
  return (
    <DataGrid<Order>
      aria-label="Ten million orders"
      source={orders?.rows ?? noOrders}
      columns={orderColumns}
      filters={filters}
      toolbar={<FilterBar fields={orderFilters} filters={filters} onFiltersChange={setFilters} />}
      empty={
        orders ? (
          "No results."
        ) : (
          <Button onClick={() => setOrders(startOrders())}>Make ten million orders</Button>
        )
      }
    />
  );
}

export const TenMillionRows: Story = {
  render: () => (
    <div style={{ inlineSize: "46rem", maxInlineSize: "100%", blockSize: "28rem" }}>
      <TenMillionOrders />
    </div>
  ),
};

const cellAt = (host: Element, row: number, column: number) =>
  host.querySelector(`[aria-rowindex="${row}"] > [aria-colindex="${column}"]`)!;

const edit = (cell: Element, text: string) => {
  const viewport = cell.closest('[role="grid"]')!;
  cell.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
  cell.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  const input = viewport.querySelector("input")!;
  input.value = text;
  input.dispatchEvent(new InputEvent("input", { bubbles: true }));
  input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
};

export const GroupedRows: Story = {
  args: { groupBy: "status", defaultCollapsedGroups: ["Draft"], source: source(24) },
};

const focusOn = (cell: Element) => cell.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));

const pasteCells = (host: HTMLElement) => {
  const cell = cellAt(host, 3, 2);
  const clipboardData = new DataTransfer();
  clipboardData.setData("text/plain", "Tailspin\t1,250\nWingtip\tsoon\nProseware\t80");
  focusOn(cell);
  cell.dispatchEvent(
    new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData }),
  );
};

interface StartedGridProps extends DataGridProps<Invoice> {
  start: (host: HTMLElement) => void;
}

function StartedGrid({ start, ...rest }: StartedGridProps) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const timer = setTimeout(() => start(host.current!));
    return () => clearTimeout(timer);
  }, [start]);
  return (
    <div ref={host} style={{ inlineSize: "42rem", blockSize: "22rem" }}>
      <DataGrid {...rest} />
    </div>
  );
}

export const PastedCells: Story = {
  render: (args) => <StartedGrid {...args} start={pasteCells} />,
};

const stagedRows = () => {
  const rows = source(200);
  const staged = createStagedChanges({ write: writeToRows(rows) });
  const by = { kind: "agent", id: "billing", name: "Billing agent" } as const;
  staged.stage([
    { target: "INV-1002", key: "status", label: "Status", before: "Draft", after: "Sent", by },
    { target: "INV-1003", key: "total", label: "Total", before: 6958, after: 6985, by },
  ]);
  return { source: rows, staged };
};

const focusStaged = (host: HTMLElement) => void focusOn(cellAt(host, 4, 3));

function StagedGrid(props: DataGridProps<Invoice>) {
  const [rows] = useState(stagedRows);
  return <StartedGrid {...props} {...rows} start={focusStaged} />;
}

export const StagedChanges: Story = { render: (args) => <StagedGrid {...args} /> };

const latePayers: Reference = {
  surface: "invoices",
  kind: "cells",
  rows: ["INV-1121", "INV-1122"],
  columns: ["total", "due"],
  label: "Total and Due of 2 invoices",
};

function ReferredGrid(props: DataGridProps<Invoice>) {
  const [references] = useState(createReferences);
  const [made, setMade] = useState<readonly Reference[]>([latePayers]);
  useEffect(() => void references.reveal(latePayers), [references]);
  return (
    <div style={{ inlineSize: "42rem", maxInlineSize: "100%" }}>
      <div style={{ blockSize: "22rem" }}>
        <DataGrid
          {...props}
          surface="invoices"
          references={references}
          onRefer={(reference) => setMade((all) => [...all, reference])}
        />
      </div>
      <ul aria-label="References">
        {made.map((reference, at) => (
          <li key={at}>
            <Button
              size="sm"
              variant="ghost"
              onClick={({ nativeEvent }) =>
                void references.reveal(reference, changeFrom("reference-press", nativeEvent))
              }
            >
              {reference.label}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const ReferToCells: Story = { render: (args) => <ReferredGrid {...args} /> };

const changedElsewhere = (): RowSource<Invoice> => {
  const rows = source(200);
  return {
    ...rows,
    commit: async (edits) => {
      const [first] = edits;
      if (first?.key !== "customer" || first.version !== "0") return rows.commit(edits);
      await rows.commit([{ ...first, value: "Tailspin" }]);
      return rows.commit(edits);
    },
  };
};

const editTwice = (host: HTMLElement) => {
  edit(cellAt(host, 5, 3), "-40");
  edit(cellAt(host, 3, 2), "Wingtip");
  focusOn(cellAt(host, 3, 2));
};

function ConflictGrid(props: DataGridProps<Invoice>) {
  const [rows] = useState(changedElsewhere);
  return <StartedGrid {...props} source={rows} start={editTwice} />;
}

export const ConflictAndRejection: Story = { render: (args) => <ConflictGrid {...args} /> };

export const LoadingRows: Story = {
  args: { source: { query: () => new Promise(() => {}) } },
};

export const LoadFailed: Story = {
  args: { source: { query: () => Promise.reject(new Error("offline")) } },
};

export const NoResults: Story = {
  args: { filters: [{ key: "customer", operator: "is", values: ["Nobody"] }] },
};

function SharedGrid() {
  const [{ you }] = useState(openSharedGrid);
  return (
    <div style={{ inlineSize: "min(34rem, 100%)", blockSize: "14rem" }}>
      <DataGrid aria-label="Stock" source={you.source} columns={stockColumns} people={you.people} />
    </div>
  );
}

export const EditedTogether: Story = {
  render: () => <SharedGrid />,
};
