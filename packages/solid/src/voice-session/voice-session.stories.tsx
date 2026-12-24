import "@culmen/css/voice-session.css";
import { createRunLog } from "@culmen/core/engines/runs";
import type { VoiceTransport } from "@culmen/core/engines/voice-session";
import spec from "@culmen/core/specs/voice-session";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { VoiceSession } from "./voice-session.tsx";

const answer =
  "Three invoices are open. The oldest one is from March, and the supplier has sent two reminders. Shall I prepare the payment?";

const recorded: VoiceTransport = {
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

const meta = {
  title: "Components/Conversation/VoiceSession",
  component: VoiceSession,
  parameters: { spec },
  args: {
    transport: recorded,
    log: createRunLog(),
    runId: "invoices",
    agent: "Ada",
    onStatusChange: fn(),
  },
  render: (args) => (
    <div style={{ "inline-size": "min(32rem, 100vw - 2rem)" }}>
      <VoiceSession {...args} log={createRunLog()} />
    </div>
  ),
} satisfies Meta<typeof VoiceSession>;

export default meta;

type Story = StoryObj<typeof meta>;

export const RecordedVoice: Story = {};
