import "@culmen/css/message.css";
import spec from "@culmen/core/specs/message";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Message } from "./message.tsx";

const meta = {
  title: "AI/Message",
  component: Message,
  parameters: { spec },
  args: {
    author: "Assistant",
    children: "Culmen renders each turn as an article, so its author and content stay together.",
  },
  render: (args) => (
    <div style={{ "inline-size": "22rem" }}>
      <Message {...args} />
    </div>
  ),
} satisfies Meta<typeof Message>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FromAssistant: Story = {};

export const Exchange: Story = {
  render: () => (
    <div style={{ "inline-size": "22rem", display: "grid", gap: "1rem" }}>
      <Message from="user" author="You">
        How do I keep a chat scrolled to the newest reply?
      </Message>
      <Message author="Assistant">
        Follow new output only while the reader is at the bottom, and offer a button to jump back
        once they scroll away.
      </Message>
    </div>
  ),
};

export const StreamingReply: Story = { args: { streaming: true, children: undefined } };
