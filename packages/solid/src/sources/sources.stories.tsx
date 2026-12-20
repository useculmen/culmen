import "@culmen/css/message.css";
import "@culmen/css/sources.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/sources";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { question, sources, summary } from "../story-support/retry-chat.ts";
import { Sources } from "./sources.tsx";

const meta = {
  title: "AI/Sources",
  component: Sources,
  parameters: { spec },
  args: { sources: sources("sources") },
  render: (args) => (
    <Stack style={{ "inline-size": "22rem" }}>
      <Sources {...args} />
    </Stack>
  ),
} satisfies Meta<typeof Sources>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Collapsed: Story = {};

export const Expanded: Story = { args: { defaultOpen: true, sources: sources("sources-open") } };

export const OneSource: Story = {
  args: { defaultOpen: true, sources: sources("sources-one").slice(0, 1) },
};

export const CustomSummary: Story = {
  args: { summary: "Read 3 pages about retries", sources: sources("sources-summary") },
};

export const UnsafeUrlIsNotLinked: Story = {
  args: {
    defaultOpen: true,
    sources: [
      ...sources("sources-unsafe").slice(0, 1),
      { id: "sources-unsafe-notes", title: "Team notes on retries", url: "file:///notes/retry.md" },
    ],
  },
};

export const UnderTheAnswer: Story = {
  render: () => (
    <Stack gap="4" style={{ "inline-size": "22rem" }}>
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
