import type { MessageGroup } from "../translate.ts";

export const voiceSessionMessages = {
  "voiceSession.label": "Voice conversation",
  "voiceSession.agent": "Agent",
  "voiceSession.start": "Start talking",
  "voiceSession.cancel": "Cancel",
  "voiceSession.end": "End",
  "voiceSession.mute": "Mute microphone",
  "voiceSession.interrupt": "Stop speaking",
  "voiceSession.captions": "Captions",
  "voiceSession.preparing": "Connecting",
  "voiceSession.running": "Connected. You can speak now",
  "voiceSession.done": "Conversation ended",
  "voiceSession.listening": "Listening",
  "voiceSession.muted": "Microphone is off",
  "voiceSession.person": "You are speaking",
  "voiceSession.speaking": "{agent} is speaking",
  "voiceSession.denied": "Allow the microphone in your browser, then try again",
  "voiceSession.missing": "No microphone found",
  "voiceSession.unsupported": "This page cannot use a microphone",
  "voiceSession.failed": "The conversation was cut off. Try again",
} as const satisfies MessageGroup;
