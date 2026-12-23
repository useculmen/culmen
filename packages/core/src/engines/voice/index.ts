import type { VoiceProblem } from "../../voice-input.ts";

export interface VoiceRecordingOptions {
  onLevel?: (level: number) => void;
  onEnded?: () => void;
}

export interface VoiceRecording {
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
}: VoiceRecordingOptions = {}): Promise<VoiceRecording> {
  if (!navigator.mediaDevices || typeof MediaRecorder === "undefined")
    throw new DOMException("This page cannot record sound.", "NotSupportedError");
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const release = () => {
    for (const track of stream.getTracks()) track.stop();
  };
  try {
    const recorder = new MediaRecorder(stream);
    const parts: Blob[] = [];
    const finished = new Promise<Blob>((resolve) => {
      recorder.addEventListener("dataavailable", ({ data }) => parts.push(data));
      recorder.addEventListener("stop", () =>
        resolve(new Blob(parts, { type: recorder.mimeType })),
      );
    });
    if (onEnded) for (const track of stream.getTracks()) track.addEventListener("ended", onEnded);
    recorder.start();
    const unwatch = onLevel ? watchLevel(stream, onLevel) : undefined;
    const end = () => {
      unwatch?.();
      if (recorder.state !== "inactive") recorder.stop();
      release();
    };
    return {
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
