import "@culmen/css/voice-session.css";
import { recordedVoice } from "@culmen/conformance/samples/recorded-voice";
import { createRunLog } from "@culmen/core/engines/runs";
import spec from "@culmen/core/specs/voice-session";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { VoiceSession } from "./voice-session.tsx";

const meta = {
  title: "Components/Conversation/VoiceSession",
  component: VoiceSession,
  parameters: { spec },
  args: {
    transport: recordedVoice,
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
