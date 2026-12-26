import "@culmen/css/treemap.css";
import spec from "@culmen/core/specs/treemap";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Treemap } from "./treemap.tsx";

const costs = [
  { item: "Salaries", team: "Product", cost: 412000 },
  { item: "Cloud hosting", team: "Product", cost: 138000 },
  { item: "Design tools", team: "Product", cost: 24000 },
  { item: "Advertising", team: "Marketing", cost: 164000 },
  { item: "Annual conference", team: "Marketing", cost: 72000 },
  { item: "Video production", team: "Marketing", cost: 31000 },
  { item: "Printing", team: "Marketing", cost: 6000 },
  { item: "Rent", team: "Office", cost: 118000 },
  { item: "Furniture", team: "Office", cost: 22000 },
  { item: "Coffee", team: "Office", cost: 9000 },
  { item: "Travel", team: "Sales", cost: 54000 },
  { item: "Customer events", team: "Sales", cost: 38000 },
];

const meta = {
  title: "Components/Data display/Treemap",
  component: Treemap,
  parameters: { spec },
  args: {
    "aria-label": "Costs this year",
    data: costs,
    x: "item",
    xLabel: "Item",
    value: "cost",
    valueLabel: "Cost",
  },
  render: (args) => (
    <div style={{ "inline-size": "24rem", "max-inline-size": "100%" }}>
      <Treemap {...args} />
    </div>
  ),
} satisfies Meta<typeof Treemap>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Grouped: Story = {
  args: { group: "team", groupLabel: "Team" },
  parameters: { ready: ".culmen-treemap__cell" },
};

const files = [
  ["Recordings", 18.4],
  ["Photos", 9.2],
  ["Design files", 6.1],
  ["Backups", 4.8],
  ["Documents", 2.2],
  ["Mail", 1.4],
  ["Downloads", 0.9],
  ["Fonts", 0.3],
].map(([kind, size]) => ({ kind, size }));

export const OneColor: Story = {
  args: {
    "aria-label": "Storage by kind of file",
    data: files,
    x: "kind",
    xLabel: "Kind",
    value: "size",
    valueLabel: "Size",
    format: (value) => `${value} GB`,
  },
  parameters: { ready: ".culmen-treemap__cell" },
};

export const Pressable: Story = {
  args: { group: "team", groupLabel: "Team", onCellPress: fn(), savable: true },
  parameters: { ready: ".culmen-chart__saving" },
};
