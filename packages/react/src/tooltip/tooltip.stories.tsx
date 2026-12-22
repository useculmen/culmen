import "@culmen/css/button.css";
import "@culmen/css/tooltip.css";
import spec from "@culmen/core/specs/tooltip";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Tooltip } from "./index.ts";
import type { TooltipContentProps } from "./types.ts";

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
