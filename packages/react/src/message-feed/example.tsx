"use client";

import "@culmen/css/message.css";
import "@culmen/css/message-feed.css";
import { Message } from "../message/index.ts";
import { MessageFeed } from "./index.ts";

const messages = Array.from({ length: 1000 }, (_, index) => ({
  id: String(index),
  text: `Message ${index + 1}`,
}));

export function Example() {
  return (
    <div style={{ blockSize: "20rem" }}>
      <MessageFeed aria-label="Team channel" items={messages} itemKey={(message) => message.id}>
        {(message) => <Message author="Ada">{message.text}</Message>}
      </MessageFeed>
    </div>
  );
}
