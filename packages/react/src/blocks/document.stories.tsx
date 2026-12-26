import "@culmen/css/access-list.css";
import "@culmen/css/agent-status.css";
import "@culmen/css/conversation.css";
import "@culmen/css/dialog.css";
import "@culmen/css/document-editor.css";
import "@culmen/css/heading.css";
import "@culmen/css/message.css";
import "@culmen/css/prompt-editor.css";
import "@culmen/css/resizable.css";
import "@culmen/css/suggestions.css";
import "@culmen/css/tabs.css";
import {
  documentEntries,
  documentGeneral,
  documentLink,
  documentRoles,
  withInvited,
  without,
  withRole,
} from "@culmen/conformance/samples/access-list";
import { documentChanges, documentText } from "@culmen/conformance/samples/document";
import {
  countOf,
  firstMessages,
  fits,
  outside,
  plannerDelay,
  type Sent,
  type Suggested,
} from "@culmen/conformance/samples/document-screen";
import { blocks } from "@culmen/core";
import { createOperator, defineAction } from "@culmen/core/engines/bridge";
import { connectWebMcp } from "@culmen/core/adapters/webmcp";
import type { DocumentChange } from "@culmen/core/engines/document";
import { memo, useEffect, useState, useSyncExternalStore } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AccessList } from "../access-list/access-list.tsx";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { Conversation } from "../conversation/conversation.tsx";
import { Dialog } from "../dialog/index.ts";
import { DocumentEditor } from "../document-editor/document-editor.tsx";
import { Heading } from "../heading/heading.tsx";
import { Message } from "../message/message.tsx";
import { PromptEditor } from "../prompt-editor/prompt-editor.tsx";
import { Resizable } from "../resizable/index.ts";
import { Suggestions } from "../suggestions/suggestions.tsx";
import { Tabs } from "../tabs/index.ts";
import { createScreenStore, useScreen } from "./screen-store.ts";

const border = "1px solid var(--culmen-color-border-default)";

const narrowQuery = "(width < 56rem)";

