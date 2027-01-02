import "@culmen/css/artifact-panel.css";
import "@culmen/css/file-viewer.css";
import type { ArtifactRow } from "@culmen/core";
import { FileViewer } from "../file-viewer/file-viewer.tsx";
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
        <FileViewer fileName="release-notes.md" text={notes[version ?? 2]} view={view} />
      )}
    </ArtifactPanel>
  );
}
