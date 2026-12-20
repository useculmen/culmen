import "@culmen/css/button.css";
import "@culmen/css/message-actions.css";
import spec from "@culmen/core/specs/message-actions";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { MessageActions } from "./message-actions.tsx";

const meta = {
  title: "AI/MessageActions",
  component: MessageActions,
  parameters: { spec },
  args: {
    "aria-label": "Actions for this answer",
    copyText: "Streaming Markdown settles every block but the last.",
    onRetry: fn(),
    onFeedback: fn(),
  },
} satisfies Meta<typeof MessageActions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Liked: Story = { args: { liked: true } };
