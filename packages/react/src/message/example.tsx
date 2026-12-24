"use client";

import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import { Markdown } from "../markdown/index.ts";
import { Message } from "./index.ts";

export function Example() {
  return (
    <>
      <Message from="user" author="You">
        How do I retry a failed upload?
      </Message>
      <Message author="Assistant">
        <Markdown>{"Wrap the call in a loop, and **wait longer** each time."}</Markdown>
      </Message>
    </>
  );
}
