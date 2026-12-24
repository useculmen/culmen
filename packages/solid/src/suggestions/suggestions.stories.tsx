import "@culmen/css/button.css";
import "@culmen/css/message.css";
import "@culmen/css/stack.css";
import "@culmen/css/suggestions.css";
import spec from "@culmen/core/specs/suggestions";
import { createSignal, For } from "solid-js";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { followUps, question, summary } from "../story-support/retry-chat.ts";
import { Suggestions } from "./suggestions.tsx";
import { chatWidth } from "../story-support/chat-width.ts";

const meta = {
  title: "Components/Conversation/Suggestions",
  component: Suggestions,
  parameters: { spec },
  args: {
    "aria-label": "Suggested follow-ups",
    items: followUps,
    onSelect: fn(),
  },
  render: (args) => (
    <Stack style={{ "inline-size": chatWidth }}>
      <Suggestions {...args} />
    </Stack>
  ),
} satisfies Meta<typeof Suggestions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Wrapping: Story = {};

export const ScrollingRow: Story = { args: { layout: "scroll" } };

export const AfterTheAnswer: Story = {
  render: (args) => {
    const [asked, setAsked] = createSignal<string[]>([]);
    return (
      <Stack gap="4" style={{ "inline-size": chatWidth }}>
        <Message from="user" author="You">
          {question}
        </Message>
        <Message author="Assistant">{summary}</Message>
        <For each={asked()}>
          {(text) => (
            <Message from="user" author="You">
              {text}
            </Message>
          )}
        </For>
        <Suggestions
          {...args}
          onSelect={(text) => {
            setAsked((current) => [...current, text]);
            args.onSelect(text);
          }}
        />
      </Stack>
    );
  },
};
