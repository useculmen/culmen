import "@culmen/css/message.css";
import "@culmen/css/message-parts.css";
import "@culmen/css/stack.css";
import { messagePartsFixture } from "@culmen/conformance/samples/message-parts";
import type { MessagePart } from "@culmen/core";
import spec from "@culmen/core/specs/message-parts";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { chatWidth } from "@culmen/conformance/samples/chat-width";
import { answer, question, reasoning, sources } from "@culmen/conformance/samples/retry-chat";
import { MessageParts } from "./message-parts.tsx";

const meta = {
  title: "Components/Conversation/MessageParts",
  component: MessageParts,
  parameters: { spec },
  args: { parts: messagePartsFixture },
  render: (args) => (
    <Stack style={{ inlineSize: chatWidth }}>
      <MessageParts {...args} />
    </Stack>
  ),
} satisfies Meta<typeof MessageParts>;

export default meta;

type Story = StoryObj<typeof meta>;

const chart = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="140" viewBox="0 0 320 140"><rect width="320" height="140" fill="#e8eefc"/><path d="M20 110 L90 84 L160 92 L230 46 L300 28" fill="none" stroke="#3451b2" stroke-width="4"/></svg>')}`;

const asked: readonly MessagePart[] = [
  { type: "text", id: "question", text: question, streaming: false },
  { type: "file", id: "log", kind: "document", name: "upload.log", url: "data:text/plain,Failed" },
];

const answered: readonly MessagePart[] = [
  { type: "reasoning", id: "thought", text: reasoning, streaming: false },
  {
    type: "tool-call",
    id: "read",
    tool: "read_file",
    status: "done",
    input: '{"path":"src/upload.ts"}',
    output: "42 lines",
  },
  {
    type: "tool-call",
    id: "test",
    tool: "run_tests",
    status: "failed",
    input: '{"filter":"upload"}',
    error: "The test server did not start.",
  },
  { type: "text", id: "answer", text: answer, streaming: false },
  {
    type: "file",
    id: "chart",
    kind: "image",
    name: "Uploads per day",
    url: chart,
    width: 320,
    height: 140,
  },
  ...sources("message-parts").map((source, index): MessagePart => {
    const { id: _, ...rest } = source;
    return { type: "source", id: `source-${index}`, ...rest };
  }),
];

export const Playground: Story = {};

const picturesWith = (text: string): readonly MessagePart[] => [
  { type: "text", id: "made", text, streaming: false },
  {
    type: "file",
    id: "week",
    kind: "image",
    name: "Uploads this week",
    url: "https://files.example.com/week.svg",
  },
];

export const FilesFromAnAddress: Story = {
  render: () => (
    <Stack gap="4" style={{ inlineSize: chatWidth }}>
      <Message author="Assistant">
        <MessageParts
          parts={picturesWith("The app has not allowed the address of this picture.")}
        />
      </Message>
      <Message author="Assistant">
        <MessageParts parts={picturesWith("The app allows this one.")} media={() => chart} />
      </Message>
    </Stack>
  ),
};

export const WholeExchange: Story = {
  parameters: { screenshot: { width: 480, height: 1400 } },
  render: () => (
    <Stack gap="4" style={{ inlineSize: chatWidth }}>
      <Message from="user" author="You">
        <MessageParts plain parts={asked} />
      </Message>
      <Message author="Assistant">
        <MessageParts parts={answered} />
      </Message>
    </Stack>
  ),
};
