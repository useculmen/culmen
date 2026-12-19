import "@culmen/css/heading.css";
import spec from "@culmen/core/specs/heading";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Heading } from "./heading.tsx";

const meta = {
  title: "Foundations/Heading",
  component: Heading,
  parameters: { spec },
  args: { children: "Billing and invoices", level: 2 },
} satisfies Meta<typeof Heading>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "0.75rem" }}>
      <For each={spec.props.size.type}>
        {(size) => (
          <Heading {...args} level={3} size={size}>
            {size}: {args.children}
          </Heading>
        )}
      </For>
    </div>
  ),
};
