"use client";

import "@culmen/css/captions.css";
import type { ChatMessage } from "@culmen/core";
import { Captions } from "./captions.tsx";

const say = (id: string, from: ChatMessage["from"], text: string): ChatMessage => ({
  id,
  from,
  parts: [{ type: "text", id, text, streaming: false }],
});

export function Example() {
  return (
    <Captions
      messages={[
        say("1", "user", "Which invoices are open?"),
        say("2", "assistant", "Three invoices are open."),
      ]}
    />
  );
}
