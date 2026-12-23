import "@culmen/css/agent-status.css";
import "@culmen/css/approval-request.css";
import "@culmen/css/button.css";
import "@culmen/css/conversation.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/message-actions.css";
import "@culmen/css/prompt-editor.css";
import "@culmen/css/reasoning.css";
import "@culmen/css/sources.css";
import "@culmen/css/suggestions.css";
import "@culmen/css/tool-call.css";
import type { Attachment } from "@culmen/core";
import type { JSX } from "@solidjs/web";
import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { ApprovalRequest } from "../approval-request/approval-request.tsx";
import { Conversation } from "../conversation/conversation.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { Message } from "../message/message.tsx";
import { MessageActions, type MessageRating } from "../message-actions/message-actions.tsx";
import { PromptEditor } from "../prompt-editor/prompt-editor.tsx";
import { Reasoning } from "../reasoning/reasoning.tsx";
import { Sources } from "../sources/sources.tsx";
import { Suggestions } from "../suggestions/suggestions.tsx";
import { ToolCall } from "../tool-call/tool-call.tsx";
import { withIcons } from "../story-support/icons.tsx";

const answer = `Follow new output only while the reader is at the bottom.

- Keep the scroll position when they scroll up to read.
- Show a **Jump to latest** button once they are away from the end.`;

const sources = [
  {
    title: "Scroll anchoring",
    url: "https://developer.mozilla.org/en-US/docs/Web/CSS/overflow-anchor",
  },
  { title: "Feed pattern", url: "https://www.w3.org/WAI/ARIA/apg/patterns/feed/" },
];

const turn = { display: "grid", gap: "0.5rem" };

const column = {
  "box-sizing": "border-box",
  "inline-size": "100%",
  "max-inline-size": "48rem",
  "min-block-size": 0,
  "margin-inline": "auto",
} as const;

const chat = (body: JSX.Element, footer: JSX.Element, status?: JSX.Element) => (
  <div
    style={{
      display: "grid",
      "grid-template-rows": "auto 1fr auto",
      "grid-template-columns": "minmax(0, 1fr)",
      "block-size": "100dvh",
      background: "var(--culmen-color-bg-canvas)",
      color: "var(--culmen-color-fg-default)",
      "font-family": "var(--culmen-font-family-text)",
    }}
  >
    <header
      style={{
        display: "flex",
        "align-items": "center",
        "justify-content": "space-between",
        padding: "0.75rem 1.5rem",
        "border-block-end":
          "var(--culmen-border-width-hairline) solid var(--culmen-color-border-default)",
      }}
    >
      <h1 style={{ margin: 0, "font-size": "var(--culmen-font-size-400)" }}>Docs assistant</h1>
      {status}
    </header>
    <div style={{ ...column, padding: "1rem 1.5rem" }}>{body}</div>
    <div style={{ ...column, display: "grid", gap: "0.75rem", padding: "0 1.5rem 1.5rem" }}>
      {footer}
    </div>
  </div>
);

function AnswerActions() {
  const [rating, setRating] = createSignal<MessageRating>(null);
  return (
    <MessageActions
      aria-label="Actions for this answer"
      copyText={answer}
      visibility="always"
      liked={rating() === "like"}
      disliked={rating() === "dislike"}
      onRetry={() => {}}
      onFeedback={setRating}
    />
  );
}

const pages = [
  { value: "conversation", label: "Conversation", description: "Components" },
  { value: "streaming", label: "Streaming replies", description: "Guides" },
];

const prompt = (streaming = false) => {
  const [attachments, setAttachments] = createSignal<readonly Attachment[]>([]);
  let next = 0;
  return (
    <PromptEditor
      aria-label="Message the docs assistant"
      placeholder="Ask about the docs, @ to mention a page"
      streaming={streaming}
      mentions={pages}
      attachments={attachments()}
      onAttach={(files) =>
        setAttachments((current) => [
          ...current,
          ...files.map((file) => ({
            id: `file-${next++}`,
            name: file.name,
            size: file.size,
            type: file.type,
          })),
        ])
      }
      onRemoveAttachment={(id) =>
        setAttachments((current) => current.filter((attachment) => attachment.id !== id))
      }
      models={[
        { value: "fast", label: "Fast" },
        { value: "deep", label: "Deep" },
      ]}
      model="fast"
    />
  );
};

const question = () => (
  <Message from="user" author="You">
    How do I keep a chat scrolled to the newest reply?
  </Message>
);

const meta = {
  title: "Blocks/Agent chat",
  decorators: [withIcons],
  parameters: {
    screenshot: { width: 768, height: 680 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const ChatEmpty: Story = {
  render: () =>
    chat(
      <div
        style={{
          display: "grid",
          "place-content": "center",
          "text-align": "center",
          "block-size": "100%",
          gap: "0.5rem",
        }}
      >
        <h2 style={{ margin: 0, "font-size": "var(--culmen-font-size-600)" }}>
          What are you building?
        </h2>
        <p style={{ margin: 0, color: "var(--culmen-color-fg-muted)" }}>
          Ask about a component, a pattern or an error.
        </p>
      </div>,
      <>
        <Suggestions
          aria-label="Suggested prompts"
          items={["Show me a sign-in form", "Which component shows a tool call?", "Explain tokens"]}
          onSelect={() => {}}
        />
        {prompt()}
      </>,
    ),
};

export const ChatAnswered: Story = {
  render: () =>
    chat(
      <Conversation aria-label="Conversation with the docs assistant">
        {question()}
        <div style={turn}>
          <Reasoning seconds={6}>
            The person wants the list to follow new output without pulling a reader away from older
            messages.
          </Reasoning>
          <ToolCall tool="search_docs" state="succeeded">
            query: scroll follow
          </ToolCall>
          <Message author="Assistant">
            <Markdown>{answer}</Markdown>
          </Message>
          <Sources sources={sources} />
          <AnswerActions />
        </div>
      </Conversation>,
      prompt(),
    ),
};

export const ChatWaitingForApproval: Story = {
  render: () =>
    chat(
      <Conversation aria-label="Conversation with the docs assistant">
        <Message from="user" author="You">
          Open a pull request that adds the jump button to our chat page.
        </Message>
        <div style={turn}>
          <ToolCall tool="read_file" state="succeeded">
            path: src/chat/page.tsx
          </ToolCall>
          <Message author="Assistant">
            I have the change ready on a branch. I need your approval to push it.
          </Message>
          <ApprovalRequest
            title="Allow git_push to run?"
            onApprove={() => {}}
            onDeny={() => {}}
            onAlwaysAllow={() => {}}
          >
            Pushes the branch feat/jump-to-latest to origin. It changes no other branch.
          </ApprovalRequest>
        </div>
      </Conversation>,
      prompt(true),
      <AgentStatus state="waiting" />,
    ),
};
