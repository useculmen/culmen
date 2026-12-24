import "@culmen/css/conversation.css";
import "@culmen/css/message-feed.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/message-feed";
import type { Accessor } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Markdown } from "../markdown/markdown.tsx";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { createReplay, ReplayButton } from "../story-support/replay.tsx";
import { answer, question, turns, type Turn } from "../story-support/retry-chat.ts";
import { MessageFeed } from "./message-feed.tsx";
import { logWidth } from "../story-support/chat-width.ts";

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
    style: { "--culmen-conversation-max": "48rem" },
    children: (turn: Accessor<Entry>) => <Turn turn={turn()} />,
  },
  render: (args) => (
    <Stack style={{ "inline-size": logWidth, "block-size": "20rem" }}>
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
    const replay = createReplay(answer);
    return (
      <Stack align="start" style={{ "inline-size": logWidth }}>
        <ReplayButton replay={replay}>Stream the reply</ReplayButton>
        <Stack style={{ "inline-size": "100%", "block-size": "22rem" }}>
          <MessageFeed {...args} items={latest}>
            {(turn: Accessor<Entry>) =>
              turn().id === "999" ? (
                <Message author="Assistant" streaming={replay.streaming()}>
                  <Markdown streaming={replay.streaming()}>{replay.text()}</Markdown>
                </Message>
              ) : (
                <Turn turn={turn()} />
              )
            }
          </MessageFeed>
        </Stack>
      </Stack>
    );
  },
};
