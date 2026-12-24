import "@culmen/css/alert.css";
import "@culmen/css/button.css";
import "@culmen/css/link.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/alert";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Link } from "../link/link.tsx";
import { Stack } from "../stack/stack.tsx";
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
  component: Alert,
  parameters: { spec },
  args: { title: copy.neutral[0], description: copy.neutral[1] },
} satisfies Meta<typeof Alert>;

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
          <Alert variant={variant} title={copy[variant][0]} description={copy[variant][1]} />
        )}
      </For>
    </div>
  ),
};

export const AnnouncedWithAction: Story = {
  render: () => (
    <div style={{ "inline-size": "22rem" }}>
      <Alert.Root variant="danger" role="alert">
        <Alert.Title>Payment failed</Alert.Title>
        <Alert.Description>
          Your card was declined. <Link href="#billing">Update your card</Link> to keep your plan.
        </Alert.Description>
      </Alert.Root>
    </div>
  ),
};

export const WithActions: Story = {
  render: () => (
    <div style={{ "inline-size": "22rem" }}>
      <Alert
        variant="danger"
        title={copy.danger[0]}
        description={copy.danger[1]}
        actions={
          <>
            <Button size="sm" danger>
              Update card
            </Button>
            <Button size="sm" variant="ghost">
              Remind me later
            </Button>
          </>
        }
        onClose={() => {}}
      />
    </div>
  ),
};

export const OwnOrNoIcon: Story = {
  render: () => (
    <Stack gap="3" style={{ "inline-size": "22rem" }}>
      <Alert.Root variant="accent" icon="generate">
        <Alert.Title>New reports</Alert.Title>
        <Alert.Description>Export any table as CSV from its menu.</Alert.Description>
      </Alert.Root>
      <Alert.Root icon={false}>
        <Alert.Title>Scheduled maintenance</Alert.Title>
        <Alert.Description>The dashboard is read-only on Sunday from 2 to 3 AM.</Alert.Description>
      </Alert.Root>
    </Stack>
  ),
};

export const LongContent: Story = {
  render: () => (
    <Stack gap="3" style={{ "inline-size": "16rem" }}>
      <Alert.Root variant="warning">
        <Alert.Title>Storage is almost full for the whole design systems workspace</Alert.Title>
        <Alert.Description>
          You have used 92% of the 500 GB included in your plan. Remove old exports or ask an owner
          to add space before uploads stop on the first of the month.
        </Alert.Description>
      </Alert.Root>
      <Alert.Root variant="accent">
        <Alert.Description>
          Reports can now be exported as CSV from the menu of any table.
        </Alert.Description>
      </Alert.Root>
    </Stack>
  ),
};
