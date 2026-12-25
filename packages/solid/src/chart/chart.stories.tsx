import "@culmen/css/chart.css";
import spec from "@culmen/core/specs/chart";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Chart } from "./chart.tsx";

const visitors = [
  { month: "January", desktop: 186, mobile: 80 },
  { month: "February", desktop: 305, mobile: 200 },
  { month: "March", desktop: 237, mobile: 120 },
  { month: "April", desktop: 73, mobile: 190 },
  { month: "May", desktop: 209, mobile: 130 },
  { month: "June", desktop: 214, mobile: 140 },
];

const meta = {
  title: "Components/Data display/Chart",
  component: Chart,
  parameters: { spec },
  args: {
    "aria-label": "Visitors by month",
    data: visitors,
    x: "month",
    xLabel: "Month",
    series: [
      { key: "desktop", label: "Desktop" },
      { key: "mobile", label: "Mobile" },
    ],
  },
  render: (args) => (
    <div style={{ "inline-size": "24rem", "max-inline-size": "100%" }}>
      <Chart {...args} />
    </div>
  ),
} satisfies Meta<typeof Chart>;

export default meta;

type Story = StoryObj<typeof meta>;

export const GroupedBars: Story = {};

export const StackedBars: Story = { args: { stacked: true } };

export const Lines: Story = { args: { kind: "line" } };

export const StackedAreas: Story = { args: { kind: "area", stacked: true } };

export const OneSeries: Story = {
  args: {
    "aria-label": "Desktop visitors by month",
    kind: "area",
    series: [{ key: "desktop", label: "Desktop" }],
  },
};

const browsers = [
  { browser: "Chrome", visitors: 275 },
  { browser: "Safari", visitors: 200 },
  { browser: "Firefox", visitors: 187 },
  { browser: "Edge", visitors: 173 },
  { browser: "Other", visitors: 90 },
];

export const Pie: Story = {
  args: {
    "aria-label": "Visitors by browser",
    kind: "pie",
    data: browsers,
    x: "browser",
    xLabel: "Browser",
    series: [{ key: "visitors", label: "Visitors" }],
  },
};

export const Donut: Story = { args: { ...Pie.args, kind: "donut" } };

export const Radar: Story = { args: { kind: "radar" } };

export const Radial: Story = { args: { ...Pie.args, kind: "radial" } };

const sales = [
  { month: "January", revenue: 42000, margin: 0.18 },
  { month: "February", revenue: 51000, margin: 0.22 },
  { month: "March", revenue: 47000, margin: 0.19 },
  { month: "April", revenue: 63000, margin: 0.27 },
  { month: "May", revenue: 58000, margin: 0.24 },
  { month: "June", revenue: 71000, margin: 0.31 },
];

const percent = new Intl.NumberFormat("en", { style: "percent" });

export const BarsAndLine: Story = {
  args: {
    "aria-label": "Revenue and margin by month",
    data: sales,
    series: [
      { key: "revenue", label: "Revenue" },
      { key: "margin", label: "Margin", kind: "line", axis: "end", format: percent.format },
    ],
    targets: [{ label: "Goal", value: 60000 }],
  },
};

export const PressablePoints: Story = {
  args: { onPointPress: fn() },
};

const satisfaction = [
  { hours: 0.5, chat: 4.8 },
  { hours: 1, chat: 4.7, email: 4.6 },
  { hours: 2, chat: 4.5 },
  { hours: 3, chat: 4.1, email: 4.4 },
  { hours: 4, chat: 3.6, email: 4.5 },
  { hours: 6, chat: 3.2 },
  { hours: 8, chat: 2.7, email: 4.1 },
  { hours: 10, chat: 2.4 },
  { hours: 12, email: 4 },
  { hours: 16, email: 3.7 },
  { hours: 20, email: 3.4 },
  { hours: 24, email: 2.9 },
];

export const Scatter: Story = {
  args: {
    "aria-label": "Satisfaction by hours to the first reply",
    kind: "scatter",
    data: satisfaction,
    x: "hours",
    xLabel: "Hours to reply",
    series: [
      { key: "chat", label: "Chat" },
      { key: "email", label: "Email" },
    ],
  },
  parameters: { ready: ".culmen-chart__bubble" },
};

const campaigns = [
  { spend: 12, revenue: 38, customers: 240 },
  { spend: 18, revenue: 61, customers: 410 },
  { spend: 25, revenue: 58, customers: 95 },
  { spend: 31, revenue: 104, customers: 820 },
  { spend: 36, revenue: 92, customers: 300 },
  { spend: 44, revenue: 131, customers: 1150 },
  { spend: 47, revenue: 118, customers: 60 },
  { spend: 58, revenue: 149, customers: 640 },
];

export const ScatterWithSizes: Story = {
  args: {
    "aria-label": "Revenue of each campaign by its cost, in thousands",
    kind: "scatter",
    data: campaigns,
    x: "spend",
    xLabel: "Cost",
    series: [{ key: "revenue", label: "Revenue" }],
    bubble: "customers",
    bubbleLabel: "Customers",
  },
  parameters: { ready: ".culmen-chart__bubble" },
};

const cash = [
  { step: "Start", amount: 120000, total: true },
  { step: "Sales", amount: 84000 },
  { step: "Services", amount: 21000 },
  { step: "Refunds", amount: -12000 },
  { step: "Payroll", amount: -96000 },
  { step: "Rent", amount: -18000 },
  { step: "End", total: true },
];

export const Waterfall: Story = {
  args: {
    "aria-label": "Cash in the third quarter",
    kind: "waterfall",
    data: cash,
    x: "step",
    xLabel: "Step",
    series: [{ key: "amount", label: "Cash" }],
    total: "total",
  },
  parameters: { ready: ".culmen-chart__bar" },
};

const uploads = [
  42, 45, 51, 48, 55, 61, 58, 66, 72, 69, 75, 81, 78, 84, 96, 91, 99, 104, 97, 88, 93, 101, 112,
  108, 119, 126, 121, 133, 128, 140,
].map((count, index) => ({
  day: `${index + 1} June`,
  uploads: count,
  failed: Math.round(count / (index % 7 === 3 ? 4 : 11)),
}));

export const Zoom: Story = {
  args: {
    "aria-label": "Uploads by day",
    kind: "line",
    data: uploads,
    x: "day",
    xLabel: "Day",
    series: [
      { key: "uploads", label: "Uploads" },
      { key: "failed", label: "Failed" },
    ],
    zoomable: true,
    savable: true,
    defaultRange: { from: "12 June", to: "21 June" },
  },
  parameters: { ready: ".culmen-chart__window ~ .culmen-chart__saving" },
};

export const Savable: Story = {
  args: { savable: true, fileName: "visitors-by-month" },
  parameters: { ready: ".culmen-chart__saving" },
};
