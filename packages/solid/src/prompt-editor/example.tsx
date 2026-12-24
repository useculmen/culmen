import "@culmen/css/prompt-editor.css";
import "@culmen/css/text.css";
import { createSignal } from "solid-js";
import { Text } from "../text/text.tsx";
import { PromptEditor } from "./prompt-editor.tsx";

export function Example() {
  const [sent, setSent] = createSignal("nothing yet");
  return (
    <>
      <Text>You sent {sent()}.</Text>
      <PromptEditor
        aria-label="Message the assistant"
        placeholder="Ask about your code"
        onSubmit={(_value, text) => setSent(text)}
      />
    </>
  );
}
