import "@culmen/css/comments.css";
import "@culmen/css/document-editor.css";
import spec from "@culmen/core/specs/document-editor";
import { createElementPlaces, type CommentThread, type NewCommentThread } from "@culmen/core";
import {
  documentChanges,
  documentComments,
  documentText,
  documentThreads,
  openEditedDocument,
} from "@culmen/conformance/samples/document";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import { createUseNarrow } from "../story-support/narrow.ts";
import { Comments } from "../comments/comments.tsx";
import { DocumentEditor } from "./document-editor.tsx";
import type { DocumentComment, DocumentEditorProps } from "./types.ts";

function Editing({ value = "", changes = [], ...props }: DocumentEditorProps) {
  const [text, setText] = useState(value);
  const [waiting, setWaiting] = useState(changes);
  const drop = (ids: readonly string[]) =>
    setWaiting((all) => all.filter(({ id }) => !ids.includes(id)));
  return (
    <DocumentEditor
      {...props}
      value={text}
      onValueChange={setText}
      changes={waiting}
      onKeep={drop}
      onUndo={drop}
    />
  );
}

function EditedByOthers(props: DocumentEditorProps) {
  const [{ you }] = useState(openEditedDocument);
  return <DocumentEditor {...props} shared={you.shared} people={you.people} />;
}

const people = [
  { value: "priya", label: "Priya" },
  { value: "tom", label: "Tom" },
  { value: "planner", label: "Planner", description: "Answers and suggests changes" },
];

const useNarrow = createUseNarrow("56rem");

const createPlaces = () => {
  let page: HTMLDivElement | null = null;
  return {
    attach: (element: HTMLDivElement | null) => {
      page = element;
    },
    places: createElementPlaces(
      () => page ?? undefined,
      (id) => page?.querySelector(`[data-comment="${CSS.escape(id)}"]`),
    ),
  };
};

function Commenting() {
  const [text, setText] = useState(documentText);
  const [passages, setPassages] = useState<readonly DocumentComment[]>(documentComments);
  const [threads, setThreads] = useState<readonly CommentThread[]>(documentThreads);
  const [fresh, setFresh] = useState<NewCommentThread | null>(null);
  const [current, setCurrent] = useState<string | null>("numbers");
  const isNarrow = useNarrow();
  const count = useRef(0);
  const [{ places, attach }] = useState(createPlaces);

  const nextId = (kind: string) => {
    count.current += 1;
    return `${kind}-${count.current}`;
  };
  const isLost = (id: string) =>
    passages.some((passage) => passage.id === id && passage.outdated === true);
  const discard = () => {
    const id = fresh?.id;
    setFresh(null);
    setPassages((all) => all.filter((passage) => passage.id !== id));
  };
  const settle = (id: string, resolved: boolean) =>
    setThreads((all) => all.map((thread) => (thread.id === id ? { ...thread, resolved } : thread)));
  const isOpen = (id: string) => !threads.some((thread) => thread.id === id && thread.resolved);

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: isNarrow ? "minmax(0, 1fr)" : "minmax(0, 1fr) 20rem",
        gap: "1rem",
        alignItems: "start",
        inlineSize: "calc(100vw - 2rem)",
        maxInlineSize: "68rem",
      }}
    >
      <div ref={attach}>
        <DocumentEditor
          aria-label="Launch plan"
          value={text}
          onValueChange={setText}
          comments={passages.filter(({ id }) => isOpen(id))}
          currentComment={fresh?.id ?? current}
          onCommentsChange={(moved) =>
            setPassages((all) =>
              all.map((passage) => moved.find(({ id }) => id === passage.id) ?? passage),
            )
          }
          onCommentPress={setCurrent}
          onComment={(passage) => {
            discard();
            const id = nextId("comment");
            setPassages((all) => [...all, { id, ...passage }]);
            setFresh({ id, about: passage.quote });
          }}
        />
      </div>
      <Comments
        threads={threads.map((thread) => ({ ...thread, outdated: isLost(thread.id) }))}
        places={places}
        newThread={fresh}
        current={current}
        onCurrentChange={setCurrent}
        mentions={people}
        onAdd={({ threadId, body }) => {
          const said = { id: nextId("said"), author: "You", time: "Now", body, mine: true };
          const started = fresh?.id === threadId ? fresh : null;
          setThreads((all) =>
            started
              ? [...all, { ...started, comments: [said] }]
              : all.map((thread) =>
                  thread.id === threadId
                    ? { ...thread, comments: [...thread.comments, said] }
                    : thread,
                ),
          );
          if (started) setFresh(null);
        }}
        onDiscard={discard}
        onResolve={(id) => settle(id, true)}
        onReopen={(id) => settle(id, false)}
      />
    </div>
  );
}

const meta = {
  title: "Components/Data display/DocumentEditor",
  component: DocumentEditor,
  parameters: { spec, screenshot: { width: 900, height: 820 }, phoneHeight: 920 },
  args: { "aria-label": "Launch plan", placeholder: "Write the plan" },
  render: (args) => <Editing {...args} />,
} satisfies Meta<typeof DocumentEditor>;

export default meta;

await import("@culmen/core/engines/document");

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Playground: Story = { args: { value: documentText } };

export const AgentChanges: Story = { args: { value: documentText, changes: documentChanges } };

export const ReadOnly: Story = {
  args: { value: documentText, changes: documentChanges.slice(0, 1), readOnly: true },
};

export const WithComments: Story = {
  parameters: { screenshot: { width: 1120, height: 860 }, phoneHeight: 1500 },
  render: () => <Commenting />,
};

export const EditedTogether: Story = { render: (args) => <EditedByOthers {...args} /> };
