import "@culmen/css/prompt-input.css";
import "@culmen/css/text.css";
import { createSignal, For } from "solid-js";
import { Text } from "../text/text.tsx";
import { PromptInput } from "./prompt-input.tsx";

export function Example() {
  const [prompts, setPrompts] = createSignal<readonly string[]>([]);
  const [streaming, setStreaming] = createSignal(false);
  return (
    <>
      <For each={prompts()}>{(prompt) => <Text as="p">{prompt}</Text>}</For>
      <PromptInput
        aria-label="Message the assistant"
        placeholder="Ask about your code"
        streaming={streaming()}
        onSubmit={(prompt) => {
          setPrompts((all) => [...all, prompt]);
          setStreaming(true);
        }}
        onStop={() => setStreaming(false)}
      />
    </>
  );
}
