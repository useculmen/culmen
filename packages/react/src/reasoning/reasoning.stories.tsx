import "@culmen/css/message.css";
import "@culmen/css/reasoning.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/reasoning";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { useReplay, ReplayButton } from "../story-support/replay.tsx";
import { question, reasoning, summary } from "@culmen/conformance/samples/retry-chat";
import { Reasoning } from "./reasoning.tsx";
import { chatWidth } from "@culmen/conformance/samples/chat-width";

const meta = {
  title: "Components/Conversation/Reasoning",
  component: Reasoning,
  parameters: { spec },
  args: { duration: 4, children: reasoning },
  render: (args) => (
    <Stack style={{ inlineSize: chatWidth }}>
      <Reasoning {...args} />
    </Stack>
  ),
} satisfies Meta<typeof Reasoning>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Collapsed: Story = {};

export const Expanded: Story = { args: { defaultOpen: true } };

export const UnderOneSecond: Story = { args: { duration: 0.4 } };

export const CustomLabel: Story = { args: { label: "Read upload.ts and its tests" } };

export const Streaming: Story = {
  args: {
    streaming: true,
    defaultOpen: true,
    children: reasoning.slice(0, reasoning.indexOf(" A loop")),
  },
};

export const LiveStream: Story = {
  render: (args) => {
    const replay = useReplay(reasoning, 90);
    return (
      <Stack gap="4" align="start" style={{ inlineSize: chatWidth }}>
        <ReplayButton replay={replay}>Stream the reasoning</ReplayButton>
        <Reasoning {...args} defaultOpen streaming={replay.streaming}>
          {replay.text}
        </Reasoning>
      </Stack>
    );
  },
};

export const BeforeTheAnswer: Story = {
  render: (args) => {
    const replay = useReplay(reasoning, 90);
    return (
      <Stack gap="4" style={{ inlineSize: chatWidth }}>
        <Stack align="start">
          <ReplayButton replay={replay}>Ask again</ReplayButton>
        </Stack>
        <Message from="user" author="You">
          {question}
        </Message>
        <Stack gap="2">
          <Reasoning {...args} streaming={replay.streaming}>
            {replay.text}
          </Reasoning>
          <Message author="Assistant" streaming={replay.streaming}>
            {!replay.streaming && summary}
          </Message>
        </Stack>
      </Stack>
    );
  },
};
