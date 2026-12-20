import "@culmen/css/skeleton.css";
import spec from "@culmen/core/specs/skeleton";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Skeleton } from "./skeleton.tsx";

const meta = {
  title: "Components/Feedback/Skeleton",
  component: Skeleton,
  parameters: { spec },
  render: (args) => (
    <div style={{ "inline-size": "16rem" }}>
      <Skeleton {...args} />
    </div>
  ),
} satisfies Meta<typeof Skeleton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Rectangle: Story = {};

export const Circle: Story = { args: { shape: "circle" } };

export const Text: Story = { args: { shape: "text" } };

export const Card: Story = {
  render: () => (
    <div
      aria-busy="true"
      style={{ display: "flex", gap: "0.75rem", "align-items": "center", "inline-size": "16rem" }}
    >
      <Skeleton shape="circle" />
      <div style={{ flex: "1", display: "flex", "flex-direction": "column", gap: "0.5rem" }}>
        <Skeleton shape="text" />
        <Skeleton shape="text" style={{ "inline-size": "60%" }} />
      </div>
    </div>
  ),
};
