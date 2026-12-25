import "@culmen/css/voice-input.css";
import { canRecord, describeVoiceInput } from "@culmen/conformance/voice-input";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { VoiceInput } from "./voice-input.tsx";

describeVoiceInput((props, container) => {
  const dispose = render(() => <VoiceInput onRecord={() => {}} {...props} />, container);
  flush();
  return dispose;
});

test.runIf(canRecord)(
  "can be stopped after it is disabled, and lets go of the microphone when it is removed",
  async () => {
    const [disabled, setDisabled] = createSignal(false);
    const stream = new AudioContext().createMediaStreamDestination().stream;
    vi.spyOn(navigator.mediaDevices, "getUserMedia").mockResolvedValue(stream);
    const dispose = render(() => <VoiceInput disabled={disabled()} />, document.body);
    flush();
    const root = document.querySelector<HTMLElement>(".culmen-voice-input")!;
    await userEvent.click(root.querySelector("button")!);
    await expect.poll(() => root.dataset.status).toBe("running");
    setDisabled(true);
    flush();
    expect(root.querySelector("button")!.disabled).toBe(false);
    dispose();
    expect(stream.getTracks()[0]!.readyState).toBe("ended");
    vi.restoreAllMocks();
  },
);
