"use client";

import "@culmen/css/conversation.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import { Markdown } from "../markdown/index.ts";
import { Message } from "../message/index.ts";
import { Conversation } from "./index.ts";

const messages = [
  { id: "1", from: "user", text: "How do I retry a failed upload?" },
  { id: "2", from: "assistant", text: "Wrap the call in a loop that waits longer each time." },
] as const;

export function Example() {
  return (
    <div style={{ blockSize: "20rem" }}>
      <Conversation aria-label="Conversation about uploads">
        {messages.map(({ id, from, text }) => (
          <Message key={id} from={from} author={from === "user" ? "You" : "Assistant"}>
            <Markdown>{text}</Markdown>
          </Message>
        ))}
      </Conversation>
    </div>
  );
}
