import "@culmen/css/inline-citation.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/sources.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import spec from "@culmen/core/specs/inline-citation";
import type { MarkdownCitation } from "@culmen/core/markdown";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Markdown } from "../markdown/markdown.tsx";
import { Message } from "../message/message.tsx";
import { Sources } from "../sources/sources.tsx";
import { Stack } from "../stack/stack.tsx";
import { createReplay, ReplayButton } from "../story-support/replay.tsx";
import { question, sources } from "../story-support/retry-chat.ts";
import { Text } from "../text/text.tsx";
import { InlineCitation } from "./inline-citation.tsx";
import { chatWidth } from "../story-support/chat-width.ts";

const cited = sources("citation");
const inMarkdown = sources("citation-markdown");
const inMessage = sources("citation-message");

const meta = {
  title: "Components/Conversation/InlineCitation",
  component: InlineCitation,
  parameters: { spec },
  args: {
    href: "#citation-source-1",
    "aria-label": "Source 1: Exponential backoff and jitter",
    children: "1",
    source: cited[0]!,
  },
  render: (args) => (
    <Stack gap="2" style={{ "inline-size": chatWidth }}>
      <Text as="p">
        Doubling the wait after each failure spreads retries out
        <InlineCitation {...args} />, and a little random jitter stops many clients from retrying at
        the same moment.
      </Text>
      <Sources sources={cited} />
    </Stack>
  ),
} satisfies Meta<typeof InlineCitation>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InAnswer: Story = {};

export const SeveralInOneMessage: Story = {
  render: () => (
    <Stack gap="4" style={{ "inline-size": chatWidth }}>
      <Message from="user" author="You">
        {question}
      </Message>
      <Stack gap="2">
        <Message author="Assistant">
          <Stack gap="2">
            <Text as="p">
              Wait longer before each attempt, and add jitter so clients spread out
              <InlineCitation
                source={inMessage[0]!}
                href="#citation-message-source-1"
                aria-label="Source 1: Exponential backoff and jitter"
              >
                1
              </InlineCitation>
              .
            </Text>
            <Text as="p">
              Use setTimeout wrapped in a promise for the wait
              <InlineCitation
                source={inMessage[1]!}
                href="#citation-message-source-2"
                aria-label="Source 2: setTimeout() global function"
              >
                2
              </InlineCitation>
              , and when the server sends Retry-After, wait the time it names instead
              <InlineCitation
                source={inMessage[2]!}
                href="#citation-message-source-3"
                aria-label="Source 3: Retry-After header"
              >
                3
              </InlineCitation>
              .
            </Text>
          </Stack>
        </Message>
        <Sources sources={inMessage} />
      </Stack>
    </Stack>
  ),
};

const cite = (citation: MarkdownCitation) => {
  const source = inMarkdown.find(({ id }) => id === citation.id);
  return (
    source && (
      <InlineCitation
        href={`#${source.id}`}
        aria-label={`Source ${citation.label}: ${source.title}`}
        source={source}
      >
        {citation.label}
      </InlineCitation>
    )
  );
};

const written = [
  "- Wait longer before each attempt[1](cite:citation-markdown-source-1).",
  "- When the server sends **Retry-After**, wait the time it names[3](cite:citation-markdown-source-3).",
].join("\n");

export const InMarkdown: Story = {
  render: () => {
    const replay = createReplay(written);
    return (
      <Stack gap="3" align="start" style={{ "inline-size": "min(22rem, 100%)" }}>
        <ReplayButton replay={replay}>Stream the response</ReplayButton>
        <Markdown streaming={replay.streaming()} citation={cite}>
          {replay.text()}
        </Markdown>
        <Sources sources={inMarkdown} />
      </Stack>
    );
  },
};
