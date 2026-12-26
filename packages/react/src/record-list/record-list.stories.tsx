import "@culmen/css/data-grid.css";
import "@culmen/css/data-table.css";
import "@culmen/css/record-list.css";
import {
  cancelOrders,
  holdOrders,
  orderColumns,
  orderFields,
  orderGroupings,
  orderId,
  orders,
  orderSearchKeys,
  orderSource,
  orderViews,
  type Order,
} from "@culmen/conformance/samples/record-list";
import { recordView } from "@culmen/core/engines/records";
import spec from "@culmen/core/specs/record-list";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { DataGrid } from "../data-grid/data-grid.tsx";
import { DataTable } from "../data-table/data-table.tsx";
import { RecordList } from "./record-list.tsx";
import type { RecordListTableProps } from "./types.ts";

const arrange = {
  label: "Orders",
  views: orderViews,
  fields: orderFields,
  searchKeys: orderSearchKeys,
  groupings: orderGroupings,
} as const;

function Saved(args: RecordListTableProps<Order>) {
  const [views, setViews] = useState(orderViews);
  return (
    <div style={{ inlineSize: "min(48rem, 100vw - 2rem)" }}>
      <RecordList {...args} views={views} onViewsChange={setViews} />
    </div>
  );
}

function Pressed(args: RecordListTableProps<Order>) {
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const timer = setTimeout(() =>
      frame.current?.querySelector<HTMLElement>(".culmen-data-table__bulk [data-danger]")?.click(),
    );
    return () => clearTimeout(timer);
  }, []);
  return (
    <div ref={frame} style={{ inlineSize: "min(48rem, 100vw - 2rem)" }}>
      <RecordList {...args} />
    </div>
  );
}

const source = orderSource();

const meta = {
  title: "Components/Data display/RecordList",
  component: RecordList as ComponentType<RecordListTableProps<Order>>,
  parameters: { spec, phoneHeight: 1580, screenshot: { width: 800, height: 690 } },
  args: {
    ...arrange,
    rows: orders,
    getRowId: orderId,
    columns: orderColumns,
    children: (table) => <DataTable {...table} columnChoice />,
  },
  render: (args: RecordListTableProps<Order>) => <Saved {...args} />,
} satisfies Meta<ComponentType<RecordListTableProps<Order>>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const FromASource: Story = {
  parameters: {
    ready: "tbody .culmen-checkbox__input",
    phoneHeight: 950,
    screenshot: { width: 800, height: 450 },
  },
  render: () => (
    <div style={{ inlineSize: "min(48rem, 100vw - 2rem)" }}>
      <RecordList
        {...arrange}
        defaultView={{ ...recordView(orderViews, "to-ship"), query: "ruiz" }}
        source={source}
        getRowId={orderId}
        columns={orderColumns}
        actions={[holdOrders()]}
      >
        {(table) => <DataTable {...table} selectAllRows pageSizes={[10, 25]} />}
      </RecordList>
    </div>
  ),
};

export const WithDataGrid: Story = {
  parameters: {
    ready: ".culmen-filter-bar__count",
    phoneHeight: 624,
    screenshot: { width: 800, height: 624 },
  },
  render: () => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        inlineSize: "min(48rem, 100vw - 2rem)",
        blockSize: "36rem",
      }}
    >
      <RecordList
        {...arrange}
        grid
        defaultView={{ ...recordView(orderViews), hiddenColumns: ["shipBy"] }}
        source={source}
        columns={orderColumns}
      >
        {(grid) => <DataGrid {...grid} columnMove columnResize />}
      </RecordList>
    </div>
  ),
};

export const PartlyFailedAction: Story = {
  args: {
    defaultView: recordView(orderViews, "to-ship"),
    defaultSelection: ["SO-4097", "SO-4096", "SO-4095", "SO-4094"],
    actions: [cancelOrders(), holdOrders()],
  },
  parameters: {
    ready: ".culmen-record-list__notice",
    phoneHeight: 1860,
    screenshot: { width: 800, height: 900 },
  },
  render: (args: RecordListTableProps<Order>) => <Pressed {...args} />,
};

export const NothingMatches: Story = {
  args: { defaultView: { ...recordView(orderViews, "large"), query: "Nobody", groupBy: "status" } },
  parameters: { phoneHeight: 370, screenshot: { width: 800, height: 260 } },
};
