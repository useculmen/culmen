import "@culmen/css/text-area.css";
import "@culmen/css/voice-input.css";
import { createSignal } from "solid-js";
import { TextArea } from "../text-area/text-area.tsx";
import { VoiceInput } from "./voice-input.tsx";

export function Example() {
  const [text, setText] = createSignal("");
  return (
    <>
      <TextArea label="What should the agent do?" value={text()} onValueChange={setText} />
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
