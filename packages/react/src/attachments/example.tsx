"use client";

import "@culmen/css/attachments.css";
import type { Attachment } from "@culmen/core";
import { useState } from "react";
import { Attachments } from "./index.ts";

export function Example() {
  const [files, setFiles] = useState<readonly Attachment[]>([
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
      attachments={files}
      onRemove={(id) => setFiles((all) => all.filter((file) => file.id !== id))}
    />
  );
}
