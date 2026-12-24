import "@culmen/css/message.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/message";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stack } from "../stack/stack.tsx";
import { question, summary } from "@culmen/conformance/samples/retry-chat";
import { Message } from "./message.tsx";
import { chatWidth } from "@culmen/conformance/samples/chat-width";

const meta = {
  title: "Components/Conversation/Message",
  component: Message,
  parameters: { spec },
  args: { author: "Assistant", children: summary },
  render: (args) => (
    <Stack style={{ inlineSize: chatWidth }}>
      <Message {...args} />
    </Stack>
  ),
} satisfies Meta<typeof Message>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FromAssistant: Story = {};

export const FromUser: Story = { args: { from: "user", author: "You", children: question } };

export const Sending: Story = {
  args: { from: "user", author: "You", children: question, status: "sending" },
};

export const Failed: Story = {
  render: () => {
    const [status, setStatus] = useState<"sending" | "failed" | undefined>("failed");
    const retry = () => {
      setStatus("sending");
      setTimeout(() => setStatus(undefined), 1500);
    };
    return (
      <Stack style={{ inlineSize: "22rem" }}>
        <Message
          from="user"
          author="You"
          status={status}
          error="Not sent. You are offline."
          onRetry={retry}
        >
          {question}
        </Message>
      </Stack>
    );
  },
};

export const Exchange: Story = {
  render: () => (
    <Stack gap="4" style={{ inlineSize: chatWidth }}>
      <Message from="user" author="You">
        {question}
      </Message>
      <Message author="Assistant">{summary}</Message>
    </Stack>
  ),
};

export const WaitingForFirstToken: Story = { args: { streaming: true, children: undefined } };

export const LongUnbrokenText: Story = {
  args: {
    from: "user",
    author: "You",
    children:
      "It fails with UploadError at https://uploads.example.com/v2/files/9f8c2a7e4b1d4c6e8a3f5b7d9e1c3a5b/parts/0001?expires=1766224800",
  },
};
