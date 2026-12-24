import "@culmen/css/button.css";
import "@culmen/css/message.css";
import "@culmen/css/stack.css";
import "@culmen/css/suggestions.css";
import spec from "@culmen/core/specs/suggestions";
import { useState } from "react";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { followUps, question, summary } from "@culmen/conformance/samples/retry-chat";
import { Suggestions } from "./suggestions.tsx";
import { chatWidth } from "@culmen/conformance/samples/chat-width";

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
    <Stack style={{ inlineSize: chatWidth }}>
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
    const [asked, setAsked] = useState<string[]>([]);
    return (
      <Stack gap="4" style={{ inlineSize: chatWidth }}>
        <Message from="user" author="You">
          {question}
        </Message>
        <Message author="Assistant">{summary}</Message>
        {asked.map((text) => (
          <Message key={text} from="user" author="You">
            {text}
          </Message>
        ))}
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
