import "@culmen/css/live-view.css";
import "@culmen/css/text-field.css";
import spec from "@culmen/core/specs/live-view";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { createRemotePage, RemotePicture } from "../story-support/remote-page.tsx";
import { LiveView } from "./live-view.tsx";

function OrderForm() {
  return (
    <form
      style={{ display: "grid", gap: "0.75rem", padding: "1rem", "max-inline-size": "20rem" }}
      onSubmit={(event) => event.preventDefault()}
    >
      <TextField label="Part number" defaultValue="VX-2041" />
      <TextField label="Pieces" defaultValue="120" inputmode="numeric" />
      <div>
        <Button type="submit" size="sm">
          Place order
        </Button>
      </div>
    </form>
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
    <div style={{ "inline-size": "min(40rem, 100vw - 2rem)" }}>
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
  render: (args) => {
    const page = createRemotePage();
    return (
      <div style={{ "inline-size": "min(40rem, 100vw - 2rem)" }}>
        <LiveView
          {...args}
          tree={page.tree()}
          focused={page.focused()}
          onScreenInput={page.send}
          onControlChange={(control) => page.run(control === "person")}
        >
          <RemotePicture tree={page.tree()} />
        </LiveView>
      </div>
    );
  },
};

export const Failed: Story = { args: { status: "failed", onRetry: fn() } };
