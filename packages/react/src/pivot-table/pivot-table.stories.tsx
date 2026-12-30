import "@culmen/css/pivot-table.css";
import { startOrders } from "@culmen/conformance/samples/start-ten-million";
import { orderFields, orderLayout } from "@culmen/conformance/samples/ten-million";
import { createMemoryPivot, type PivotField } from "@culmen/core/engines/pivot";
import spec from "@culmen/core/specs/pivot-table";
import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button.tsx";
import { PivotTable } from "./pivot-table.tsx";

const regions = ["North", "South", "East", "West"];
const products = ["Desk", "Chair", "Lamp", "Shelf", "Monitor arm"];
const channels = ["Online", "Store", "Partner"];

const pick = <V,>(values: readonly V[], at: number) => values[at % values.length]!;

const sales = Array.from({ length: 600 }, (_, at) => ({
  region: pick(regions, at * 3 + Math.floor(at / 11)),
  product: pick(products, at * 7 + Math.floor(at / 5)),
  channel: pick(channels, at + Math.floor(at / 4)),
  quarter: `Q${1 + (Math.floor(at / 3) % 4)}`,
  year: 2025 + (at % 2),
  revenue: 80 + ((at * 7919) % 900),
  units: 1 + (at % 9),
}));

const money = new Intl.NumberFormat("en", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const fields: PivotField[] = [
  { key: "region", label: "Region", options: regions },
  { key: "product", label: "Product" },
  { key: "channel", label: "Channel", options: channels },
  { key: "quarter", label: "Quarter" },
  { key: "year", label: "Year", type: "number", format: String },
  {
    key: "revenue",
    label: "Revenue",
    type: "number",
    format: (value) => money.format(Number(value)),
  },
  { key: "units", label: "Units", type: "number" },
];

const revenue = { key: "revenue", summary: "sum" } as const;

const meta = {
  title: "Components/Data display/PivotTable",
  component: PivotTable,
  parameters: { spec, screenshot: { width: 800, height: 520 } },
  args: {
    "aria-label": "Sales",
    source: createMemoryPivot({ rows: sales }),
    fields,
    defaultLayout: { rows: ["region", "product"], columns: ["year"], measures: [revenue] },
  },
  render: (args) => (
    <div style={{ maxInlineSize: "48rem", blockSize: "28rem" }}>
      <PivotTable {...args} />
    </div>
  ),
} satisfies Meta<typeof PivotTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const NestedColumns: Story = {
  args: {
    defaultLayout: {
      rows: ["product"],
      columns: ["year", "channel"],
      measures: [revenue, { key: "units", summary: "average" }],
    },
  },
};

export const FixedLayout: Story = {
  args: {
    fixed: true,
    density: "compact",
    defaultSort: { key: '[[],"revenue","sum"]', direction: "descending" },
    defaultLayout: { rows: ["product"], columns: ["quarter"], measures: [revenue] },
  },
};

function TenMillionOrders() {
  const [orders, setOrders] = useState<ReturnType<typeof startOrders>>();
  useEffect(() => () => orders?.stop(), [orders]);
  return orders ? (
    <PivotTable
      aria-label="Ten million orders"
      source={orders.pivot}
      fields={orderFields}
      defaultLayout={orderLayout}
    />
  ) : (
    <Button onClick={() => setOrders(startOrders())}>Make ten million orders</Button>
  );
}

export const TenMillionRows: Story = {
  render: () => (
    <div style={{ maxInlineSize: "48rem", blockSize: "28rem" }}>
      <TenMillionOrders />
    </div>
  ),
};
