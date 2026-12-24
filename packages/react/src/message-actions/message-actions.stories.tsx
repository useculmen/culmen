import "@culmen/css/icon-button.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/message-actions.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/message-actions";
import { editIcon, pinIcon } from "@culmen/icons";
import { useState } from "react";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Markdown } from "../markdown/markdown.tsx";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { useReplay } from "../story-support/replay.tsx";
import { answer, question, summary, turns } from "@culmen/conformance/samples/retry-chat";
import { MessageActions } from "./message-actions.tsx";
import type { MessageRating } from "./types.ts";
import { chatWidth } from "@culmen/conformance/samples/chat-width";

const meta = {
  title: "Components/Conversation/MessageActions",
  component: MessageActions,
  parameters: { spec },
  args: {
    "aria-label": "Actions for this answer",
    copyText: summary,
    onRetry: fn(),
    onFeedback: fn(),
    visibility: "always",
  },
} satisfies Meta<typeof MessageActions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Liked: Story = { args: { liked: true } };

export const Disliked: Story = { args: { disliked: true } };

export const OwnActions: Story = {
  render: () => (
    <MessageActions
      aria-label="Actions for your message"
      visibility="always"
      copyText={question}
      actions={[
        { icon: editIcon, label: "Edit", onSelect: () => {} },
        { icon: pinIcon, label: "Pin", onSelect: () => {} },
      ]}
    />
  ),
};

export const RatingToggles: Story = {
  render: (args) => {
    const [rating, setRating] = useState<MessageRating>(null);
    return (
      <MessageActions
        {...args}
        liked={rating === "like"}
        disliked={rating === "dislike"}
        onFeedback={(next) => {
          setRating(next);
          args.onFeedback?.(next);
        }}
      />
    );
  },
};

export const UnderTheAnswer: Story = {
  render: (args) => {
    const replay = useReplay(answer);
    const [rating, setRating] = useState<MessageRating>(null);
    return (
      <Stack gap="4" style={{ inlineSize: chatWidth }}>
        <Message from="user" author="You">
          {question}
        </Message>
        <Stack gap="2">
          <Message author="Assistant" streaming={replay.streaming}>
            <Markdown streaming={replay.streaming}>{replay.text}</Markdown>
          </Message>
          <MessageActions
            {...args}
            copyText={answer}
            liked={rating === "like"}
            disliked={rating === "dislike"}
            onRetry={() => {
              replay.start();
              args.onRetry?.();
            }}
            onFeedback={(next) => {
              setRating(next);
              args.onFeedback?.(next);
            }}
          />
        </Stack>
      </Stack>
    );
  },
};

export const OlderAnswersOnHover: Story = {
  render: (args) => (
    <Stack gap="4" style={{ inlineSize: chatWidth }}>
      {turns.map((turn, index) =>
        turn.from === "user" ? (
          <Message key={turn.text} from="user" author="You">
            {turn.text}
          </Message>
        ) : (
          <Stack key={turn.text} gap="2">
            <Message author="Assistant">{turn.text}</Message>
            <MessageActions
              {...args}
              aria-label={`Actions for answer ${(index + 1) / 2}`}
              copyText={turn.text}
              visibility={index === turns.length - 1 ? "always" : "hover"}
            />
          </Stack>
        ),
      )}
    </Stack>
  ),
};
