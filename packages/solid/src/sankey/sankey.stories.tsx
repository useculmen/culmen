import "@culmen/css/sankey.css";
import spec from "@culmen/core/specs/sankey";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Sankey } from "./sankey.tsx";

const visits = [
  ["Search", "Home", 3200],
  ["Search", "Pricing", 1400],
  ["Newsletter", "Home", 900],
  ["Newsletter", "Blog", 1100],
  ["Social", "Blog", 700],
  ["Home", "Pricing", 1900],
  ["Home", "Left", 2200],
  ["Blog", "Pricing", 500],
  ["Blog", "Left", 1300],
  ["Pricing", "Signed up", 1500],
  ["Pricing", "Left", 2300],
].map(([from, to, people]) => ({ from, to, people }));

const meta = {
  title: "Components/Data display/Sankey",
  component: Sankey,
  parameters: {
    spec,
    screenshot: { width: 576, height: 640 },
    phoneHeight: 640,
    ready: ".culmen-sankey__flow",
  },
  args: {
    "aria-label": "Visits from source to outcome",
    data: visits,
    source: "from",
    sourceLabel: "From",
    target: "to",
    targetLabel: "To",
    value: "people",
    valueLabel: "Visitors",
  },
  render: (args) => (
    <div style={{ "inline-size": "34rem", "max-inline-size": "100%" }}>
      <Sankey {...args} />
    </div>
  ),
} satisfies Meta<typeof Sankey>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Visits: Story = {};

const budget = [
  ["Subscriptions", "Income", 420],
  ["Services", "Income", 130],
  ["Interest", "Income", 6],
  ["Income", "Salaries", 290],
  ["Income", "Cloud hosting", 84],
  ["Income", "Advertising", 62],
  ["Income", "Rent and power", 38],
  ["Income", "Tools", 14],
  ["Income", "Profit", 68],
].map(([from, to, amount]) => ({ from, to, amount }));

export const Budget: Story = {
  args: {
    "aria-label": "Income and costs this quarter",
    data: budget,
    value: "amount",
    valueLabel: "Amount",
    format: (value) => `$${value}K`,
    savable: true,
  },
  parameters: { ready: ".culmen-chart__saving" },
};
