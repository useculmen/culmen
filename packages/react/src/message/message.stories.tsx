import "@culmen/css/avatar.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/message-actions.css";
import "@culmen/css/reactions.css";
import "@culmen/css/reasoning.css";
import "@culmen/css/sources.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/message";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar } from "../avatar/index.ts";
import { Markdown } from "../markdown/markdown.tsx";
import { MessageActions } from "../message-actions/message-actions.tsx";
import type { MessageRating } from "../message-actions/types.ts";
import { Reactions } from "../reactions/reactions.tsx";
import { Reasoning } from "../reasoning/reasoning.tsx";
import { Sources } from "../sources/sources.tsx";
import { ReplayButton, useReplay } from "../story-support/replay.tsx";
import { Stack } from "../stack/stack.tsx";
import {
  answer,
  question,
  reasoning,
  sources,
  summary,
} from "@culmen/conformance/samples/retry-chat";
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

export const StreamingReply: Story = {
  render: () => {
    const replay = useReplay(answer);
    return (
      <Stack gap="4" align="start" style={{ inlineSize: chatWidth }}>
        <ReplayButton replay={replay}>Stream the reply</ReplayButton>
        <Message author="Assistant" streaming={replay.streaming}>
          <Markdown streaming={replay.streaming}>{replay.text}</Markdown>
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
    const replay = useReplay(answer);
    const [rating, setRating] = useState<MessageRating>(null);
    return (
      <Stack gap="4" style={{ inlineSize: chatWidth }}>
        <Message from="user" author="You">
          {question}
        </Message>
        <Stack gap="2">
          <Reasoning seconds={4}>{reasoning}</Reasoning>
          <Message author="Assistant" streaming={replay.streaming}>
            <Markdown streaming={replay.streaming}>{replay.text}</Markdown>
          </Message>
          <Sources sources={sources("message")} />
          <MessageActions
            aria-label="Actions for this answer"
            copyText={answer}
            liked={rating === "like"}
            disliked={rating === "dislike"}
            onRetry={() => replay.start()}
            onFeedback={setRating}
          />
        </Stack>
      </Stack>
    );
  },
};

export const FromSeveralPeople: Story = {
  render: () => (
    <Stack gap="2" style={{ maxInlineSize: "36rem" }}>
      <Message
        from="person"
        author="Ada Lindqvist"
        avatar={<Avatar name="Ada Lindqvist" presence="online" />}
        time="2026-10-14T09:05:00"
        edited
        replies={3}
        onOpenReplies={() => {}}
      >
        The upload retry is on staging. Can someone try it with a slow connection?
        <Reactions
          reactions={[{ emoji: "✅", label: "Done", by: ["Lin"], mine: true }]}
          onReact={() => {}}
        />
      </Message>
      <Message
        from="person"
        author="Ada Lindqvist"
        avatar={<Avatar name="Ada Lindqvist" presence="online" />}
        time="2026-10-14T09:06:00"
        continued
      >
        It waits longer after each attempt.
      </Message>
      <Message
        from="person"
        author="Release agent"
        avatar={<Avatar name="Release agent" />}
        time="2026-10-14T09:12:00"
      >
        I tried it 40 times on a slow connection. Every file arrived.
        <MessageActions
          aria-label="Actions for the message from Release agent"
          visibility="always"
          copyText="I tried it 40 times on a slow connection. Every file arrived."
          onRetry={() => {}}
        />
      </Message>
    </Stack>
  ),
};
