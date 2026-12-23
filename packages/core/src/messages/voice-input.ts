import type { MessageGroup } from "../translate.ts";

export const voiceInputMessages = {
  "voiceInput.label": "Voice input",
  "voiceInput.start": "Speak",
  "voiceInput.stop": "Stop and use it",
  "voiceInput.discard": "Discard",
  "voiceInput.preparing": "Waiting for the microphone",
  "voiceInput.running": "Listening",
  "voiceInput.writing": "Writing it down",
  "voiceInput.denied": "Allow the microphone in your browser, then try again",
  "voiceInput.missing": "No microphone found",
  "voiceInput.unsupported": "This page cannot use a microphone",
  "voiceInput.failed": "That did not work. Try again",
} as const satisfies MessageGroup;
