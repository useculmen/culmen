import "@culmen/css/captions.css";
import spec from "@culmen/core/specs/captions";
import type { ChatMessage } from "@culmen/core";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Captions } from "./captions.tsx";

const say = (id: string, from: ChatMessage["from"], text: string): ChatMessage => ({
  id,
  from,
  parts: [{ type: "text", id, text, streaming: false }],
});

const meta = {
  title: "Components/Conversation/Captions",
  component: Captions,
  parameters: { spec },
  args: {
    messages: [
      say("1", "user", "Which invoices are still open?"),
      say("2", "assistant", "Three invoices are open. The oldest one is from March."),
    ],
  },
  render: (args) => (
    <div style={{ "inline-size": "min(32rem, 100vw - 2rem)" }}>
      <Captions {...args} />
    </div>
  ),
} satisfies Meta<typeof Captions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const TwoTurns: Story = {};

export const LongAnswer: Story = {
  args: {
    messages: [
      say("1", "user", "Tell me about each of them."),
      say(
        "2",
        "assistant",
        "The first one is for the office chairs, and it was due on the third of March. The second one is for cleaning. It is due next week, so there is no hurry. The last one is for the new laptops, and the supplier has sent two reminders already.",
      ),
    ],
  },
};
