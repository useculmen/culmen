const twoDigits = (value: number) => String(value).padStart(2, "0");

export const formatClipTime = (seconds: number) => {
  const whole = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor(whole / 60) % 60;
  const rest = twoDigits(whole % 60);
  return hours > 0 ? `${hours}:${twoDigits(minutes)}:${rest}` : `${minutes}:${rest}`;
};

export const waveHeight = 32;

const barWidth = 3;
const barGap = 2;
const quietest = 0.08;

export const clipBars = 48;

const round = (value: number) => Math.round(value * 100) / 100;

export const wavePath = (peaks: readonly number[], bars = clipBars) => {
  if (peaks.length === 0) return "";
  const count = Math.min(bars, peaks.length);
  return Array.from({ length: count }, (_, bar) => {
    const first = Math.floor((bar * peaks.length) / count);
    const last = Math.max(first + 1, Math.floor(((bar + 1) * peaks.length) / count));
    const loudest = Math.max(...peaks.slice(first, last).map((peak) => Math.abs(peak) || 0));
    const height = Math.min(1, Math.max(quietest, loudest)) * waveHeight;
    return `M${bar * (barWidth + barGap)} ${round((waveHeight - height) / 2)}h${barWidth}v${round(height)}h-${barWidth}z`;
  }).join("");
};

export const waveWidth = (peaks: readonly number[], bars = clipBars) =>
  Math.min(bars, peaks.length) * (barWidth + barGap) - barGap;

export const clipRates: readonly number[] = [1, 1.5, 2];

export const nextRate = (rate: number, rates: readonly number[] = clipRates) =>
  rates.find((candidate) => candidate > rate) ?? rates[0] ?? 1;

const keyStep = 5;

export const clipKeyStep = (key: string, control: Element) => {
  if (key !== "ArrowRight" && key !== "ArrowLeft") return undefined;
  const mirrored = getComputedStyle(control).direction === "rtl";
  return (key === "ArrowRight") !== mirrored ? keyStep : -keyStep;
};

export const clipPercent = (at: number, length: number) =>
  length > 0 ? Math.min(100, (at / length) * 100) : 0;

let sounding: HTMLAudioElement | undefined;

export const playClip = (
  player: HTMLAudioElement,
  { rate, retryAt }: { rate: number; retryAt?: number | undefined },
  onUnsupported: () => void,
) => {
  if (sounding !== player) sounding?.pause();
  sounding = player;
  if (retryAt !== undefined) {
    player.load();
    player.currentTime = retryAt;
  }
  player.playbackRate = rate;
  player.play().catch((error: unknown) => {
    if (error instanceof DOMException && error.name === "NotSupportedError") onUnsupported();
  });
};

export const releaseClip = (player: HTMLAudioElement) => {
  if (sounding === player) sounding = undefined;
};
