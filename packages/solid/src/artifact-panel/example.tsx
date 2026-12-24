import "@culmen/css/artifact-panel.css";
import "@culmen/css/markdown.css";
import type { ArtifactRow } from "@culmen/core";
import { Show } from "solid-js";
import { CodeBlock } from "../code-block/code-block.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { ArtifactPanel } from "./artifact-panel.tsx";

const notes: Record<number, string> = {
  1: "# Release notes\n\nUploads are more reliable.",
  2: "# Release notes\n\n- Uploads stop retrying after three attempts.",
};

const artifacts: ArtifactRow[] = [
  {
    id: "notes",
    title: "Release notes",
    kind: "document",
    versions: [
      { version: 1, note: "First draft" },
      { version: 2, note: "Adds the fixes" },
    ],
    views: [
      { value: "preview", label: "Preview" },
      { value: "source", label: "Source" },
    ],
  },
];

export function Example() {
  return (
    <ArtifactPanel items={artifacts}>
      {({ version, view }) => (
        <Show when={view === "source"} fallback={<Markdown>{notes[version ?? 2]!}</Markdown>}>
          <CodeBlock language="md" code={notes[version ?? 2]!} />
        </Show>
      )}
    </ArtifactPanel>
  );
}
