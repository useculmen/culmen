import "@culmen/css/message.css";
import "@culmen/css/reasoning.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/reasoning";
import { Show } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { createReplay, ReplayButton } from "../story-support/replay.tsx";
import { question, reasoning, summary } from "../story-support/retry-chat.ts";
import { Reasoning } from "./reasoning.tsx";
import { chatWidth } from "../story-support/chat-width.ts";

const meta = {
  title: "Components/Conversation/Reasoning",
  component: Reasoning,
  parameters: { spec },
  args: { duration: 4, children: reasoning },
  render: (args) => (
    <Stack style={{ "inline-size": chatWidth }}>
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
    const replay = createReplay(reasoning, 90);
    return (
      <Stack gap="4" align="start" style={{ "inline-size": chatWidth }}>
        <ReplayButton replay={replay}>Stream the reasoning</ReplayButton>
        <Reasoning {...args} defaultOpen streaming={replay.streaming()}>
          {replay.text()}
        </Reasoning>
      </Stack>
    );
  },
};

export const BeforeTheAnswer: Story = {
  render: (args) => {
    const replay = createReplay(reasoning, 90);
    return (
      <Stack gap="4" style={{ "inline-size": chatWidth }}>
        <Stack align="start">
          <ReplayButton replay={replay}>Ask again</ReplayButton>
        </Stack>
        <Message from="user" author="You">
          {question}
        </Message>
        <Stack gap="2">
          <Reasoning {...args} streaming={replay.streaming()}>
            {replay.text()}
          </Reasoning>
          <Message author="Assistant" streaming={replay.streaming()}>
            <Show when={!replay.streaming()}>{summary}</Show>
          </Message>
        </Stack>
      </Stack>
    );
  },
};
