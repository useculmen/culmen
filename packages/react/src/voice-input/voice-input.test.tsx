import "@culmen/css/voice-input.css";
import { canRecord, describeVoiceInput } from "@culmen/conformance/voice-input";
import { Activity, StrictMode } from "react";
import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { VoiceInput } from "./voice-input.tsx";

describeVoiceInput(({ class: className, ...props }, container) =>
  mount(<VoiceInput onRecord={() => {}} {...props} className={className} />, container),
);

test.runIf(canRecord)(
  "can be stopped after it is disabled, and lets go of the microphone when it is removed",
  async () => {
    const stream = new AudioContext().createMediaStreamDestination().stream;
    vi.spyOn(navigator.mediaDevices, "getUserMedia").mockResolvedValue(stream);
    const { dispose, set } = mountWith(
      false,
      (disabled) => (
        <StrictMode>
          <VoiceInput disabled={disabled} />
        </StrictMode>
      ),
      document.body,
    );
    const root = document.querySelector<HTMLElement>(".culmen-voice-input")!;
    await userEvent.click(root.querySelector("button")!);
    await expect.poll(() => root.dataset["status"]).toBe("running");
    set(true);
    expect(root.querySelector("button")!.disabled).toBe(false);
    dispose();
    expect(stream.getTracks()[0]!.readyState).toBe("ended");
    vi.restoreAllMocks();
  },
);

test.runIf(canRecord).each(["running", "writing"])(
  "can record again after it was hidden while %s",
  async (status) => {
    vi.spyOn(navigator.mediaDevices, "getUserMedia").mockImplementation(
      async () => new AudioContext().createMediaStreamDestination().stream,
    );
    const { dispose, set } = mountWith<"visible" | "hidden">(
      "visible",
      (mode) => (
        <Activity mode={mode}>
          <VoiceInput onRecord={() => new Promise(() => {})} />
        </Activity>
      ),
      document.body,
    );
    const root = document.querySelector<HTMLElement>(".culmen-voice-input")!;
    const toggle = root.querySelector("button")!;
    await userEvent.click(toggle);
    await expect.poll(() => root.dataset["status"]).toBe("running");
    if (status === "writing") await userEvent.click(toggle);
    expect(root.dataset["status"]).toBe(status);
    set("hidden");
    set("visible");
    await expect.poll(() => root.dataset["status"]).toBe("idle");
    await userEvent.click(toggle);
    await expect.poll(() => root.dataset["status"]).toBe("running");
    dispose();
    vi.restoreAllMocks();
  },
);
