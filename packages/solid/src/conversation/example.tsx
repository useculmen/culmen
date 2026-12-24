import "@culmen/css/conversation.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import { For } from "solid-js";
import { Markdown } from "../markdown/markdown.tsx";
import { Message } from "../message/message.tsx";
import { Conversation } from "./conversation.tsx";

const messages = [
  { id: "1", from: "user", text: "How do I retry a failed upload?" },
  { id: "2", from: "assistant", text: "Wrap the call in a loop that waits longer each time." },
] as const;

export function Example() {
  return (
    <div style={{ "block-size": "20rem" }}>
      <Conversation aria-label="Conversation about uploads">
        <For each={messages} keyed={(message) => message.id}>
          {(message) => (
            <Message from={message().from} author={message().from === "user" ? "You" : "Assistant"}>
              <Markdown>{message().text}</Markdown>
            </Message>
          )}
        </For>
      </Conversation>
    </div>
  );
}
