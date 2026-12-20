import "@culmen/css/collapsible.css";
import spec from "@culmen/core/specs/collapsible";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Collapsible } from "./collapsible.tsx";

const meta = {
  title: "Components/Data display/Collapsible",
  component: Collapsible.Root,
  parameters: { spec },
  render: (args) => (
    <div style={{ "inline-size": "20rem" }}>
      <Collapsible.Root {...args}>
        <Collapsible.Trigger>Shipping details</Collapsible.Trigger>
        <Collapsible.Panel>Orders ship within two business days.</Collapsible.Panel>
      </Collapsible.Root>
    </div>
  ),
} satisfies Meta<typeof Collapsible.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Open: Story = { args: { defaultOpen: true } };

export const Disabled: Story = { args: { disabled: true } };
