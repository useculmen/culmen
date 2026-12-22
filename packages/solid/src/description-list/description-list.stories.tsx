import "@culmen/css/badge.css";
import "@culmen/css/description-list.css";
import "@culmen/css/link.css";
import spec from "@culmen/core/specs/description-list";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Badge } from "../badge/badge.tsx";
import { Link } from "../link/link.tsx";
import { DescriptionList } from "./description-list.tsx";

const meta = {
  title: "Components/Data display/DescriptionList",
  component: DescriptionList,
  parameters: { spec },
  args: {
    items: [
      { term: "Owner", details: "Ada Okafor" },
      { term: "Team", details: "Platform" },
      { term: "Due", details: "October 22, 2026" },
    ],
  },
  render: (args) => (
    <div style={{ "inline-size": "22rem" }}>
      <DescriptionList {...args} />
    </div>
  ),
} satisfies Meta<typeof DescriptionList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const OrderGrid: Story = {
  args: { layout: "grid", divided: true },
  parameters: { screenshot: { width: 800, height: 260 } },
  render: (args) => (
    <div style={{ "inline-size": "44rem" }}>
      <DescriptionList
        {...args}
        items={[
          { term: "Order", details: "#4821" },
          { term: "Status", details: <Badge variant="success">Shipped</Badge> },
          { term: "Placed", details: "October 14, 2026" },
          { term: "Customer", details: <Link href="#">Grace Lindqvist</Link> },
          { term: "Payment", details: "Visa ending 4242" },
          { term: "Total", details: "$1,284.00" },
        ]}
      />
    </div>
  ),
};

export const NarrowSpace: Story = {
  args: { divided: true },
  render: (args) => (
    <div style={{ "inline-size": "14rem" }}>
      <DescriptionList
        {...args}
        items={[
          { term: "Repository", details: "useculmen/culmen" },
          { term: "Commit", details: "78d29a8c0f4b4d1f9f0c2f0f6f6f0c0b1a2d3e4f" },
          { term: "Started", details: "Two minutes ago" },
        ]}
      />
    </div>
  ),
};
