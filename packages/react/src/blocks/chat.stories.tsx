import "@culmen/css/agent-status.css";
import "@culmen/css/approval-request.css";
import "@culmen/css/button.css";
import "@culmen/css/conversation.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/message-actions.css";
import "@culmen/css/message-versions.css";
import "@culmen/css/prompt-editor.css";
import "@culmen/css/reasoning.css";
import "@culmen/css/sources.css";
import "@culmen/css/suggestions.css";
import "@culmen/css/text-area.css";
import "@culmen/css/tool-call.css";
import type { Attachment } from "@culmen/core";
import { answer, pages, sources, type PromptVersion } from "@culmen/conformance/samples/chat";
import { editIcon } from "@culmen/icons";
import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { ApprovalRequest } from "../approval-request/approval-request.tsx";
import { Button } from "../button/button.tsx";
import { Conversation } from "../conversation/conversation.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { MessageActions } from "../message-actions/message-actions.tsx";
import type { MessageRating } from "../message-actions/types.ts";
import { MessageVersions } from "../message-versions/message-versions.tsx";
import { Message } from "../message/message.tsx";
import { PromptEditor } from "../prompt-editor/prompt-editor.tsx";
import { Reasoning } from "../reasoning/reasoning.tsx";
import { Sources } from "../sources/sources.tsx";
import { Suggestions } from "../suggestions/suggestions.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { ToolCall } from "../tool-call/tool-call.tsx";
import { createScreenStore, useScreen } from "./screen-store.ts";

const turn = { display: "grid", gap: "0.5rem" };

const column = {
  boxSizing: "border-box",
  inlineSize: "100%",
  maxInlineSize: "48rem",
  minBlockSize: 0,
  marginInline: "auto",
} as const;

interface ChatProps {
  children: ReactNode;
  footer: ReactNode;
  status?: ReactNode;
}

function Chat({ children, footer, status }: ChatProps) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateRows: "auto 1fr auto",
        gridTemplateColumns: "minmax(0, 1fr)",
        blockSize: "100dvh",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        fontFamily: "var(--culmen-font-family-text)",
      }}
    >
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0.75rem 1.5rem",
          borderBlockEnd:
            "var(--culmen-border-width-hairline) solid var(--culmen-color-border-default)",
        }}
      >
        <h1 style={{ margin: 0, fontSize: "var(--culmen-font-size-400)" }}>Docs assistant</h1>
        {status}
      </header>
      <div style={{ ...column, padding: "1rem 1.5rem" }}>{children}</div>
      <div style={{ ...column, display: "grid", gap: "0.75rem", padding: "0 1.5rem 1.5rem" }}>
        {footer}
      </div>
    </div>
  );
}

function AnswerActions() {
  const [rating, setRating] = useState<MessageRating>(null);
  return (
    <MessageActions
      aria-label="Actions for this answer"
      copyText={answer}
      visibility="always"
      liked={rating === "like"}
      disliked={rating === "dislike"}
      onRetry={() => {}}
      onFeedback={setRating}
    />
  );
}

function Prompt({ streaming = false }: { streaming?: boolean }) {
  const [attachments, setAttachments] = useState<readonly Attachment[]>([]);
  const next = useRef(0);
  return (
    <PromptEditor
      aria-label="Message the docs assistant"
      placeholder="Ask about the docs, @ to mention a page"
      streaming={streaming}
      mentions={pages}
      attachments={attachments}
      onAttach={(files) => {
        const added = files.map(({ name, size, type }) => ({
          id: `file-${next.current++}`,
          name,
          size,
          type,
        }));
        setAttachments((current) => [...current, ...added]);
      }}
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
}

interface PromptFormProps {
  text: string;
  onClose: () => void;
  onSave: (text: string) => void;
}

function PromptForm({ text, onClose, onSave }: PromptFormProps) {
  const [draft, setDraft] = useState(text);
  return (
    <form
      style={turn}
      onSubmit={(event) => {
        event.preventDefault();
        const next = draft.trim();
        if (!next) return;
        if (next !== text) onSave(next);
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing) onClose();
      }}
    >
      <TextArea label="Edit your prompt" grow value={draft} onValueChange={setDraft} />
      <div style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={!draft.trim()}>
          Send again
        </Button>
      </div>
    </form>
  );
}

interface EditablePromptProps {
  text: string;
  onSave: (text: string) => void;
  versions: ReactNode;
}

