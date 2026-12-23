import "@culmen/css/conversation.css";
import "@culmen/css/conversation-window.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/conversation-window";
import type { Accessor } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Markdown } from "../markdown/markdown.tsx";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { createReplay, ReplayButton } from "../story-support/replay.tsx";
import { answer, question, turns, type Turn } from "../story-support/retry-chat.ts";
import { ConversationWindow } from "./conversation-window.tsx";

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
  title: "Components/Conversation/ConversationWindow",
  component: ConversationWindow,
  parameters: { spec },
  args: {
    "aria-label": "Conversation about retrying uploads",
    items: history,
    itemKey: (turn: Entry) => turn.id,
    children: (turn: Accessor<Entry>) => <Turn turn={turn()} />,
  },
  render: (args) => (
    <Stack style={{ "inline-size": "22rem", "block-size": "20rem" }}>
      <ConversationWindow {...args} />
    </Stack>
  ),
} satisfies Meta<typeof ConversationWindow<Entry>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ThousandTurns: Story = {};

export const StreamingAtTheEnd: Story = {
  render: (args) => {
    const replay = createReplay(answer);
    return (
      <Stack align="start" style={{ "inline-size": "22rem" }}>
        <ReplayButton replay={replay}>Stream the reply</ReplayButton>
        <Stack style={{ "inline-size": "100%", "block-size": "22rem" }}>
          <ConversationWindow {...args} items={latest}>
            {(turn: Accessor<Entry>) =>
              turn().id === "999" ? (
                <Message author="Assistant" streaming={replay.streaming()}>
                  <Markdown streaming={replay.streaming()}>{replay.text()}</Markdown>
                </Message>
              ) : (
                <Turn turn={turn()} />
              )
            }
          </ConversationWindow>
        </Stack>
      </Stack>
    );
  },
};
