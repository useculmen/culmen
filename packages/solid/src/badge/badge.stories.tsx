import "@culmen/css/badge.css";
import spec from "@culmen/core/specs/badge";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Badge } from "./badge.tsx";

const meta = {
  title: "Components/Data display/Badge",
  component: Badge,
  parameters: { spec },
  args: { children: "Beta" },
} satisfies Meta<typeof Badge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "0.5rem", "flex-wrap": "wrap" }}>
      <For each={spec.props.variant.type}>
        {(variant) => <Badge variant={variant}>{variant}</Badge>}
      </For>
    </div>
  ),
};
