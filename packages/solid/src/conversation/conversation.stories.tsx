import "@culmen/css/conversation.css";
import spec from "@culmen/core/specs/conversation";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Conversation } from "./conversation.tsx";

const turns = [
  { from: "user", text: "Which component shows a tool the assistant runs?" },
  { from: "assistant", text: "ToolCall. It shows the state in text and its input and output." },
  { from: "user", text: "And when the tool needs my approval first?" },
  {
    from: "assistant",
    text: "ApprovalRequest. It says what will run, with which arguments, and what it affects.",
  },
];

const meta = {
  title: "AI/Conversation",
  component: Conversation,
  parameters: { spec },
  args: { "aria-label": "Conversation" },
  render: (args) => (
    <div
      style={{
        "block-size": "14rem",
        "inline-size": "22rem",
        "font-family": "var(--culmen-font-family-text)",
        color: "var(--culmen-color-fg-default)",
      }}
    >
      <Conversation {...args}>
        <For each={[...turns, ...turns]}>
          {(turn) => (
            <p style={{ margin: 0, "text-align": turn.from === "user" ? "end" : "start" }}>
              {turn.text}
            </p>
          )}
        </For>
      </Conversation>
    </div>
  ),
} satisfies Meta<typeof Conversation>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ChatLog: Story = {};

export const VirtualLongChat: Story = { args: { virtual: true } };
