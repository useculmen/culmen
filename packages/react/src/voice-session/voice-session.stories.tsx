import "@culmen/css/voice-session.css";
import { recordedVoice } from "@culmen/conformance/samples/recorded-voice";
import { createRunLog } from "@culmen/core/engines/runs";
import spec from "@culmen/core/specs/voice-session";
import { useState } from "react";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { VoiceSessionProps } from "./types.ts";
import { VoiceSession } from "./voice-session.tsx";

function Recorded(props: VoiceSessionProps) {
  const [log] = useState(() => createRunLog());
  return (
    <div style={{ inlineSize: "min(32rem, 100vw - 2rem)" }}>
      <VoiceSession {...props} log={log} />
    </div>
  );
}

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
  render: (args) => <Recorded {...args} />,
} satisfies Meta<typeof VoiceSession>;

export default meta;

type Story = StoryObj<typeof meta>;

export const RecordedVoice: Story = {};
