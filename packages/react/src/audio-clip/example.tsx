"use client";

import "@culmen/css/audio-clip.css";
import { AudioClip } from "./audio-clip.tsx";

export function Example() {
  return (
    <AudioClip
      aria-label="Voice message from Maya Chen"
      src="/voice-message.mp3"
      duration={12}
      peaks={[0.2, 0.6, 0.9, 0.5, 0.7, 0.3, 0.8, 0.4]}
      transcript="I tried the retry on a slow connection, and the second wait is still too short."
    />
  );
}
