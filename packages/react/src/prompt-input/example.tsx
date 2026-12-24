"use client";

import "@culmen/css/prompt-input.css";
import "@culmen/css/text.css";
import { useState } from "react";
import { Text } from "../text/index.ts";
import { PromptInput } from "./index.ts";

export function Example() {
  const [prompts, setPrompts] = useState<readonly string[]>([]);
  const [streaming, setStreaming] = useState(false);
  return (
    <>
      {prompts.map((prompt, index) => (
        <Text key={index} as="p">
          {prompt}
        </Text>
      ))}
      <PromptInput
        aria-label="Message the assistant"
        placeholder="Ask about your code"
        streaming={streaming}
        onSubmit={(prompt) => {
          setPrompts((all) => [...all, prompt]);
          setStreaming(true);
        }}
        onStop={() => setStreaming(false)}
      />
    </>
  );
}
