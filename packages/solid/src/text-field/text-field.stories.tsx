import "@culmen/css/field.css";
import "@culmen/css/text-field.css";
import spec from "@culmen/core/specs/text-field";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { TextField } from "./text-field.tsx";

const meta = {
  title: "Components/Forms/TextField",
  component: TextField,
  parameters: { spec },
  args: { label: "Email", description: "We only use it to reply.", type: "email" },
} satisfies Meta<typeof TextField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      <For each={spec.props.size.type}>
        {(size) => <TextField {...args} size={size} label={size} />}
      </For>
    </div>
  ),
};

export const Filled: Story = { args: { defaultValue: "ada@example.com" } };

export const Placeholder: Story = { args: { placeholder: "name@example.com" } };

export const Invalid: Story = {
  args: {
    invalid: true,
    defaultValue: "ada@",
    error: "Enter an email address, like name@example.com.",
  },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "ada@example.com" } };
