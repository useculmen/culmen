import "@culmen/css/suggestions.css";
import "@culmen/css/text.css";
import { createSignal } from "solid-js";
import { Text } from "../text/text.tsx";
import { Suggestions } from "./suggestions.tsx";

export function Example() {
  const [prompt, setPrompt] = createSignal("nothing yet");
  return (
    <>
      <Text>You sent {prompt()}.</Text>
      <Suggestions
        aria-label="Suggested prompts"
        items={["Add jitter to the wait", "Write a test for retry"]}
        onSelect={setPrompt}
      />
    </>
  );
}
