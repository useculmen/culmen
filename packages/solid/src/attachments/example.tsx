import "@culmen/css/attachments.css";
import type { Attachment } from "@culmen/core";
import { createSignal } from "solid-js";
import { Attachments } from "./attachments.tsx";

export function Example() {
  const [files, setFiles] = createSignal<readonly Attachment[]>([
    { id: "trace", name: "upload-trace.log", size: 48_200, type: "text/plain" },
    {
      id: "recording",
      name: "screen-recording.mov",
      size: 84_000_000,
      type: "video/quicktime",
      status: "failed",
      error: "Larger than the 50 MB limit",
    },
  ]);
  return (
    <Attachments
      attachments={files()}
      onRemove={(id) => setFiles((all) => all.filter((file) => file.id !== id))}
    />
  );
}
