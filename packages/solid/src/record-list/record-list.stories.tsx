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
import { createSignal, onSettled, type Component } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { DataGrid } from "../data-grid/data-grid.tsx";
import { DataTable } from "../data-table/data-table.tsx";
import { RecordList, type RecordListTableProps } from "./record-list.tsx";

const arrange = {
  label: "Orders",
  views: orderViews,
  fields: orderFields,
  searchKeys: orderSearchKeys,
  groupings: orderGroupings,
} as const;

const meta = {
  title: "Components/Data display/RecordList",
  component: RecordList as Component<RecordListTableProps<Order>>,
  parameters: { spec, phoneHeight: 1580, screenshot: { width: 800, height: 690 } },
  args: {
    ...arrange,
    rows: orders,
    getRowId: orderId,
    columns: orderColumns,
    children: (table) => <DataTable {...table} columnChoice />,
  },
  render: (args: RecordListTableProps<Order>) => {
    const [views, setViews] = createSignal(orderViews);
    return (
      <div style={{ "inline-size": "min(48rem, 100vw - 2rem)" }}>
        <RecordList {...args} views={views()} onViewsChange={setViews} />
      </div>
    );
  },
} satisfies Meta<Component<RecordListTableProps<Order>>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const FromASource: Story = {
  parameters: {
    ready: "tbody .culmen-checkbox__input",
    phoneHeight: 950,
    screenshot: { width: 800, height: 450 },
  },
  render: () => {
    const source = orderSource();
    return (
      <div style={{ "inline-size": "min(48rem, 100vw - 2rem)" }}>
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
    );
  },
};

export const WithDataGrid: Story = {
  parameters: {
    ready: ".culmen-filter-bar__count",
    phoneHeight: 624,
    screenshot: { width: 800, height: 624 },
  },
  render: () => {
    const source = orderSource();
    return (
      <div
        style={{
          display: "flex",
          "flex-direction": "column",
          "inline-size": "min(48rem, 100vw - 2rem)",
          "block-size": "36rem",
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
    );
  },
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
  render: (args: RecordListTableProps<Order>) => {
    let frame!: HTMLDivElement;
    onSettled(() => {
      const timer = setTimeout(() =>
        frame.querySelector<HTMLElement>(".culmen-data-table__bulk [data-danger]")?.click(),
      );
      return () => clearTimeout(timer);
    });
    return (
      <div ref={frame} style={{ "inline-size": "min(48rem, 100vw - 2rem)" }}>
        <RecordList {...args} />
      </div>
    );
  },
};

export const NothingMatches: Story = {
  args: { defaultView: { ...recordView(orderViews, "large"), query: "Nobody", groupBy: "status" } },
  parameters: { phoneHeight: 370, screenshot: { width: 800, height: 260 } },
};
