import "@culmen/css/document-editor.css";
import spec from "@culmen/core/specs/document-editor";
import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { documentChanges, documentText } from "@culmen/conformance/samples/document";
import { DocumentEditor, type DocumentEditorProps } from "./document-editor.tsx";

function Editing(props: DocumentEditorProps) {
  const [text, setText] = createSignal(() => props.value ?? "");
  const [changes, setChanges] = createSignal(() => props.changes ?? []);
  const drop = (ids: readonly string[]) =>
    setChanges((waiting) => waiting.filter(({ id }) => !ids.includes(id)));
  return (
    <DocumentEditor
      {...props}
      value={text()}
      onValueChange={setText}
      changes={changes()}
      onKeep={drop}
      onUndo={drop}
    />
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
