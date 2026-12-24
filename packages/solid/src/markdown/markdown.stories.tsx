import "@culmen/css/markdown.css";
import "@culmen/css/hover-card.css";
import "@culmen/css/message.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/markdown";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { HoverCard } from "../hover-card/hover-card.tsx";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { createReplay, ReplayButton } from "../story-support/replay.tsx";
import { diagramAnswer, mathAnswer } from "@culmen/conformance/samples/math-chat";
import { answer, question } from "../story-support/retry-chat.ts";
import { Markdown } from "./markdown.tsx";
import { chatWidth } from "../story-support/chat-width.ts";

const mentioned: Record<string, { name: string; about: string }> = {
  ada: { name: "Ada Lovelace", about: "Owns the upload client. Reviewing until 17:00." },
  launch: { name: "#launch", about: "Release notes and go or no-go calls, 12 members." },
};

const team = [
  "Ask [@Ada](mention:ada) to review the retry change before it ships.",
  "",
  "- Post the result in [#launch](mention:launch).",
  "- Tell [@Ada](mention:ada) if a **5xx** answer is still retried more than twice.",
].join("\n");

const meta = {
  title: "Components/Data display/Markdown",
  component: Markdown,
  parameters: { spec },
  args: { children: answer },
  render: (args) => (
    <Stack style={{ "inline-size": chatWidth }}>
      <Markdown {...args} />
    </Stack>
  ),
} satisfies Meta<typeof Markdown>;

export default meta;

type Story = StoryObj<typeof meta>;

export const CompleteAnswer: Story = {};

export const ReadingSize: Story = { args: { size: "lg" } };

export const StreamingInsideCode: Story = {
  args: { streaming: true, children: answer.slice(0, answer.indexOf("    try {")) },
};

export const StreamingUnclosedEmphasis: Story = {
  args: {
    streaming: true,
    children: "Retry network errors and **5xx answers, but never a",
  },
};

export const LiveStream: Story = {
  render: () => {
    const replay = createReplay(answer);
    return (
      <Stack gap="4" style={{ "inline-size": chatWidth }}>
        <div>
          <ReplayButton replay={replay}>Stream the answer</ReplayButton>
        </div>
        <Markdown streaming={replay.streaming()}>{replay.text()}</Markdown>
      </Stack>
    );
  },
};

export const UnsafeLinksStayText: Story = {
  args: {
    children: [
      "Read [Retry-After on MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Retry-After) before you change the wait.",
      "",
      "The pasted [reset link](javascript:resetUploads()) is shown as text, and <b>raw HTML</b> is not rendered.",
    ].join("\n"),
  },
};

export const InMessage: Story = {
  render: () => (
    <Stack gap="4" style={{ "inline-size": chatWidth }}>
      <Message from="user" author="You">
        {question}
      </Message>
      <Message author="Assistant">
        <Markdown>{answer}</Markdown>
      </Message>
    </Stack>
  ),
};

export const Mentions: Story = {
  parameters: { layout: "padded" },
  render: () => {
    const replay = createReplay(team);
    return (
      <Stack gap="4" align="start" style={{ "inline-size": "min(40rem, 100vi - 2rem)" }}>
        <ReplayButton replay={replay}>Stream the response</ReplayButton>
        <Markdown
          streaming={replay.streaming()}
          mention={(mention) => (
            <HoverCard.Root>
              <HoverCard.Trigger
                class="culmen-markdown__mention"
                href={`#${encodeURIComponent(mention.id)}`}
              >
                {mention.label}
              </HoverCard.Trigger>
              <HoverCard.Content>
                <strong>{mentioned[mention.id]?.name ?? mention.label}</strong>
                <span>{mentioned[mention.id]?.about}</span>
              </HoverCard.Content>
            </HoverCard.Root>
          )}
        >
          {replay.text()}
        </Markdown>
      </Stack>
    );
  },
};

export const MathFormulas: Story = {
  parameters: { ready: "math" },
  render: () => {
    const replay = createReplay(mathAnswer);
    return (
      <Stack gap="4" style={{ "inline-size": chatWidth }}>
        <div>
          <ReplayButton replay={replay}>Stream the answer</ReplayButton>
        </div>
        <Markdown streaming={replay.streaming()} math={() => import("temml")}>
          {replay.text()}
        </Markdown>
      </Stack>
    );
  },
};

export const Diagrams: Story = {
  parameters: {
    ready: "figure:nth-of-type(2) img",
    screenshot: { width: 416, height: 1024 },
  },
  render: () => {
    const replay = createReplay(diagramAnswer);
    return (
      <Stack gap="4" style={{ "inline-size": chatWidth }}>
        <div>
          <ReplayButton replay={replay}>Stream the answer</ReplayButton>
        </div>
        <Markdown streaming={replay.streaming()} diagram={() => import("mermaid")}>
          {replay.text()}
        </Markdown>
      </Stack>
    );
  },
};
