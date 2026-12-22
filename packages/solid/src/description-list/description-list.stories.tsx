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
  component: DescriptionList.Root,
  parameters: { spec },
  render: (args) => (
    <div style={{ "inline-size": "24rem" }}>
      <DescriptionList.Root {...args}>
        <DescriptionList.Item term="Owner">Ada Okafor</DescriptionList.Item>
        <DescriptionList.Item term="Team">Platform</DescriptionList.Item>
        <DescriptionList.Item term="Due">October 22, 2026</DescriptionList.Item>
      </DescriptionList.Root>
    </div>
  ),
} satisfies Meta<typeof DescriptionList.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const OrderGrid: Story = {
  args: { layout: "grid", divided: true },
  parameters: { screenshot: { width: 800, height: 260 } },
  render: (args) => (
    <div style={{ "inline-size": "44rem" }}>
      <DescriptionList.Root {...args}>
        <DescriptionList.Item term="Order">#4821</DescriptionList.Item>
        <DescriptionList.Item term="Status">
          <Badge variant="success">Shipped</Badge>
        </DescriptionList.Item>
        <DescriptionList.Item term="Placed">October 14, 2026</DescriptionList.Item>
        <DescriptionList.Item term="Customer">
          <Link href="#">Grace Lindqvist</Link>
        </DescriptionList.Item>
        <DescriptionList.Item term="Payment">Visa ending 4242</DescriptionList.Item>
        <DescriptionList.Item term="Total">$1,284.00</DescriptionList.Item>
      </DescriptionList.Root>
    </div>
  ),
};

export const NarrowSpace: Story = {
  args: { divided: true },
  render: (args) => (
    <div style={{ "inline-size": "14rem" }}>
      <DescriptionList.Root {...args}>
        <DescriptionList.Item term="Repository">useculmen/culmen</DescriptionList.Item>
        <DescriptionList.Item term="Commit">
          78d29a8c0f4b4d1f9f0c2f0f6f6f0c0b1a2d3e4f
        </DescriptionList.Item>
        <DescriptionList.Item term="Started">Two minutes ago</DescriptionList.Item>
      </DescriptionList.Root>
    </div>
  ),
};
