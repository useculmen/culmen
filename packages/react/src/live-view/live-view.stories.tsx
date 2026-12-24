import "@culmen/css/live-view.css";
import "@culmen/css/text-field.css";
import spec from "@culmen/core/specs/live-view";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button.tsx";
import { RemotePicture, useRemotePage } from "../story-support/remote-page.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { LiveView } from "./live-view.tsx";
import type { LiveViewProps } from "./types.ts";

function OrderForm() {
  return (
    <form
      style={{ display: "grid", gap: "0.75rem", padding: "1rem", maxInlineSize: "20rem" }}
      onSubmit={(event) => event.preventDefault()}
    >
      <TextField label="Part number" defaultValue="VX-2041" />
      <TextField label="Pieces" defaultValue="120" inputMode="numeric" />
      <div>
        <Button type="submit" size="sm">
          Place order
        </Button>
      </div>
    </form>
  );
}

function RemoteOrder(props: LiveViewProps) {
  const { tree, focused, send, run } = useRemotePage();
  return (
    <LiveView
      {...props}
      tree={tree}
      focused={focused}
      onScreenInput={send}
      onControlChange={(control) => run(control === "person")}
    >
      <RemotePicture tree={tree} />
    </LiveView>
  );
}

const meta = {
  title: "Components/Agents/LiveView",
  component: LiveView,
  parameters: { spec },
  args: {
    title: "Supplier portal",
    address: "portal.example.com/orders/new",
    agent: "Order agent",
    onControlChange: fn(),
  },
  render: (args) => (
    <div style={{ inlineSize: "min(40rem, 100vw - 2rem)" }}>
      <LiveView {...args}>
        <OrderForm />
      </LiveView>
    </div>
  ),
} satisfies Meta<typeof LiveView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AgentWorks: Story = {
  args: { activity: "Filling in the number of pieces", pointer: { x: 0.2, y: 0.52 } },
};

export const PersonInControl: Story = { args: { defaultControl: "person" } };

export const PageToRead: Story = {
  args: { activity: "Looking for the number of pieces" },
  render: (args) => (
    <div style={{ inlineSize: "min(40rem, 100vw - 2rem)" }}>
      <RemoteOrder {...args} />
    </div>
  ),
};

export const Failed: Story = { args: { status: "failed", onRetry: fn() } };
