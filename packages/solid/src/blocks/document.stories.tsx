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
import { createSignal, For, onCleanup, onSettled, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AccessList } from "../access-list/access-list.tsx";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { Conversation } from "../conversation/conversation.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { DocumentEditor } from "../document-editor/document-editor.tsx";
import { Heading } from "../heading/heading.tsx";
import { Message } from "../message/message.tsx";
import { PromptEditor } from "../prompt-editor/prompt-editor.tsx";
import { Resizable } from "../resizable/resizable.tsx";
import { createNarrow } from "../story-support/narrow.ts";
import { Suggestions } from "../suggestions/suggestions.tsx";
import { Tabs } from "../tabs/tabs.tsx";

const border = "1px solid var(--culmen-color-border-default)";

function ShareDocument(props: { open?: boolean }) {
  const [entries, setEntries] = createSignal(documentEntries);
  const [general, setGeneral] = createSignal(documentGeneral);
  return (
    <Dialog.Root defaultOpen={props.open ?? false}>
      <Dialog.Trigger variant="outline" size="sm">
        Share
      </Dialog.Trigger>
      <Dialog.Content size="lg">
        <Dialog.Title>Share Launch plan</Dialog.Title>
        <Dialog.Body>
          <AccessList
            label="Share Launch plan"
            entries={entries()}
            roles={documentRoles}
            ownerRole="owner"
            general={general()}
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

function DocumentBlock(props: { asked?: boolean; offered?: boolean; shared?: boolean }) {
  const start = untrack(() => props.asked ?? false);
  const [text, setText] = createSignal(documentText);
  const [changes, setChanges] = createSignal<readonly DocumentChange[]>(
    start ? documentChanges : [],
  );
  const [messages, setMessages] = createSignal<readonly Sent[]>(start ? firstMessages : []);
  const [isRunning, setRunning] = createSignal(false);
  const [view, setView] = createSignal("document");
  const narrow = createNarrow("56rem");
  let count = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));

  const add = (from: Sent["from"], body: string) =>
    setMessages((all) => [...all, { id: `message-${count++}`, from, text: body }]);
  const suggest = (added: readonly Suggested[]) => {
    const given = added.map((change) => ({ ...change, id: `change-${count++}` }));
    setChanges((all) => [...all, ...given]);
    return given.map(({ id }) => id);
  };
  const drop = (ids: readonly string[]) =>
    setChanges((all) => all.filter(({ id }) => !ids.includes(id)));

  const ask = (prompt: string) => {
    if (prompt.trim() === "" || isRunning()) return;
    add("user", prompt);
    setRunning(true);
    timer = setTimeout(() => {
      const waiting = changes().map(({ before }) => before);
      const found = documentChanges.filter(
        (change) => fits(text(), change) && !waiting.includes(change.before),
      );
      suggest(found);
      setRunning(false);
      add(
        "assistant",
        found.length === 0
          ? "I have nothing to add to what is there."
          : `I suggest ${countOf(found.length)}. Keep the ones you want in the document.`,
      );
    }, plannerDelay);
  };

  onSettled(() => {
    if (!props.offered) return;
    const { readDocument, suggestChanges } = blocks.document.actions;
    const operator = createOperator();
    operator.offer({
      readDocument: defineAction(readDocument, () => ({
        text: text(),
        waiting: changes().map(({ id, before, after, label }) => ({ id, before, after, label })),
      })),
      suggestChanges: defineAction(suggestChanges, ({ changes: added }) => {
        const lost = added.find((change) => !fits(text(), change));
        if (lost)
          throw new Error(`This text must occur once in the document: ${lost.before || "(empty)"}`);
        return { ids: suggest(added.map((change) => ({ ...change, by: outside }))) };
      }),
    });
    connectWebMcp(operator);
    return operator.destroy;
  });

  const status = () => (
    <Show
      when={!isRunning()}
      fallback={<AgentStatus status="running" label="Reading the document" />}
    >
      <Show when={changes().length > 0}>
        <AgentStatus status="waiting" label={`${countOf(changes().length)} to review`} />
      </Show>
    </Show>
  );

  const page = () => (
    <div
      style={{
        "box-sizing": "border-box",
        "block-size": "100%",
        padding: narrow() ? "0" : "1rem",
        overflow: "auto",
      }}
    >
      <DocumentEditor
        aria-label="Launch plan"
        placeholder="Write the plan"
        style={{ "min-block-size": "100%" }}
        value={text()}
        onValueChange={setText}
        changes={changes()}
        onKeep={drop}
        onUndo={drop}
      />
    </div>
  );

  const agent = () => (
    <section
      aria-label="Planner"
      style={{
        display: "grid",
        "grid-template-rows": "minmax(0, 1fr) auto",
        "box-sizing": "border-box",
        "block-size": "100%",
        background: "var(--culmen-color-bg-surface)",
      }}
    >
      <Conversation aria-label="Conversation with the planner">
        <For
          each={messages()}
          keyed={({ id }) => id}
          fallback={<Message author="Planner">What should change in this document?</Message>}
        >
          {(message) => (
            <Message from={message().from} author={message().from === "user" ? "You" : "Planner"}>
              {message().text}
            </Message>
          )}
        </For>
      </Conversation>
      <div style={{ display: "grid", gap: "0.75rem", padding: "0 1rem 1rem" }}>
        <Show when={messages().length === 0}>
          <Suggestions
            aria-label="Suggested prompts"
            items={["Make the rollout safer", "Use the numbers from the pilot"]}
            onSelect={ask}
          />
        </Show>
        <PromptEditor
          aria-label="Message the planner"
          placeholder="Ask for a change"
          disabled={isRunning()}
          onSubmit={(_, prompt) => ask(prompt)}
        />
      </div>
    </section>
  );

  return (
    <main
      style={{
        display: "grid",
        "grid-template-rows": "auto minmax(0, 1fr)",
        "block-size": "100dvh",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        "font-family": "var(--culmen-font-family-text)",
      }}
    >
      <header
        style={{
          display: "flex",
          "flex-wrap": "wrap",
          gap: "0.25rem 1rem",
          "align-items": "center",
          "justify-content": "space-between",
          "min-block-size": "2rem",
          padding: "0.625rem 1rem",
          "border-block-end": border,
        }}
      >
        <Heading level={1} size="sm">
          Launch plan
        </Heading>
        <div style={{ display: "flex", gap: "0.75rem", "align-items": "center" }}>
          {status()}
          <ShareDocument open={props.shared ?? false} />
        </div>
      </header>
      <Show
        when={narrow()}
        fallback={
          <Resizable.Root>
            <Resizable.Panel minSize={45}>{page()}</Resizable.Panel>
            <Resizable.Handle aria-label="Resize the conversation" />
            <Resizable.Panel defaultSize={32} minSize={24}>
              {agent()}
            </Resizable.Panel>
          </Resizable.Root>
        }
      >
        <Tabs.Root
          value={view()}
          onValueChange={(next) => next !== null && setView(next)}
          style={{ "min-block-size": 0, gap: 0 }}
        >
          <Tabs.List aria-label="Parts of the screen">
            <Tabs.Tab value="document">Document</Tabs.Tab>
            <Tabs.Tab value="agent">Planner</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="document" style={{ "min-block-size": 0 }}>
            {page()}
          </Tabs.Panel>
          <Tabs.Panel value="agent" style={{ "min-block-size": 0 }}>
            {agent()}
          </Tabs.Panel>
        </Tabs.Root>
      </Show>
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
