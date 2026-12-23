import type { MessageGroup } from "../translate.ts";

export const audioClipMessages = {
  "audioClip.play": "Play",
  "audioClip.pause": "Pause",
  "audioClip.position": "Position",
  "audioClip.time": "{at} of {length}",
  "audioClip.speed": "Speed, {rate}",
  "audioClip.transcript": "Transcript",
  "audioClip.failed": "This recording does not play here",
} as const satisfies MessageGroup;
