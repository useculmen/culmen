"use client";

import "@culmen/css/voice-session.css";
import { createRunLog } from "@culmen/core/engines/runs";
import type { VoiceEvent } from "@culmen/core/engines/voice-session";
import { VoiceSession } from "./voice-session.tsx";

const log = createRunLog();

const connect = async () => {
  const { createWebRtcVoice } = await import("@culmen/core/adapters/webrtc-voice");
  return createWebRtcVoice({
    exchange: (offer, signal) =>
      fetch("/api/voice", { method: "POST", body: offer, signal }).then((answer) => answer.text()),
    read: (message) => [message as VoiceEvent],
    cut: ({ id, playedFor }) => [{ type: "cut", id, playedFor }],
  });
};

export function Example() {
  return <VoiceSession transport={connect} log={log} runId="invoices" agent="Ada" />;
}
