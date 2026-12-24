import "@culmen/css/conversation.css";
import "@culmen/css/message-feed.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/message-feed";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CSSProperties } from "react";
import { Markdown } from "../markdown/markdown.tsx";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { useReplay, ReplayButton } from "../story-support/replay.tsx";
import { answer, question, turns, type Turn } from "@culmen/conformance/samples/retry-chat";
import { MessageFeed } from "./message-feed.tsx";
import { logWidth } from "@culmen/conformance/samples/chat-width";

interface Entry extends Turn {
  id: string;
}

const history: Entry[] = Array.from({ length: 1000 }, (_, index) => ({
  ...turns[index % turns.length]!,
  id: String(index),
}));

const latest: Entry[] = [
  ...history.slice(0, 998),
  { id: "998", from: "user", text: question },
  { id: "999", from: "assistant", text: answer },
];

const Turn = (props: { turn: Entry }) => (
  <Message from={props.turn.from} author={props.turn.from === "user" ? "You" : "Assistant"}>
    {props.turn.text}
  </Message>
);

const meta = {
  title: "Components/Conversation/MessageFeed",
  component: MessageFeed,
  parameters: { spec },
  args: {
    "aria-label": "Conversation about retrying uploads",
    items: history,
    itemKey: (turn: Entry) => turn.id,
    style: { "--culmen-conversation-max": "48rem" } as CSSProperties,
    children: (turn: Entry) => <Turn turn={turn} />,
  },
  render: (args) => (
    <Stack style={{ inlineSize: logWidth, blockSize: "20rem" }}>
      <MessageFeed {...args} />
    </Stack>
  ),
} satisfies Meta<typeof MessageFeed<Entry>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ThousandTurns: Story = {};

export const EarlierMessagesDidNotLoad: Story = {
  args: { items: history.slice(0, 3), loadFailed: true, onStartReached: () => {} },
};

export const StreamingAtTheEnd: Story = {
  render: (args) => {
    const replay = useReplay(answer);
    return (
      <Stack align="start" style={{ inlineSize: logWidth }}>
        <ReplayButton replay={replay}>Stream the reply</ReplayButton>
        <Stack style={{ inlineSize: "100%", blockSize: "22rem" }}>
          <MessageFeed {...args} items={latest}>
            {(turn: Entry) =>
              turn.id === "999" ? (
                <Message author="Assistant" streaming={replay.streaming}>
                  <Markdown streaming={replay.streaming}>{replay.text}</Markdown>
                </Message>
              ) : (
                <Turn turn={turn} />
              )
            }
          </MessageFeed>
        </Stack>
      </Stack>
    );
  },
};