const watchNarrow = (listener: () => void) => {
  const query = matchMedia(narrowQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};

const isNarrow = () => matchMedia(narrowQuery).matches;

const isNarrowOnServer = () => false;

const useNarrow = () => useSyncExternalStore(watchNarrow, isNarrow, isNarrowOnServer);

interface PlanState {
  text: string;
  changes: readonly DocumentChange[];
  messages: readonly Sent[];
  isRunning: boolean;
  view: string;
}

const createPlan = (asked: boolean) => {
  const store = createScreenStore<PlanState>({
    text: documentText,
    changes: asked ? documentChanges : [],
    messages: asked ? firstMessages : [],
    isRunning: false,
    view: "document",
  });
  const { get, set } = store;
  let count = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const add = (from: Sent["from"], text: string) =>
    set({ messages: [...get().messages, { id: `message-${count++}`, from, text }] });
  const suggest = (added: readonly Suggested[]) => {
    const given = added.map((change) => ({ ...change, id: `change-${count++}` }));
    set({ changes: [...get().changes, ...given] });
    return given.map(({ id }) => id);
  };

  return {
    ...store,
    write: (text: string) => set({ text }),
    show: (view: string | null) => {
      if (view !== null) set({ view });
    },
    drop: (ids: readonly string[]) =>
      set({ changes: get().changes.filter(({ id }) => !ids.includes(id)) }),
    ask: (prompt: string) => {
      if (prompt.trim() === "" || get().isRunning) return;
      add("user", prompt);
      set({ isRunning: true });
      timer = setTimeout(() => {
        const { text, changes } = get();
        const waiting = changes.map(({ before }) => before);
        const found = documentChanges.filter(
          (change) => fits(text, change) && !waiting.includes(change.before),
        );
        suggest(found);
        set({ isRunning: false });
        add(
          "assistant",
          found.length === 0
            ? "I have nothing to add to what is there."
            : `I suggest ${countOf(found.length)}. Keep the ones you want in the document.`,
        );
      }, plannerDelay);
    },
    stop: () => clearTimeout(timer),
    connect: () => {
      const { readDocument, suggestChanges } = blocks.document.actions;
      const operator = createOperator();
      operator.offer({
        readDocument: defineAction(readDocument, () => ({
          text: get().text,
          waiting: get().changes.map(({ id, before, after, label }) => ({
            id,
            before,
            after,
            label,
          })),
        })),
        suggestChanges: defineAction(suggestChanges, ({ changes: added }) => {
          const lost = added.find((change) => !fits(get().text, change));
          if (lost)
            throw new Error(
              `This text must occur once in the document: ${lost.before || "(empty)"}`,
            );
          return { ids: suggest(added.map((change) => ({ ...change, by: outside }))) };
        }),
      });
      connectWebMcp(operator);
      return operator.destroy;
    },
  };
};

interface PlanProps {
  plan: ReturnType<typeof createPlan>;
}

function PlannerStatus({ plan }: PlanProps) {
  const isRunning = useScreen(plan, () => plan.get().isRunning);
  const waiting = useScreen(plan, () => plan.get().changes.length);
  if (isRunning) return <AgentStatus key="run" status="running" label="Reading the document" />;
  if (waiting === 0) return null;
  return <AgentStatus key="review" status="waiting" label={`${countOf(waiting)} to review`} />;
}

function Page({ plan }: PlanProps) {
  const text = useScreen(plan, () => plan.get().text);
  const changes = useScreen(plan, () => plan.get().changes);
  return (
    <DocumentEditor
      aria-label="Launch plan"
      placeholder="Write the plan"
      style={{ minBlockSize: "100%" }}
      value={text}
      onValueChange={plan.write}
      changes={changes}
      onKeep={plan.drop}
      onUndo={plan.drop}
    />
  );
}

function PagePane({ plan }: PlanProps) {
  return (
    <div
      style={{
        boxSizing: "border-box",
        blockSize: "100%",
        padding: useNarrow() ? "0" : "1rem",
        overflow: "auto",
      }}
    >
      <Page plan={plan} />
    </div>
  );
}

const SentMessage = memo(function SentMessage({ from, text }: Omit<Sent, "id">) {
  return (
    <Message from={from} author={from === "user" ? "You" : "Planner"}>
      {text}
    </Message>
  );
});

function Messages({ plan }: PlanProps) {
  const messages = useScreen(plan, () => plan.get().messages);
  if (messages.length === 0)
    return <Message author="Planner">What should change in this document?</Message>;
  return (
    <>
      {messages.map(({ id, from, text }) => (
        <SentMessage key={id} from={from} text={text} />
      ))}
    </>
  );
}

const suggestedPrompts = ["Make the rollout safer", "Use the numbers from the pilot"];

function SuggestedPrompts({ plan }: PlanProps) {
  const isNew = useScreen(plan, () => plan.get().messages.length === 0);
  return (
    isNew && (
      <Suggestions aria-label="Suggested prompts" items={suggestedPrompts} onSelect={plan.ask} />
    )
  );
}

function PlannerPrompt({ plan }: PlanProps) {
  return (
    <PromptEditor
      aria-label="Message the planner"
      placeholder="Ask for a change"
      disabled={useScreen(plan, () => plan.get().isRunning)}
      onSubmit={(_, prompt) => plan.ask(prompt)}
    />
  );
}

function Planner({ plan }: PlanProps) {
  return (
    <section
      aria-label="Planner"
      style={{
        display: "grid",
        gridTemplateRows: "minmax(0, 1fr) auto",
        boxSizing: "border-box",
        blockSize: "100%",
        background: "var(--culmen-color-bg-surface)",
      }}
    >
      <Conversation aria-label="Conversation with the planner">
        <Messages plan={plan} />
      </Conversation>
      <div style={{ display: "grid", gap: "0.75rem", padding: "0 1rem 1rem" }}>
        <SuggestedPrompts plan={plan} />
        <PlannerPrompt plan={plan} />
      </div>
    </section>
  );
}

function PartTabs({ plan }: PlanProps) {
  return (
    <Tabs.Root
      value={useScreen(plan, () => plan.get().view)}
      onValueChange={plan.show}
      style={{ minBlockSize: 0, gap: 0 }}
    >
      <Tabs.List aria-label="Parts of the screen">
        <Tabs.Tab value="document">Document</Tabs.Tab>
        <Tabs.Tab value="agent">Planner</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="document" style={{ minBlockSize: 0 }}>
        <PagePane plan={plan} />
      </Tabs.Panel>
      <Tabs.Panel value="agent" style={{ minBlockSize: 0 }}>
        <Planner plan={plan} />
      </Tabs.Panel>
    </Tabs.Root>
  );
}

function Panes({ plan }: PlanProps) {
  if (useNarrow()) return <PartTabs plan={plan} />;
  return (
    <Resizable.Root>
      <Resizable.Panel minSize={45}>
        <PagePane plan={plan} />
      </Resizable.Panel>
      <Resizable.Handle aria-label="Resize the conversation" />
      <Resizable.Panel defaultSize={32} minSize={24}>
        <Planner plan={plan} />
      </Resizable.Panel>
    </Resizable.Root>
  );
}

function ShareDocument({ open = false }: { open?: boolean }) {
  const [entries, setEntries] = useState(documentEntries);
  const [general, setGeneral] = useState(documentGeneral);
  return (
    <Dialog.Root defaultOpen={open}>
      <Dialog.Trigger variant="outline" size="sm">
        Share
      </Dialog.Trigger>
      <Dialog.Content size="lg">
        <Dialog.Title>Share Launch plan</Dialog.Title>
        <Dialog.Body>
          <AccessList
            label="Share Launch plan"
            entries={entries}
            roles={documentRoles}
            ownerRole="owner"
            general={general}
            onGeneralChange={(value) => {
              setGeneral({ ...documentGeneral, value });
            }}
            link={documentLink}
            onInvite={(invitation) => {
              setEntries((all) => withInvited(all, invitation));
            }}
            onRoleChange={(id, role) => {
              setEntries((all) => withRole(all, id, role));
            }}
            onRemove={(id) => {
              setEntries((all) => without(all, id));
            }}
            onResend={() => {}}
          />
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
}

interface DocumentBlockProps {
  asked?: boolean;
  shared?: boolean;
  offered?: boolean;
}

function DocumentBlock({ asked = false, offered = false, shared = false }: DocumentBlockProps) {
  const [plan] = useState(() => createPlan(asked));
  useEffect(() => plan.stop, [plan]);
  useEffect(() => (offered ? plan.connect() : undefined), [plan, offered]);
  return (
    <main
      style={{
        display: "grid",
        gridTemplateRows: "auto minmax(0, 1fr)",
        blockSize: "100dvh",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        fontFamily: "var(--culmen-font-family-text)",
      }}
    >
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.25rem 1rem",
          alignItems: "center",
          justifyContent: "space-between",
          minBlockSize: "2rem",
          padding: "0.625rem 1rem",
          borderBlockEnd: border,
        }}
      >
        <Heading level={1} size="sm">
          Launch plan
        </Heading>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <PlannerStatus plan={plan} />
          <ShareDocument open={shared} />
        </div>
      </header>
      <Panes plan={plan} />
    </main>
  );
}

const meta = {
  title: "Blocks/Document with an agent",
  parameters: {
    screenshot: { width: 1280, height: 860 },
    layout: "fullscreen",
    docs: { story: { height: "54rem" } },
  },
} satisfies Meta;

export default meta;

await import("@culmen/core/engines/document");

type Story = StoryObj<typeof meta>;

export const DocumentStart: Story = { render: () => <DocumentBlock /> };

export const DocumentWithChanges: Story = {
  parameters: { phoneHeight: 896 },
  render: () => <DocumentBlock asked />,
};

export const DocumentShared: Story = { render: () => <DocumentBlock shared /> };

export const DocumentForAgents: Story = { render: () => <DocumentBlock offered /> };
