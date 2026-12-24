"use client";

import "@culmen/css/text-area.css";
import "@culmen/css/voice-input.css";
import { useState } from "react";
import { TextArea } from "../text-area/index.ts";
import { VoiceInput } from "./index.ts";

export function Example() {
  const [text, setText] = useState("");
  return (
    <>
      <TextArea label="What should the agent do?" value={text} onValueChange={setText} />
      <VoiceInput
        onRecord={(sound) =>
          fetch("/api/transcribe", { method: "POST", body: sound })
            .then((response) => response.text())
            .then((written) => {
              setText(written);
            })
        }
      />
    </>
  );
}
