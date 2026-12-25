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
import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar } from "../avatar/index.ts";
import { Card } from "../card/index.ts";
import { ChatWidget } from "../chat-widget/chat-widget.tsx";
import { Conversation } from "../conversation/conversation.tsx";
import { DescriptionList } from "../description-list/index.ts";
import { Heading } from "../heading/heading.tsx";
import { LinkList } from "../link-list/index.ts";
import { Markdown } from "../markdown/markdown.tsx";
import { MessageActions } from "../message-actions/message-actions.tsx";
import type { MessageRating } from "../message-actions/types.ts";
import { Message } from "../message/message.tsx";
import { PromptInput } from "../prompt-input/prompt-input.tsx";
import { Sources } from "../sources/sources.tsx";
import { Stack } from "../stack/stack.tsx";
import { Suggestions } from "../suggestions/suggestions.tsx";
import { Text } from "../text/text.tsx";

const OrderPage = () => (
  <main
    style={{
      boxSizing: "border-box",
      minBlockSize: "100dvh",
      padding: "2rem",
      paddingInlineEnd: "calc(2rem + var(--culmen-chat-widget-space))",
      background: "var(--culmen-color-bg-canvas)",
      color: "var(--culmen-color-fg-default)",
      fontFamily: "var(--culmen-font-family-text)",
    }}
  >
    <Stack gap="6" style={{ maxInlineSize: "36rem" }}>
      <Heading level={1} size="xl">
        Order 2841
      </Heading>
      <Card title="On its way" headingLevel={2} description="Left our warehouse this morning.">
        <DescriptionList items={order} />
      </Card>
    </Stack>
  </main>
);

interface HomeProps {
  conversations: readonly SupportConversation[];
  onOpen: (id: string) => void;
  onAsk: (question: string) => void;
}

function Home({ conversations, onOpen, onAsk }: HomeProps) {
  return (
    <Stack gap="6" style={{ padding: "1.5rem 1rem" }}>
      <Heading level={3} size="lg">
        Hi Ada, how can we help?
      </Heading>
      <Suggestions aria-label="Common questions" items={suggestions} onSelect={onAsk} />
      <Stack gap="2">
        <Text tone="muted" size="sm">
          Recent conversations
        </Text>
        <LinkList.Root aria-label="Recent conversations" style={{ marginInline: "-0.75rem" }}>
          {conversations.map(({ id, title }) => (
            <LinkList.Item
              key={id}
              href={`#${id}`}
              onClick={(event) => {
                event.preventDefault();
                onOpen(id);
              }}
            >
              {title}
            </LinkList.Item>
          ))}
        </LinkList.Root>
      </Stack>
    </Stack>
  );
}

interface ReplyProps {
  message: SupportMessage;
  isStreaming: boolean;
  isLast: boolean;
}

function Reply({ message, isStreaming, isLast }: ReplyProps) {
  const [rating, setRating] = useState<MessageRating>(null);
  const isPerson = message.author === person;
  return (
    <Stack gap="2">
      <Message
        author={message.author}
        streaming={isStreaming}
        avatar={isPerson && <Avatar name={person} size="sm" />}
      >
        <Markdown streaming={isStreaming}>{message.text}</Markdown>
      </Message>
      {message.sources && <Sources sources={[...message.sources]} />}
      {isLast && !isStreaming && !isPerson && (
        <MessageActions
          aria-label="Actions for this answer"
          copyText={message.text}
          visibility="always"
          liked={rating === "like"}
          disliked={rating === "dislike"}
          onFeedback={setRating}
        />
      )}
    </Stack>
  );
}

function SupportChat({ start }: { start: SupportStart }) {
  const [conversations, setConversations] = useState(firstConversations);
  const [shown, setShown] = useState(start.conversation);
  const [open, setOpen] = useState(start.open);
  const [unread, setUnread] = useState(start.open ? 0 : 1);
  const [writing, setWriting] = useState<string>();
  const stop = useRef(() => {});
  const asked = useRef(0);
  const isOpen = useRef(start.open);
  useEffect(() => () => stop.current(), []);

  const conversation = conversations.find(({ id }) => id === shown);

  const ask = (question: string) => {
    stop.current();
    asked.current += 1;
    const id = shown ?? `question-${asked.current}`;
    const reply = `reply-${asked.current}`;
    const prompt = { id: `asked-${asked.current}`, author: customer, text: question };
    setShown(id);
    setWriting(reply);
    setConversations((all) => withMessage(all, id, prompt));
    stop.current = writeReply(question, reply, (message, isDone) => {
      setConversations((all) => withMessage(all, id, message));
      if (!isDone) return;
      setWriting(undefined);
      if (!isOpen.current) setUnread((count) => count + 1);
    });
  };

  return (
    <>
      <OrderPage />
      <ChatWidget
        title={conversation?.title ?? "Support"}
        description="Usually answers in a minute"
        launcherLabel="Help"
        greeting="Questions about your order? Ask here."
        dockable
        open={open}
        onOpenChange={(next) => {
          isOpen.current = next;
          setOpen(next);
          if (next) setUnread(0);
        }}
        defaultView={start.view}
        unread={unread}
        onBack={conversation && (() => setShown(undefined))}
        actions={
          conversation && [
            {
              id: "new",
              label: "New conversation",
              icon: addIcon,
              onSelect: () => setShown(undefined),
            },
          ]
        }
        footer={
          <PromptInput
            aria-label="Your question"
            placeholder="Ask a question"
            streaming={writing !== undefined}
            onSubmit={ask}
            onStop={() => {
              stop.current();
              setWriting(undefined);
            }}
          />
        }
      >
        {conversation ? (
          <Conversation key={conversation.id} aria-label={conversation.title}>
            {conversation.messages.map((message, index, all) =>
              message.author === customer ? (
                <Message key={message.id} from="user" author={customer}>
                  {message.text}
                </Message>
              ) : (
                <Reply
                  key={message.id}
                  message={message}
                  isStreaming={message.id === writing}
                  isLast={index === all.length - 1}
                />
              ),
            )}
          </Conversation>
        ) : (
          <Home conversations={conversations} onOpen={setShown} onAsk={ask} />
        )}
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
