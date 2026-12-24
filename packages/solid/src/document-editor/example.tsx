import "@culmen/css/document-editor.css";
import { createSignal } from "solid-js";
import { DocumentEditor, type DocumentChange } from "./document-editor.tsx";

export function Example() {
  const [text, setText] = createSignal("# Launch notes\n\nThe launch is on Tuesday.\n");
  const [changes, setChanges] = createSignal<readonly DocumentChange[]>([
    {
      id: "date",
      before: "on Tuesday",
      after: "on Thursday, after the freeze",
      label: "Match the release calendar",
      by: { kind: "agent", id: "planner", name: "Planner" },
    },
  ]);
  const drop = (ids: readonly string[]) =>
    setChanges((waiting) => waiting.filter(({ id }) => !ids.includes(id)));
  return (
    <DocumentEditor
      aria-label="Launch notes"
      value={text()}
      onValueChange={setText}
      changes={changes()}
      onKeep={drop}
      onUndo={drop}
    />
  );
}
