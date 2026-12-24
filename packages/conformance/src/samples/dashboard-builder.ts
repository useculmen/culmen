import type { DashboardTile } from "@culmen/core/engines/dashboard";
import { chartIcon, chartLineIcon, chartPieIcon, metricIcon, tableIcon } from "@culmen/icons";

export const views = {
  figure: { label: "Figure", icon: metricIcon, width: 3, height: 2, minWidth: 2, minHeight: 2 },
  line: {
    label: "Line chart",
    icon: chartLineIcon,
    width: 6,
    height: 5,
    minWidth: 3,
    minHeight: 4,
  },
  bar: { label: "Bar chart", icon: chartIcon, width: 6, height: 5, minWidth: 3, minHeight: 4 },
  donut: {
    label: "Donut chart",
    icon: chartPieIcon,
    width: 4,
    height: 5,
    minWidth: 3,
    minHeight: 4,
  },
  table: { label: "Table", icon: tableIcon, width: 4, height: 5, minWidth: 3, minHeight: 3 },
} as const;

export type View = keyof typeof views;

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export const metrics = {
  revenue: { label: "Revenue", perDay: 1608, format: usd, change: "12% more than before" },
  orders: { label: "Orders", perDay: 43, format: whole, change: "8% more than before" },
  visitors: { label: "Visitors", perDay: 1290, format: whole, change: "5% more than before" },
} as const;

export type Metric = keyof typeof metrics;

export interface Tile extends DashboardTile {
  metric: Metric;
  view: View;
}

export const channels = [
  { channel: "Search", share: 0.46 },
  { channel: "Email", share: 0.31 },
  { channel: "Social", share: 0.23 },
];

export const shape = [0.8, 0.94, 0.88, 1.02, 0.97, 1.12, 1.27];

export const ranges = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];

const titles: Record<View, (label: string) => string> = {
  figure: (label) => label,
  line: (label) => `${label} over time`,
  bar: (label) => `${label} over time`,
  donut: (label) => `${label} by channel`,
  table: (label) => `${label} by channel`,
};

export const tileOf = (metric: Metric, view: View, x: number, y: number, size = {}): Tile => {
  const { label: _label, icon: _icon, ...sizes } = views[view];
  return {
    id: `${metric}-${view}`,
    label: titles[view](metrics[metric].label),
    metric,
    view,
    x,
    y,
    ...sizes,
    ...size,
  };
};

export const saved: readonly Tile[] = [
  tileOf("revenue", "figure", 0, 0, { width: 4 }),
  tileOf("orders", "figure", 4, 0, { width: 4 }),
  tileOf("visitors", "figure", 8, 0, { width: 4 }),
  tileOf("revenue", "line", 0, 2, { width: 8 }),
  tileOf("orders", "donut", 8, 2),
];
