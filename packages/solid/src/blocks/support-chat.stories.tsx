import "@culmen/css/avatar.css";
import "@culmen/css/card.css";
import "@culmen/css/chat-widget.css";
import "@culmen/css/conversation.css";
import "@culmen/css/description-list.css";
import "@culmen/css/heading.css";
import "@culmen/css/link-list.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/message-actions.css";
import "@culmen/css/prompt-input.css";
import "@culmen/css/sources.css";
import "@culmen/css/stack.css";
import "@culmen/css/suggestions.css";
import "@culmen/css/text.css";
import {
  customer,
  firstConversations,
  order,
  person,
  suggestions,
  withMessage,
  writeReply,
  type SupportConversation,
  type SupportMessage,
  type SupportStart,
} from "@culmen/conformance/samples/support-chat";
import { addIcon } from "@culmen/icons";
import type { JSX } from "@solidjs/web";
import { createSignal, For, onCleanup, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Avatar } from "../avatar/avatar.tsx";
import { Card } from "../card/card.tsx";
import { ChatWidget } from "../chat-widget/chat-widget.tsx";
import { Conversation } from "../conversation/conversation.tsx";
import { DescriptionList } from "../description-list/description-list.tsx";
import { Heading } from "../heading/heading.tsx";
import { LinkList } from "../link-list/link-list.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { MessageActions, type MessageRating } from "../message-actions/message-actions.tsx";
import { Message } from "../message/message.tsx";
import { PromptInput } from "../prompt-input/prompt-input.tsx";
import { Sources } from "../sources/sources.tsx";
import { Stack } from "../stack/stack.tsx";
import { Suggestions } from "../suggestions/suggestions.tsx";
import { Text } from "../text/text.tsx";

const OrderPage = () => (
  <main
    style={{
      "box-sizing": "border-box",
      "min-block-size": "100dvh",
      padding: "2rem",
      "padding-inline-end": "calc(2rem + var(--culmen-chat-widget-space))",
      background: "var(--culmen-color-bg-canvas)",
      color: "var(--culmen-color-fg-default)",
      "font-family": "var(--culmen-font-family-text)",
    }}
  >
    <Stack gap="6" style={{ "max-inline-size": "36rem" }}>
      <Heading level={1} size="xl">
        Order 2841
      </Heading>
      <Card title="On its way" headingLevel={2} description="Left our warehouse this morning.">
        <DescriptionList items={order} />
      </Card>
    </Stack>
  </main>
);

function Home(props: {
  conversations: readonly SupportConversation[];
  onOpen: (id: string) => void;
  onAsk: (question: string) => void;
}) {
  return (
    <Stack gap="6" style={{ padding: "1.5rem 1rem" }}>
      <Heading level={3} size="lg">
        Hi Ada, how can we help?
      </Heading>
      <Suggestions aria-label="Common questions" items={suggestions} onSelect={props.onAsk} />
      <Stack gap="2">
        <Text tone="muted" size="sm">
          Recent conversations
        </Text>
        <LinkList.Root aria-label="Recent conversations" style={{ "margin-inline": "-0.75rem" }}>
          <For each={props.conversations} keyed={(conversation) => conversation.id}>
            {(conversation) => (
              <LinkList.Item
                href={`#${conversation().id}`}
                onClick={(event: MouseEvent) => {
                  event.preventDefault();
                  props.onOpen(conversation().id);
                }}
              >
                {conversation().title}
              </LinkList.Item>
            )}
          </For>
        </LinkList.Root>
      </Stack>
    </Stack>
  );
}

function Reply(props: { message: SupportMessage; streaming: boolean; last: boolean }) {
  const [rating, setRating] = createSignal<MessageRating>(null);
  return (
    <Stack gap="2">
      <Message
        author={props.message.author}
        streaming={props.streaming}
        avatar={
          <Show when={props.message.author === person}>
            <Avatar name={person} size="sm" />
          </Show>
        }
      >
        <Markdown streaming={props.streaming}>{props.message.text}</Markdown>
      </Message>
      <Show when={props.message.sources}>{(sources) => <Sources sources={[...sources()]} />}</Show>
      <Show when={props.last && !props.streaming && props.message.author !== person}>
        <MessageActions
          aria-label="Actions for this answer"
          copyText={props.message.text}
          visibility="always"
          liked={rating() === "like"}
          disliked={rating() === "dislike"}
          onFeedback={setRating}
        />
      </Show>
    </Stack>
  );
}

