import "@culmen/css/field.css";
import "@culmen/css/password-field.css";
import spec from "@culmen/core/specs/password-field";
import { For } from "solid-js";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { withIcons } from "../story-support/icons.tsx";
import { PasswordField } from "./password-field.tsx";

const meta = {
  title: "Components/Forms/PasswordField",
  component: PasswordField,
  decorators: [withIcons],
  parameters: { spec },
  args: { label: "Password", onValueChange: fn(), onVisibleChange: fn() },
} satisfies Meta<typeof PasswordField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      <For each={spec.props.size.type}>
        {(size) => <PasswordField {...args} size={size} label={size} />}
      </For>
    </div>
  ),
};

export const Shown: Story = {
  args: { defaultValue: "correct horse battery", defaultVisible: true },
};

export const NewPassword: Story = {
  args: {
    autocomplete: "new-password",
    description: "At least 12 characters.",
    required: true,
    invalid: true,
    defaultValue: "culmen",
    error: "Use at least 12 characters.",
  },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "correct horse" } };
