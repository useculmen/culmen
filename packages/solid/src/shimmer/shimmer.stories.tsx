import "@culmen/css/shimmer.css";
import spec from "@culmen/core/specs/shimmer";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Shimmer } from "./shimmer.tsx";

const meta = {
  title: "AI/Shimmer",
  component: Shimmer,
  parameters: { spec },
  args: { children: "Searching the web" },
  render: (args) => (
    <p style={{ margin: 0, "font-family": "var(--culmen-font-family-text)" }}>
      <Shimmer {...args} />
    </p>
  ),
} satisfies Meta<typeof Shimmer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
