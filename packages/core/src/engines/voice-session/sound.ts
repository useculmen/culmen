import { frameLength } from "./caption.ts";

export interface PlayedSound {
  mute: (muted: boolean) => void;
}

export async function playSound(
  stream: MediaStream,
  onLevels: (levels: readonly number[]) => void,
  signal: AbortSignal,
): Promise<PlayedSound> {
  signal.throwIfAborted();
  const audio = new Audio();
  const context = new AudioContext();
  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = () => {
    clearInterval(timer);
    audio.pause();
    audio.srcObject = null;
    if (context.state !== "closed") void context.close();
  };
  signal.addEventListener("abort", stop, { once: true });
  try {
    audio.srcObject = stream;
    const analyser = context.createAnalyser();
    analyser.fftSize = 32_768;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const frame = Math.round((context.sampleRate * frameLength) / 1000);
    let read = Math.round(context.currentTime * context.sampleRate);
    const measure = () => {
      const now = Math.round(context.currentTime * context.sampleRate);
      const count = Math.floor((now - read) / frame);
      if (count === 0) return;
      analyser.getFloatTimeDomainData(samples);
      const first = samples.length - (now - read);
      onLevels(
        Array.from({ length: count }, (_, index) => {
          const start = first + index * frame;
          if (start < 0) return 0;
          let sum = 0;
          for (let at = start; at < start + frame; at += 1) sum += samples[at]! ** 2;
          return Math.sqrt(sum / frame);
        }),
      );
      read += count * frame;
    };
    timer = setInterval(measure, 100);
    await Promise.all([audio.play(), context.resume()]);
  } catch (error) {
    if (!signal.aborted) {
      signal.removeEventListener("abort", stop);
      stop();
    }
    throw error;
  }
  return {
    mute: (muted) => {
      audio.muted = muted;
    },
  };
}
