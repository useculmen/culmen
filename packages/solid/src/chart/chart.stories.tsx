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
