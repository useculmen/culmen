"use client";

import "@culmen/css/suggestions.css";
import "@culmen/css/text.css";
import { useState } from "react";
import { Text } from "../text/index.ts";
import { Suggestions } from "./index.ts";

export function Example() {
  const [prompt, setPrompt] = useState("nothing yet");
  return (
    <>
      <Text>You sent {prompt}.</Text>
      <Suggestions
        aria-label="Suggested prompts"
        items={["Add jitter to the wait", "Write a test for retry"]}
        onSelect={setPrompt}
      />
    </>
  );
}
