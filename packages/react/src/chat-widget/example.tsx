"use client";

import "@culmen/css/chat-widget.css";
import "@culmen/css/conversation.css";
import "@culmen/css/message.css";
import "@culmen/css/prompt-input.css";
import { useState } from "react";
import { Conversation } from "../conversation/index.ts";
import { Message } from "../message/index.ts";
import { PromptInput } from "../prompt-input/index.ts";
import { ChatWidget } from "./index.ts";

export function Example() {
  const [questions, setQuestions] = useState<readonly { id: number; text: string }[]>([]);
  const [unread, setUnread] = useState(1);
  return (
    <ChatWidget
      title="Ask Northwind"
      description="Usually answers in a minute"
      unread={unread}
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
        {questions.map(({ id, text }) => (
          <Message key={id} from="user" author="You">
            {text}
          </Message>
        ))}
      </Conversation>
    </ChatWidget>
  );
}
