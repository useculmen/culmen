import { openMicrophone } from "../../microphones.ts";
import type { VoiceProblem } from "../../voice-input.ts";

export interface VoiceRecordingOptions {
  onLevel?: (level: number) => void;
  onEnded?: () => void;
  live?: boolean;
  microphone?: string | undefined;
}

export interface VoiceRecording {
  sound: AsyncIterable<Blob>;
  stop: () => Promise<Blob>;
  discard: () => void;
}

const problems: Readonly<Record<string, VoiceProblem>> = {
  NotAllowedError: "denied",
  SecurityError: "denied",
  NotFoundError: "missing",
  OverconstrainedError: "missing",
  NotSupportedError: "unsupported",
};

export const voiceProblem = (error: unknown): VoiceProblem =>
  (error instanceof DOMException ? problems[error.name] : undefined) ?? "failed";

const partLength = 250;
const longestStart = 500;

const loudest = 0.25;

export const levelOf = (samples: Float32Array): number =>
  Math.min(
    1,
    Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length) / loudest,
  );

const watchLevel = (stream: MediaStream, onLevel: (level: number) => void) => {
  const context = new AudioContext();
  context.resume().catch(() => {});
  const analyser = context.createAnalyser();
  analyser.fftSize = 512;
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  let frame = 0;
  const measure = () => {
    analyser.getFloatTimeDomainData(samples);
    onLevel(levelOf(samples));
    frame = requestAnimationFrame(measure);
  };
  measure();
  return () => {
    cancelAnimationFrame(frame);
    void context.close();
  };
};

export async function recordVoice({
  onLevel,
  onEnded,
  live = false,
  microphone,
}: VoiceRecordingOptions = {}): Promise<VoiceRecording> {
  if (!navigator.mediaDevices || typeof MediaRecorder === "undefined")
    throw new DOMException("This page cannot record sound.", "NotSupportedError");
  const stream = await openMicrophone(microphone);
  const release = () => {
    for (const track of stream.getTracks()) track.stop();
  };
  try {
    const recorder = new MediaRecorder(stream);
    const parts: Blob[] = [];
    let another = Promise.withResolvers<boolean>();
    const { promise: finished, resolve } = Promise.withResolvers<Blob>();
    const finish = () => {
      another.resolve(false);
      resolve(new Blob(parts, { type: recorder.mimeType }));
    };
    recorder.addEventListener("dataavailable", ({ data }) => {
      if (data.size === 0) return;
      parts.push(data);
      another.resolve(true);
      another = Promise.withResolvers();
    });
    let isOver = false;
    recorder.addEventListener("stop", () => {
      finish();
      if (!isOver) onEnded?.();
    });
    const sound = {
      async *[Symbol.asyncIterator]() {
        for (let next = 0; next < parts.length || (await another.promise); next += 1)
          yield parts[next]!;
      },
    };
    recorder.start(live ? partLength : undefined);
    const startedAt = performance.now();
    const unwatch = onLevel ? watchLevel(stream, onLevel) : undefined;
    const end = () => {
      isOver = true;
      unwatch?.();
      if (recorder.state !== "inactive") recorder.stop();
      if (performance.now() - startedAt < longestStart) setTimeout(finish, longestStart);
      release();
    };
    return {
      sound,
      stop: () => {
        end();
        return finished;
      },
      discard: end,
    };
  } catch (error) {
    release();
    throw error;
  }
}
