import "@culmen/css/conversation.css";
import "@culmen/css/conversation-window.css";
import spec from "@culmen/core/specs/conversation-window";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ConversationWindow } from "./conversation-window.tsx";

const turns = Array.from({ length: 1000 }, (_, index) => ({
  id: String(index),
  from: index % 2 === 0 ? "user" : "assistant",
  text:
    index % 2 === 0
      ? `Question ${index / 2 + 1}: which component fits here?`
      : `Answer ${(index + 1) / 2}: ConversationWindow keeps only the turns near the view in the page.`,
}));

const meta = {
  title: "AI/ConversationWindow",
  component: ConversationWindow,
  parameters: { spec },
  args: {
    "aria-label": "Conversation",
    items: turns,
    itemKey: (turn: (typeof turns)[number]) => turn.id,
    children: (turn: (typeof turns)[number]) => (
      <p style={{ margin: 0, "text-align": turn.from === "user" ? "end" : "start" }}>{turn.text}</p>
    ),
  },
  render: (args) => (
    <div
      style={{
        "block-size": "14rem",
        "inline-size": "22rem",
        "font-family": "var(--culmen-font-family-text)",
        color: "var(--culmen-color-fg-default)",
      }}
    >
      <ConversationWindow {...args} />
    </div>
  ),
} satisfies Meta<typeof ConversationWindow<(typeof turns)[number]>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ThousandTurns: Story = {};
