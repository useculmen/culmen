import "@culmen/css/button.css";
import "@culmen/css/field.css";
import "@culmen/css/otp-field.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/otp-field";
import { useState } from "react";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button.tsx";
import { OtpField } from "./otp-field.tsx";
import type { OtpFieldProps } from "./types.ts";

const meta = {
  title: "Components/Forms/OtpField",
  component: OtpField,
  parameters: { spec },
  args: {
    label: "Verification code",
    description: "We sent a 6-digit code to your phone.",
    onValueChange: fn(),
    onComplete: fn(),
  },
} satisfies Meta<typeof OtpField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      {spec.props.size.type.map((size) => (
        <OtpField key={size} {...args} size={size} label={size} defaultValue="4829" />
      ))}
    </div>
  ),
};

export const Filled: Story = { args: { defaultValue: "482913" } };

export const FourDigits: Story = {
  args: { length: 4, groupSize: 4, description: "Check your email for the code." },
};

export const Required: Story = { args: { required: true } };

export const PartlyEntered: Story = { args: { defaultValue: "482" } };

export const Invalid: Story = {
  args: {
    invalid: true,
    defaultValue: "482910",
    error: "That code has expired. Request a new one.",
  },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "482913" } };

function VerifyAndContinueForm(args: OtpFieldProps) {
  const [code, setCode] = useState("");
  const [verified, setVerified] = useState(false);
  const wrong = code.length === 6 && !verified;
  return (
    <div className="culmen-stack" data-gap="4" style={{ inlineSize: "20rem" }}>
      <OtpField
        {...args}
        required
        description="The code is 482913 in this example."
        invalid={wrong}
        error={wrong ? "That code is not right. Check it and try again." : undefined}
        onValueChange={(next, details) => {
          setCode(next);
          setVerified(false);
          args.onValueChange?.(next, details);
        }}
        onComplete={(next) => {
          setVerified(next === "482913");
          args.onComplete?.(next);
        }}
      />
      <Button disabled={!verified}>Continue</Button>
    </div>
  );
}

export const VerifyAndContinue: Story = { render: (args) => <VerifyAndContinueForm {...args} /> };
