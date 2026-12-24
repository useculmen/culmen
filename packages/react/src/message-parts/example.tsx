"use client";

import "@culmen/css/message.css";
import "@culmen/css/message-parts.css";
import type { ChatMessage } from "@culmen/core";
import { Message } from "../message/index.ts";
import { MessageParts } from "./index.ts";

const message: ChatMessage = {
  id: "answer",
  from: "assistant",
  parts: [
    { type: "tool-call", id: "read", tool: "read_file", status: "done", input: '{"path":"a.ts"}' },
    { type: "text", id: "text", text: "The file is **ready**.", streaming: false },
  ],
};

export function Example() {
  return (
    <Message author="Assistant">
      <MessageParts parts={message.parts} media={["https://files.example.com"]} />
    </Message>
  );
}
