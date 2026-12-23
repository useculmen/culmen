import "@culmen/css/button.css";
import "@culmen/css/popover.css";
import spec from "@culmen/core/specs/popover";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Popover } from "./index.ts";
import type { PopoverContentProps } from "./types.ts";

const meta = {
  title: "Components/Overlays/Popover",
  component: Popover.Content,
  parameters: { spec },
  args: { side: "bottom", align: "center" },
  render: (args: PopoverContentProps) => (
    <Popover.Root>
      <Popover.Trigger variant="outline">Filters</Popover.Trigger>
      <Popover.Content {...args}>
        <Popover.Title>Filters</Popover.Title>
        <Popover.Description>Show only issues that are still open.</Popover.Description>
        <Popover.Close size="sm">Apply</Popover.Close>
      </Popover.Content>
    </Popover.Root>
  ),
} satisfies Meta<typeof Popover.Content>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Open: Story = {
  render: (args) => (
    <Popover.Root defaultOpen>
      <Popover.Content {...args} inline initialFocus="none">
        <Popover.Title>Filters</Popover.Title>
        <Popover.Description>Show only issues that are still open.</Popover.Description>
        <Popover.Close size="sm">Apply</Popover.Close>
      </Popover.Content>
    </Popover.Root>
  ),
};
