import "@culmen/css/message.css";
import "@culmen/css/sources.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/sources";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { question, sources, summary } from "@culmen/conformance/samples/retry-chat";
import { Sources } from "./sources.tsx";
import { chatWidth } from "@culmen/conformance/samples/chat-width";

const meta = {
  title: "Components/Conversation/Sources",
  component: Sources,
  parameters: { spec },
  args: { sources: sources("sources") },
  render: (args) => (
    <Stack style={{ inlineSize: chatWidth }}>
      <Sources {...args} />
    </Stack>
  ),
} satisfies Meta<typeof Sources>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Expanded: Story = {};

export const Collapsed: Story = {
  args: { defaultOpen: false, sources: sources("sources-closed") },
};

export const OneSource: Story = {
  args: { sources: sources("sources-one").slice(0, 1) },
};

export const CustomSummary: Story = {
  args: { summary: "Read 3 pages about retries", sources: sources("sources-summary") },
};

export const UnsafeUrlIsNotLinked: Story = {
  args: {
    sources: [
      ...sources("sources-unsafe").slice(0, 1),
      { id: "sources-unsafe-notes", title: "Team notes on retries", url: "file:///notes/retry.md" },
    ],
  },
};

export const Scores: Story = {
  args: {
    sources: sources("sources-scores").map((source, index) => ({
      ...source,
      score: [0.94, 0.82, 0.61][index]!,
    })),
  },
};

export const UnderTheAnswer: Story = {
  render: () => (
    <Stack gap="4" style={{ inlineSize: chatWidth }}>
      <Message from="user" author="You">
        {question}
      </Message>
      <Stack gap="2">
        <Message author="Assistant">{summary}</Message>
        <Sources sources={sources("sources-answer")} />
      </Stack>
    </Stack>
  ),
};
