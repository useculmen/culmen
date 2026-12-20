import "@culmen/css/toggle.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/toggle";
import { For } from "solid-js";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Stack } from "../stack/stack.tsx";
import { Toggle } from "./toggle.tsx";

const meta = {
  title: "Components/Actions/Toggle",
  component: Toggle,
  parameters: { spec },
  args: { children: "Bold", onPressedChange: fn() },
} satisfies Meta<typeof Toggle>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <Stack direction="row" gap="2" align="center">
      <Toggle>Bold</Toggle>
      <Toggle defaultPressed>Italic</Toggle>
      <Toggle variant="outline">Underline</Toggle>
      <Toggle variant="outline" defaultPressed>
        Code
      </Toggle>
    </Stack>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <Stack direction="row" gap="2" align="center">
      <For each={spec.props.size.type}>
        {(size) => (
          <Toggle {...args} variant="outline" size={size}>
            {size}
          </Toggle>
        )}
      </For>
    </Stack>
  ),
};

export const Disabled: Story = {
  render: (args) => (
    <Stack direction="row" gap="2" align="center">
      <Toggle {...args} disabled>
        Bold
      </Toggle>
      <Toggle {...args} disabled defaultPressed>
        Italic
      </Toggle>
      <Toggle {...args} variant="outline" disabled>
        Code
      </Toggle>
    </Stack>
  ),
};
