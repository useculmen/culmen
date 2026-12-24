import type { VoiceTransport } from "@culmen/core/engines/voice-session";

const answer =
  "Three invoices are open. The oldest one is from March, and the supplier has sent two reminders. Shall I prepare the payment?";

export const recordedVoice: VoiceTransport = {
  connect: async ({ signal, onEvent }) => {
    const context = new AudioContext();
    const voice = new OscillatorNode(context, { type: "triangle", frequency: 160 });
    const loudness = new GainNode(context, { gain: 0 });
    const output = context.createMediaStreamDestination();
    voice.connect(loudness).connect(output);
    voice.start();
    await context.resume();
    const speak = () => {
      onEvent({ type: "person-text", id: "p", text: "Which invoices are still open?", done: true });
      onEvent({ type: "agent-text", id: "a", delta: answer });
      onEvent({ type: "agent-started", id: "a" });
      let at = context.currentTime;
      for (const word of answer.split(" ")) {
        loudness.gain.setTargetAtTime(0.12, at, 0.02);
        at += word.length * 0.055;
        loudness.gain.setTargetAtTime(0, at, 0.02);
        at += /[.,?]$/.test(word) ? 0.45 : 0.06;
      }
      setTimeout(
        () => onEvent({ type: "agent-stopped", id: "a" }),
        (at - context.currentTime) * 1000,
      );
    };
    const timer = setTimeout(speak, 1500);
    signal.addEventListener("abort", () => clearTimeout(timer));
    return {
      sound: output.stream,
      cut: () => loudness.gain.cancelScheduledValues(0).setValueAtTime(0, context.currentTime),
      close: () => void context.close(),
    };
  },
};
