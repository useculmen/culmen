import "@culmen/css/chart.css";
import "@culmen/css/dashboard-grid.css";
import "@culmen/css/stat.css";
import spec from "@culmen/core/specs/dashboard-grid";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Chart } from "../chart/chart.tsx";
import type { ChartKind } from "../chart/types.ts";
import { Stat } from "../stat/index.ts";
import { DashboardGrid } from "./dashboard-grid.tsx";
import type { DashboardTile } from "./types.ts";

interface ShopTile extends DashboardTile {
  stat?: { value: string; change: string; trend: "up" | "down"; tone: "positive" | "negative" };
  chart?: { kind: ChartKind; x: string; keys: Record<string, string>; rows: ShopRow[] };
}

type ShopRow = Record<string, string | number>;

const months = [
  { month: "January", online: 186, stores: 80 },
  { month: "February", online: 305, stores: 200 },
  { month: "March", online: 237, stores: 120 },
  { month: "April", online: 173, stores: 190 },
  { month: "May", online: 209, stores: 130 },
  { month: "June", online: 314, stores: 140 },
];

const channels = [
  { channel: "Search", orders: 275 },
  { channel: "Email", orders: 200 },
  { channel: "Social", orders: 87 },
];

const stat = { height: 2, width: 4, y: 0, minWidth: 2, minHeight: 2 };
const chart = { height: 5, y: 2, minWidth: 3, minHeight: 4 };

const tiles: ShopTile[] = [
  {
    ...stat,
    id: "revenue",
    label: "Revenue",
    x: 0,
    stat: { value: "$48,200", change: "12% more than May", trend: "up", tone: "positive" },
  },
  {
    ...stat,
    id: "orders",
    label: "Orders",
    x: 4,
    stat: { value: "562", change: "8% more than May", trend: "up", tone: "positive" },
  },
  {
    ...stat,
    id: "refunds",
    label: "Refunds",
    x: 8,
    stat: { value: "14", change: "3 more than May", trend: "up", tone: "negative" },
  },
  {
    ...chart,
    id: "sales",
    label: "Sales by month",
    x: 0,
    width: 8,
    chart: { kind: "bar", x: "month", keys: { online: "Online", stores: "Stores" }, rows: months },
  },
  {
    ...chart,
    id: "channels",
    label: "Orders by channel",
    x: 8,
    width: 4,
    chart: { kind: "donut", x: "channel", keys: { orders: "Orders" }, rows: channels },
  },
];

const draw = (tile: ShopTile) => (
  <>
    {tile.stat && (
      <Stat.Root tone={tile.stat.tone}>
        <Stat.Value>{tile.stat.value}</Stat.Value>
        <Stat.Change trend={tile.stat.trend}>{tile.stat.change}</Stat.Change>
      </Stat.Root>
    )}
    {tile.chart && (
      <Chart
        aria-label={tile.label}
        kind={tile.chart.kind}
        data={tile.chart.rows}
        x={tile.chart.x}
        series={Object.entries(tile.chart.keys).map(([key, label]) => ({ key, label }))}
      />
    )}
  </>
);

const meta = {
  title: "Components/Data display/DashboardGrid",
  component: DashboardGrid<ShopTile>,
  parameters: { spec, screenshot: { width: 1100, height: 620 }, phoneHeight: 1400 },
  args: { "aria-label": "Shop", defaultTiles: tiles, children: draw },
  render: (args) => (
    <div style={{ inlineSize: "min(66rem, 100vi - 2rem)" }}>
      <DashboardGrid {...args} />
    </div>
  ),
} satisfies Meta<typeof DashboardGrid<ShopTile>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
