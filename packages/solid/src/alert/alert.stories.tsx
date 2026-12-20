import "@culmen/css/alert.css";
import spec from "@culmen/core/specs/alert";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Alert } from "./alert.tsx";

const copy = {
  neutral: ["Scheduled maintenance", "The dashboard is read-only on Sunday from 2 to 3 AM."],
  accent: ["New reports", "Export any table as CSV from its menu."],
  success: ["Plan updated", "Your team now has ten seats."],
  warning: ["Storage almost full", "You have used 92% of your space."],
  danger: ["Payment failed", "Update your card to keep your plan."],
} as const;

const meta = {
  title: "Components/Feedback/Alert",
  component: Alert.Root,
  parameters: { spec },
} satisfies Meta<typeof Alert.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Variants: Story = {
  render: () => (
    <div
      style={{
        display: "flex",
        "flex-direction": "column",
        gap: "0.75rem",
        "inline-size": "22rem",
      }}
    >
      <For each={spec.props.variant.type}>
        {(variant) => (
          <Alert.Root variant={variant}>
            <Alert.Title>{copy[variant][0]}</Alert.Title>
            <Alert.Description>{copy[variant][1]}</Alert.Description>
          </Alert.Root>
        )}
      </For>
    </div>
  ),
};
