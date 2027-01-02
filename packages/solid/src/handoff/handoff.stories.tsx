import "@culmen/css/handoff.css";
import spec from "@culmen/core/specs/handoff";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Handoff } from "./handoff.tsx";

const meta = {
  title: "Components/Agents/Handoff",
  component: Handoff,
  parameters: { spec },
  args: {
    title: "Sign in to the supplier portal",
    from: "Order agent",
    description:
      "The portal asks for a code from your phone. The order is filled in and not sent yet.",
    onStatusChange: fn(),
  },
  render: (args) => (
    <div style={{ "inline-size": "min(28rem, 100vw - 2rem)" }}>
      <Handoff {...args} />
    </div>
  ),
} satisfies Meta<typeof Handoff>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WaitingForYou: Story = {};

export const TakenOver: Story = { args: { defaultStatus: "running" } };

export const GivenBack: Story = {
  args: { status: "done", note: "Signed in. The portal remembers this browser for 30 days." },
};

export const BetweenAgents: Story = {
  args: {
    title: "Pay the open invoice",
    to: "Payments agent",
    status: "running",
    description: "Invoice 2041 is approved up to €4,800.",
  },
};
