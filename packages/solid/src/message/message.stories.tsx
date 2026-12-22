import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/message-actions.css";
import "@culmen/css/reasoning.css";
import "@culmen/css/sources.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/message";
import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Markdown } from "../markdown/markdown.tsx";
import { MessageActions, type MessageRating } from "../message-actions/message-actions.tsx";
import { Reasoning } from "../reasoning/reasoning.tsx";
import { Sources } from "../sources/sources.tsx";
import { Stack } from "../stack/stack.tsx";
import { createReplay, ReplayButton } from "../story-support/replay.tsx";
import { answer, question, reasoning, sources, summary } from "../story-support/retry-chat.ts";
import { Message } from "./message.tsx";
import { withIcons } from "../story-support/icons.tsx";

const meta = {
  title: "AI/Message",
  decorators: [withIcons],
  component: Message,
  parameters: { spec },
  args: { author: "Assistant", children: summary },
  render: (args) => (
    <Stack style={{ "inline-size": "22rem" }}>
      <Message {...args} />
    </Stack>
  ),
} satisfies Meta<typeof Message>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FromAssistant: Story = {};

export const FromUser: Story = { args: { from: "user", author: "You", children: question } };

export const Exchange: Story = {
  render: () => (
    <Stack gap="4" style={{ "inline-size": "22rem" }}>
      <Message from="user" author="You">
        {question}
      </Message>
      <Message author="Assistant">{summary}</Message>
    </Stack>
  ),
};

export const WaitingForFirstToken: Story = { args: { streaming: true, children: undefined } };

export const StreamingReply: Story = {
  render: () => {
    const replay = createReplay(answer);
    return (
      <Stack gap="4" align="start" style={{ "inline-size": "22rem" }}>
        <ReplayButton replay={replay}>Stream the reply</ReplayButton>
        <Message author="Assistant" streaming={replay.streaming()}>
          <Markdown streaming={replay.streaming()}>{replay.text()}</Markdown>
        </Message>
      </Stack>
    );
  },
};

export const LongUnbrokenText: Story = {
  args: {
    from: "user",
    author: "You",
    children:
      "It fails with UploadError at https://uploads.example.com/v2/files/9f8c2a7e4b1d4c6e8a3f5b7d9e1c3a5b/parts/0001?expires=1766224800",
  },
};

export const AnswerWithReasoningAndSources: Story = {
  parameters: { screenshot: { width: 414, height: 1160 } },
  render: () => {
    const replay = createReplay(answer);
    const [rating, setRating] = createSignal<MessageRating>(null);
    return (
      <Stack gap="4" style={{ "inline-size": "22rem" }}>
        <Message from="user" author="You">
          {question}
        </Message>
        <Stack gap="2">
          <Reasoning seconds={4}>{reasoning}</Reasoning>
          <Message author="Assistant" streaming={replay.streaming()}>
            <Markdown streaming={replay.streaming()}>{replay.text()}</Markdown>
          </Message>
          <Sources sources={sources("message")} />
          <MessageActions
            aria-label="Actions for this answer"
            copyText={answer}
            liked={rating() === "like"}
            disliked={rating() === "dislike"}
            onRetry={() => replay.start()}
            onFeedback={setRating}
          />
        </Stack>
      </Stack>
    );
  },
};
