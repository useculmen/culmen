"use client";

import "@culmen/css/artifact-panel.css";
import "@culmen/css/code-block.css";
import "@culmen/css/markdown.css";
import type { ArtifactRow } from "@culmen/core";
import { CodeBlock } from "../code-block/index.ts";
import { Markdown } from "../markdown/index.ts";
import { ArtifactPanel } from "./index.ts";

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
      {({ version, view }) =>
        view === "source" ? (
          <CodeBlock language="md" code={notes[version ?? 2]!} />
        ) : (
          <Markdown>{notes[version ?? 2]!}</Markdown>
        )
      }
    </ArtifactPanel>
  );
}