function EditablePrompt({ text, onSave, versions }: EditablePromptProps) {
  const [isEditing, setEditing] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const turnTo = (editing: boolean, field: string) => {
    flushSync(() => setEditing(editing));
    root.current?.querySelector<HTMLElement>(field)?.focus();
  };
  return (
    <div ref={root} style={turn}>
      {isEditing ? (
        <PromptForm
          text={text}
          onSave={onSave}
          onClose={() => turnTo(false, ".culmen-message-actions__action")}
        />
      ) : (
        <>
          <Message from="user" author="You">
            {text}
          </Message>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
            <MessageActions
              aria-label="Actions for your prompt"
              copyText={text}
              actions={[
                { icon: editIcon, label: "Edit", onSelect: () => turnTo(true, "textarea") },
              ]}
            />
            {versions}
          </div>
        </>
      )}
    </div>
  );
}

const createVersions = () => {
  const store = createScreenStore<{ versions: readonly PromptVersion[]; version: number }>({
    versions: [
      { prompt: "How do I keep a chat scrolled?", response: "Scrolled to which message?" },
      { prompt: "How do I keep a chat scrolled to the newest reply?", response: answer },
    ],
    version: 2,
  });
  const { get, set } = store;
  return {
    ...store,
    shown: () => get().versions[get().version - 1]!,
    save: (text: string) => {
      const versions = [
        ...get().versions,
        { prompt: text, response: `This would be the response to: ${text}` },
      ];
      set({ versions, version: versions.length });
    },
  };
};

interface VersionsPart {
  versions: ReturnType<typeof createVersions>;
}

function VersionedPrompt({ versions }: VersionsPart) {
  const { prompt } = useScreen(versions, versions.shown);
  const { version, versions: all } = useScreen(versions, versions.get);
  return (
    <EditablePrompt
      text={prompt}
      versions={
        <MessageVersions
          value={version}
          total={all.length}
          onValueChange={(next) => versions.set({ version: next })}
        />
      }
      onSave={versions.save}
    />
  );
}

function VersionedResponse({ versions }: VersionsPart) {
  const { response } = useScreen(versions, versions.shown);
  return (
    <Message author="Assistant">
      <Markdown>{response}</Markdown>
    </Message>
  );
}

function EditedChat() {
  const [versions] = useState(createVersions);
  return (
    <Chat footer={<Prompt />}>
      <Conversation aria-label="Conversation with the docs assistant">
        <div style={turn}>
          <VersionedPrompt versions={versions} />
        </div>
        <div style={turn}>
          <VersionedResponse versions={versions} />
          <AnswerActions />
        </div>
      </Conversation>
    </Chat>
  );
}

const meta = {
  title: "Blocks/Agent chat",
  parameters: {
    screenshot: { width: 768, height: 680 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const ChatEmpty: Story = {
  render: () => (
    <Chat
      footer={
        <>
          <Suggestions
            aria-label="Suggested prompts"
            items={[
              "Show me a sign-in form",
              "Which component shows a tool call?",
              "Explain tokens",
            ]}
            onSelect={() => {}}
          />
          <Prompt />
        </>
      }
    >
      <div
        style={{
          display: "grid",
          placeContent: "center",
          textAlign: "center",
          blockSize: "100%",
          gap: "0.5rem",
        }}
      >
        <h2 style={{ margin: 0, fontSize: "var(--culmen-font-size-600)" }}>
          What are you building?
        </h2>
        <p style={{ margin: 0, color: "var(--culmen-color-fg-muted)" }}>
          Ask about a component, a pattern or an error.
        </p>
      </div>
    </Chat>
  ),
};

export const ChatAnswered: Story = {
  render: () => (
    <Chat footer={<Prompt />}>
      <Conversation aria-label="Conversation with the docs assistant">
        <Message from="user" author="You">
          How do I keep a chat scrolled to the newest reply?
        </Message>
        <div style={turn}>
          <Reasoning seconds={6}>
            The person wants the list to follow new output without pulling a reader away from older
            messages.
          </Reasoning>
          <ToolCall tool="search_docs" status="done">
            query: scroll follow
          </ToolCall>
          <Message author="Assistant">
            <Markdown>{answer}</Markdown>
          </Message>
          <Sources sources={sources} />
          <AnswerActions />
        </div>
      </Conversation>
    </Chat>
  ),
};

export const ChatWaitingForApproval: Story = {
  render: () => (
    <Chat footer={<Prompt streaming />} status={<AgentStatus status="waiting" />}>
      <Conversation aria-label="Conversation with the docs assistant">
        <Message from="user" author="You">
          Open a pull request that adds the jump button to our chat page.
        </Message>
        <div style={turn}>
          <ToolCall tool="read_file" status="done">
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
      </Conversation>
    </Chat>
  ),
};

export const ChatEditedPrompt: Story = { render: () => <EditedChat /> };
