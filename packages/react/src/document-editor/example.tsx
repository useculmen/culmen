"use client";

import "@culmen/css/document-editor.css";
import { useState } from "react";
import { DocumentEditor } from "./document-editor.tsx";
import type { DocumentChange } from "./types.ts";

export function Example() {
  const [text, setText] = useState("# Launch notes\n\nThe launch is on Tuesday.\n");
  const [changes, setChanges] = useState<readonly DocumentChange[]>([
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
      value={text}
      onValueChange={setText}
      changes={changes}
      onKeep={drop}
      onUndo={drop}
    />
  );
}
