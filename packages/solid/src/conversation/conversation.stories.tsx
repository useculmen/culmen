import "@culmen/css/conversation.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/message-actions.css";
import "@culmen/css/prompt-editor.css";
import "@culmen/css/reasoning.css";
import "@culmen/css/sources.css";
import "@culmen/css/stack.css";
import "@culmen/css/suggestions.css";
import spec from "@culmen/core/specs/conversation";
import { quotePrompt, type PromptValue } from "@culmen/core";
import { createSignal, For, onSettled } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Markdown } from "../markdown/markdown.tsx";
import { Message } from "../message/message.tsx";
import { MessageActions, type MessageRating } from "../message-actions/message-actions.tsx";
import { PromptEditor } from "../prompt-editor/prompt-editor.tsx";
import { Reasoning } from "../reasoning/reasoning.tsx";
import { Sources } from "../sources/sources.tsx";
import { Stack } from "../stack/stack.tsx";
import { createReplay, ReplayButton } from "../story-support/replay.tsx";
import {
  answer,
  followUps,
  question,
  reasoning,
  sources,
  steps,
  turns,
  type Turn,
} from "../story-support/retry-chat.ts";
import { Suggestions } from "../suggestions/suggestions.tsx";
import { Conversation } from "./conversation.tsx";
import { logWidth } from "../story-support/chat-width.ts";

const Turns = (props: { turns: readonly Turn[] }) => (
  <For each={props.turns}>
    {(turn) => (
      <Message from={turn.from} author={turn.from === "user" ? "You" : "Assistant"}>
        {turn.text}
      </Message>
    )}
  </For>
);

const longChat = Array.from({ length: 8 }, () => turns).flat();

const meta = {
  title: "Components/Conversation/Conversation",
  component: Conversation,
  parameters: { spec },
  args: { "aria-label": "Conversation about retrying uploads" },
  render: (args) => (
    <Stack style={{ "inline-size": logWidth, "block-size": "20rem" }}>
      <Conversation {...args}>
        <Turns turns={turns} />
      </Conversation>
    </Stack>
  ),
} satisfies Meta<typeof Conversation>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ChatLog: Story = {};

export const StreamingReply: Story = {
  render: (args) => {
    const replay = createReplay(answer);
    return (
      <Stack align="start" style={{ "inline-size": logWidth }}>
        <ReplayButton replay={replay}>Stream the reply</ReplayButton>
        <Stack style={{ "inline-size": "100%", "block-size": "22rem" }}>
          <Conversation {...args}>
            <Turns turns={turns.slice(2)} />
            <Message from="user" author="You">
              {question}
            </Message>
            <Message author="Assistant" streaming={replay.streaming()}>
              <Markdown streaming={replay.streaming()}>{replay.text()}</Markdown>
            </Message>
          </Conversation>
        </Stack>
      </Stack>
    );
  },
};

export const VirtualLongChat: Story = {
  args: { virtual: true },
  render: (args) => (
    <Stack style={{ "inline-size": logWidth, "block-size": "20rem" }}>
      <Conversation {...args}>
        <Turns turns={longChat} />
      </Conversation>
    </Stack>
  ),
};

export const AnsweredTurn: Story = {
  render: (args) => {
    const replay = createReplay(answer);
    const [rating, setRating] = createSignal<MessageRating>(null);
    const [asked, setAsked] = createSignal<string[]>([]);
    return (
      <Stack style={{ "inline-size": logWidth, "block-size": "32rem" }}>
        <Conversation {...args}>
          <Message from="user" author="You">
            {question}
          </Message>
          <Stack gap="2">
            <Reasoning seconds={4}>{reasoning}</Reasoning>
            <Message author="Assistant" streaming={replay.streaming()}>
              <Markdown streaming={replay.streaming()}>{replay.text()}</Markdown>
            </Message>
            <Sources sources={sources("conversation")} />
            <MessageActions
              aria-label="Actions for this answer"
              copyText={answer}
              visibility="always"
              liked={rating() === "like"}
              disliked={rating() === "dislike"}
              onRetry={() => replay.start()}
              onFeedback={setRating}
            />
          </Stack>
          <For each={asked()}>
            {(text) => (
              <Message from="user" author="You">
                {text}
              </Message>
            )}
          </For>
          <Suggestions
            aria-label="Suggested follow-ups"
            items={followUps}
            onSelect={(text) => setAsked((current) => [...current, text])}
          />
        </Conversation>
      </Stack>
    );
  },
};

export const LostConnection: Story = { args: { connection: "offline" } };

export const Quoting: Story = {
  parameters: { ready: ".culmen-conversation__quote:not([hidden])" },
  render: (args) => {
    const [draft, setDraft] = createSignal<PromptValue>([]);
    let answered!: HTMLElement;
    let field!: HTMLDivElement;
    onSettled(() => {
      const [first] = answered.querySelectorAll("li");
      getSelection()?.selectAllChildren(first!);
    });
    return (
      <Stack gap="2" style={{ "inline-size": logWidth, "block-size": "28rem" }}>
        <Conversation
          {...args}
          onQuote={(text) => {
            setDraft((written) => quotePrompt(written, text));
            field.focus();
          }}
        >
          <Message from="user" author="You">
            {question}
          </Message>
          <Message ref={answered} author="Assistant">
            <Markdown>{steps}</Markdown>
          </Message>
        </Conversation>
        <PromptEditor
          ref={field}
          aria-label="Message the assistant"
          placeholder="Ask about your code"
          value={draft()}
          onValueChange={setDraft}
        />
      </Stack>
    );
  },
};
