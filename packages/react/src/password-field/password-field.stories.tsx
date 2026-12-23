import "@culmen/css/field.css";
import "@culmen/css/password-field.css";
import spec from "@culmen/core/specs/password-field";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { PasswordField } from "./password-field.tsx";

const meta = {
  title: "Components/Forms/PasswordField",
  component: PasswordField,
  parameters: { spec },
  args: { label: "Password", onValueChange: fn(), onVisibleChange: fn() },
} satisfies Meta<typeof PasswordField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      {spec.props.size.type.map((size) => (
        <PasswordField key={size} {...args} size={size} label={size} />
      ))}
    </div>
  ),
};

export const Shown: Story = {
  args: { defaultValue: "correct horse battery", defaultVisible: true },
};

export const NewPassword: Story = {
  args: {
    autoComplete: "new-password",
    description: "At least 12 characters.",
    required: true,
    invalid: true,
    defaultValue: "culmen",
    error: "Use at least 12 characters.",
  },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "correct horse" } };
