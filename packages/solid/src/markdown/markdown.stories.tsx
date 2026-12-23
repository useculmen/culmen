import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/markdown";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { createReplay, ReplayButton } from "../story-support/replay.tsx";
import { answer, question } from "../story-support/retry-chat.ts";
import { Markdown } from "./markdown.tsx";

const meta = {
  title: "Components/Data display/Markdown",
  component: Markdown,
  parameters: { spec },
  args: { children: answer },
  render: (args) => (
    <Stack style={{ "inline-size": "22rem" }}>
      <Markdown {...args} />
    </Stack>
  ),
} satisfies Meta<typeof Markdown>;

export default meta;

type Story = StoryObj<typeof meta>;

export const CompleteAnswer: Story = {};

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
      <Stack gap="4" style={{ "inline-size": "22rem" }}>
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
    <Stack gap="4" style={{ "inline-size": "22rem" }}>
      <Message from="user" author="You">
        {question}
      </Message>
      <Message author="Assistant">
        <Markdown>{answer}</Markdown>
      </Message>
    </Stack>
  ),
};
