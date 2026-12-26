import type { VoiceInputStatus, VoiceProblem } from "@culmen/core";
import type { VoiceRecording } from "@culmen/core/engines/voice";

export interface RecorderOptions {
  maxDuration: number | undefined;
  microphone: string | undefined;
  onRecord: ((sound: Blob, duration: number) => void | Promise<void>) | undefined;
  onListen: ((sound: AsyncIterable<Blob>, signal: AbortSignal) => Promise<void>) | undefined;
}

export interface RecorderEvents {
  options: () => RecorderOptions;
  onStatus: (status: VoiceInputStatus, problem?: VoiceProblem) => void;
  onSeconds: (seconds: number) => void;
  onLevel: (level: number) => void;
}

export function createRecorder({ options, onStatus, onSeconds, onLevel }: RecorderEvents) {
  let recording: VoiceRecording | undefined;
  let listener: AbortController | undefined;
  let heard: Promise<void> | undefined;
  let attempt = 0;
  let startedAt = 0;
  let timer: ReturnType<typeof setInterval> | undefined;

  const release = () => {
    attempt += 1;
    clearInterval(timer);
    const last = recording;
    recording = undefined;
    return last;
  };

  const drop = () => {
    release()?.discard();
    listener?.abort();
  };

  const finish = async () => {
    const duration = (performance.now() - startedAt) / 1000;
    const last = recording && release();
    if (!last) return;
    const mine = attempt;
    onStatus("writing");
    try {
      const sound = last.stop();
      await Promise.all([heard, sound.then((whole) => options().onRecord?.(whole, duration))]);
      if (mine === attempt) onStatus("idle");
    } catch {
      if (mine === attempt) onStatus("failed", "failed");
    }
  };

  const listen = ({ sound }: VoiceRecording, mine: number) => {
    const { onListen } = options();
    heard = undefined;
    if (!onListen) return;
    const { signal } = (listener = new AbortController());
    heard = (async () => onListen(sound, signal))();
    const ended = () => mine === attempt && void finish();
    heard.then(ended, ended);
  };

  const start = async () => {
    const mine = ++attempt;
    onStatus("preparing");
    const engine = await import("@culmen/core/engines/voice").catch(() => undefined);
    if (mine !== attempt) return;
    if (!engine) return onStatus("failed", "failed");
    try {
      const next = await engine.recordVoice({
        onLevel,
        onEnded: () => void finish(),
        live: options().onListen !== undefined,
        microphone: options().microphone,
      });
      if (mine !== attempt) return next.discard();
      recording = next;
    } catch (error) {
      if (mine === attempt) onStatus("failed", engine.voiceProblem(error));
      return;
    }
    startedAt = performance.now();
    onSeconds(0);
    onStatus("running");
    listen(recording, mine);
    timer = setInterval(() => {
      const passed = (performance.now() - startedAt) / 1000;
      const { maxDuration } = options();
      onSeconds(Math.floor(passed));
      if (maxDuration !== undefined && passed >= maxDuration) void finish();
    }, 250);
  };

  return { start, finish, drop };
}

export type Recorder = ReturnType<typeof createRecorder>;
