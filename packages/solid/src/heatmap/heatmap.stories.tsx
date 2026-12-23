import "@culmen/css/heatmap.css";
import spec from "@culmen/core/specs/heatmap";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Heatmap } from "./heatmap.tsx";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const hours = ["09:00", "11:00", "13:00", "15:00", "17:00"];

const calls = days.flatMap((day, row) =>
  hours.map((hour, column) => ({ day, hour, calls: ((row + 2) * (column + 3) * 7) % 41 })),
);

const meta = {
  title: "Components/Data display/Heatmap",
  component: Heatmap,
  parameters: { spec },
  args: {
    caption: "Support calls by day and hour",
    data: calls,
    x: "hour",
    y: "day",
    value: "calls",
  },
  render: (args) => (
    <div style={{ "inline-size": "min(28rem, calc(100vw - 2rem))" }}>
      <Heatmap {...args} />
    </div>
  ),
} satisfies Meta<typeof Heatmap>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AxisLabels: Story = { args: { xLabel: "Hour", yLabel: "Day" } };

export const MissingAndNegative: Story = {
  args: {
    caption: "Change in stock by warehouse",
    x: "month",
    y: "warehouse",
    value: "change",
    data: [
      { warehouse: "North", month: "January", change: -40 },
      { warehouse: "North", month: "February", change: 0 },
      { warehouse: "North", month: "March", change: 35 },
      { warehouse: "South", month: "January", change: 12 },
      { warehouse: "South", month: "March", change: -8 },
      { warehouse: "East", month: "February", change: 20 },
    ],
  },
};

export const Wide: Story = {
  args: {
    caption: "Deploys by service and week",
    x: "week",
    y: "service",
    value: "deploys",
    data: ["Search", "Checkout", "Exports"].flatMap((service, row) =>
      Array.from({ length: 12 }, (_, week) => ({
        service,
        week: `Week ${week + 1}`,
        deploys: ((row + 1) * (week + 2)) % 13,
      })),
    ),
  },
};
