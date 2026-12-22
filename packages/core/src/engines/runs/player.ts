import type { RunReplay } from "./replay.ts";

export interface RunPlayerOptions {
  time: () => number;
  onTime: (time: number) => void;
  onEnd?: () => void;
  speed?: () => number;
  longestGap?: number;
}

export interface RunPlayer {
  play: () => void;
  pause: () => void;
}

export function createRunPlayer(
  replay: Pick<RunReplay, "advance" | "range">,
  { time, onTime, onEnd, speed = () => 1, longestGap = Infinity }: RunPlayerOptions,
): RunPlayer {
  let frame: number | undefined;
  let last: number | undefined;

  const pause = () => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    last = undefined;
  };

  const draw = (now: number) => {
    const by = last === undefined ? 0 : (now - last) * speed();
    last = now;
    frame = requestAnimationFrame(draw);
    onTime(replay.advance(time(), by, { longestGap }));
    const end = replay.range()?.end;
    if (frame !== undefined && (end === undefined || time() >= end)) {
      pause();
      onEnd?.();
    }
  };

  return {
    play: () => {
      if (frame === undefined) frame = requestAnimationFrame(draw);
    },
    pause,
  };
}
