import { createRunLog } from "@culmen/core/engines/runs";
import type { HeardMessage, VoiceEvent, VoiceTransport } from "@culmen/core/engines/voice-session";
import { createTone } from "./tone.ts";

export const createVoiceFixture = () => {
  const microphones: MediaStream[] = [];
  const cuts: HeardMessage[] = [];
  let send: ((event: VoiceEvent) => void) | undefined;
  let closed = 0;
  const transport: VoiceTransport = {
    connect: async ({ microphone, onEvent }) => {
      microphones.push(microphone);
      send = onEvent;
      return {
        sound: createTone(),
        cut: (heard) => cuts.push(heard),
        close: () => (closed += 1),
      };
    },
  };
  return {
    props: { transport, log: createRunLog({ now: () => 1 }), runId: "run" },
    microphones,
    cuts,
    closed: () => closed,
    send: (event: VoiceEvent) => send?.(event),
    openMicrophone: async () => createTone(),
  };
};

export type VoiceFixture = ReturnType<typeof createVoiceFixture>;
