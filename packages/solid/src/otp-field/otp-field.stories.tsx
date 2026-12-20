import "@culmen/css/field.css";
import "@culmen/css/otp-field.css";
import spec from "@culmen/core/specs/otp-field";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { OtpField } from "./otp-field.tsx";

const meta = {
  title: "Components/Forms/OtpField",
  component: OtpField,
  parameters: { spec },
  args: { label: "Verification code", description: "We sent a 6-digit code to your phone." },
} satisfies Meta<typeof OtpField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      <For each={spec.props.size.type}>
        {(size) => <OtpField {...args} size={size} label={size} defaultValue="4829" />}
      </For>
    </div>
  ),
};

export const Filled: Story = { args: { defaultValue: "482913" } };

export const FourDigits: Story = {
  args: { length: 4, groupSize: 4, description: "Check your email for the code." },
};

export const Invalid: Story = {
  args: {
    invalid: true,
    defaultValue: "482910",
    error: "That code has expired. Request a new one.",
  },
};

export const Disabled: Story = { args: { disabled: true } };
