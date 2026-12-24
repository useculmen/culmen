import type { MessagePart } from "@culmen/core";

export const messagePartsFixture: readonly MessagePart[] = [
  {
    type: "tool-call",
    id: "read",
    tool: "read_file",
    status: "done",
    input: "src/upload.ts",
  },
  { type: "text", id: "answer", text: "The client waits before each attempt.", streaming: false },
  { type: "file", id: "log", kind: "document", name: "upload.log", url: "https://a.example/log" },
  { type: "source", id: "guide", title: "Retry guide", url: "https://a.example/guide" },
];