function SupportChat(props: { start: SupportStart }): JSX.Element {
  const start = untrack(() => props.start);
  const [conversations, setConversations] = createSignal(firstConversations);
  const [shown, setShown] = createSignal<string | undefined>(start.conversation);
  const [open, setOpen] = createSignal(start.open);
  const [unread, setUnread] = createSignal(start.open ? 0 : 1);
  const [writing, setWriting] = createSignal<string>();
  let stop: (() => void) | undefined;
  let isOpen = start.open;
  let asked = 0;
  onCleanup(() => stop?.());

  const conversation = () => conversations().find(({ id }) => id === shown());

  const ask = (question: string) => {
    stop?.();
    asked += 1;
    const id = shown() ?? `question-${asked}`;
    const reply = `reply-${asked}`;
    setShown(id);
    setWriting(reply);
    setConversations((all) =>
      withMessage(all, id, { id: `asked-${asked}`, author: customer, text: question }),
    );
    stop = writeReply(question, reply, (message, isDone) => {
      setConversations((all) => withMessage(all, id, message));
      if (!isDone) return;
      setWriting(undefined);
      if (!isOpen) setUnread((count) => count + 1);
    });
  };

  return (
    <>
      <OrderPage />
      <ChatWidget
        title={conversation()?.title ?? "Support"}
        description="Usually answers in a minute"
        launcherLabel="Help"
        greeting="Questions about your order? Ask here."
        dockable
        open={open()}
        onOpenChange={(next) => {
          isOpen = next;
          setOpen(next);
          if (next) setUnread(0);
        }}
        {...(start.view && { defaultView: start.view })}
        unread={unread()}
        onBack={conversation() ? () => setShown(undefined) : undefined}
        actions={
          conversation()
            ? [
                {
                  id: "new",
                  label: "New conversation",
                  icon: addIcon,
                  onSelect: () => setShown(undefined),
                },
              ]
            : []
        }
        footer={
          <PromptInput
            aria-label="Your question"
            placeholder="Ask a question"
            streaming={writing() !== undefined}
            onSubmit={ask}
            onStop={() => {
              stop?.();
              setWriting(undefined);
            }}
          />
        }
      >
        <Show
          when={conversation()}
          fallback={<Home conversations={conversations()} onOpen={setShown} onAsk={ask} />}
        >
          {(current) => (
            <Conversation aria-label={current().title}>
              <For each={current().messages} keyed={(message) => message.id}>
                {(message) => (
                  <Show
                    when={message().author === customer}
                    fallback={
                      <Reply
                        message={message()}
                        streaming={message().id === writing()}
                        last={message().id === current().messages.at(-1)?.id}
                      />
                    }
                  >
                    <Message from="user" author={customer}>
                      {message().text}
                    </Message>
                  </Show>
                )}
              </For>
            </Conversation>
          )}
        </Show>
      </ChatWidget>
    </>
  );
}

const meta = {
  title: "Blocks/Support chat",
  parameters: {
    screenshot: { width: 1100, height: 720 },
    layout: "fullscreen",
    docs: { story: { height: "48rem", inline: false } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const SupportChatClosed: Story = {
  render: () => <SupportChat start={{ open: false }} />,
};

export const SupportChatHome: Story = {
  parameters: { phoneHeight: 720 },
  render: () => <SupportChat start={{ open: true }} />,
};

export const SupportChatAnswered: Story = {
  parameters: { phoneHeight: 720 },
  render: () => <SupportChat start={{ open: true, conversation: "delivery" }} />,
};

export const SupportChatLarge: Story = {
  render: () => <SupportChat start={{ open: true, conversation: "delivery", view: "large" }} />,
};

export const SupportChatDocked: Story = {
  render: () => <SupportChat start={{ open: true, conversation: "delivery", view: "side" }} />,
};
