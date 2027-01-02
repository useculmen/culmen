"use client";

import "@culmen/css/file-viewer.css";
import { FileViewer } from "./file-viewer.tsx";

export function Example() {
  return (
    <FileViewer
      fileName="release-notes.md"
      text={"# Release notes\n\n- Uploads stop retrying after three attempts."}
    />
  );
}
