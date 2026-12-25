import "@culmen/css/chat-widget.css";
import "@culmen/css/conversation.css";
import "@culmen/css/message.css";
import "@culmen/css/prompt-input.css";
import { createSignal, For } from "solid-js";
import { Conversation } from "../conversation/conversation.tsx";
import { Message } from "../message/message.tsx";
import { PromptInput } from "../prompt-input/prompt-input.tsx";
import { ChatWidget } from "./chat-widget.tsx";

export function Example() {
  const [questions, setQuestions] = createSignal<readonly { id: number; text: string }[]>([]);
  const [unread, setUnread] = createSignal(1);
  return (
    <ChatWidget
      title="Ask Northwind"
      description="Usually answers in a minute"
      unread={unread()}
      onOpenChange={(open) => {
        if (open) setUnread(0);
      }}
      footer={
        <PromptInput
          aria-label="Your question"
          placeholder="Ask a question"
          onSubmit={(text) => setQuestions((all) => [...all, { id: all.length, text }])}
        />
      }
    >
      <Conversation aria-label="Conversation with Northwind">
        <Message author="Assistant">Hi! What can I help you with?</Message>
        <For each={questions()} keyed={(question) => question.id}>
          {(question) => (
            <Message from="user" author="You">
              {question().text}
            </Message>
          )}
        </For>
      </Conversation>
    </ChatWidget>
  );
}
