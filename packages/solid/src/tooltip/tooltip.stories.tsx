import "@culmen/css/button.css";
import "@culmen/css/tooltip.css";
import spec from "@culmen/core/specs/tooltip";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Tooltip, type TooltipContentProps } from "./tooltip.tsx";

const meta = {
  title: "Components/Overlays/Tooltip",
  component: Tooltip.Content,
  parameters: { spec },
  args: { side: "top", align: "center", children: "Saves a copy to your drafts" },
  render: (args: TooltipContentProps) => (
    <Tooltip.Root>
      <Tooltip.Trigger variant="outline">Save</Tooltip.Trigger>
      <Tooltip.Content {...args} />
    </Tooltip.Root>
  ),
} satisfies Meta<typeof Tooltip.Content>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Open: Story = {
  render: (args) => (
    <div style={{ padding: "2.5rem 4rem 0" }}>
      <Tooltip.Root defaultOpen>
        <Tooltip.Trigger variant="outline">Save</Tooltip.Trigger>
        <Tooltip.Content {...args} />
      </Tooltip.Root>
    </div>
  ),
};
