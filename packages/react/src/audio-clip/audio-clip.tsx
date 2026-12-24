"use client";

import {
  audioClipMessages,
  clipKeyStep,
  clipPercent,
  formatClipTime,
  nextRate,
  playClip,
  releaseClip,
  waveHeight,
  wavePath,
  waveWidth,
} from "@culmen/core";
import { pauseIcon, playIcon } from "@culmen/icons";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";
import { mergeRefs } from "../refs.ts";
import { useNotice } from "../speak.ts";
import { createClock, type Clock } from "./clock.ts";
import type { AudioClipProps } from "./types.ts";

interface PositionProps {
  clock: Clock;
  duration: number | undefined;
  failed: boolean;
  onSeek: (seconds: number) => void;
}

function Position({ clock, duration, failed, onSeek }: PositionProps) {
  const { t } = useMessages(audioClipMessages);
  const at = useSyncExternalStore(clock.subscribe, clock.at, clock.at);
  const measured = useSyncExternalStore(clock.subscribe, clock.measured, clock.measured);
  const length = measured ?? duration ?? 0;
  const input = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    input.current!.value = String(at);
  });
  return (
    <input
      ref={input}
      className="culmen-audio-clip__position"
      type="range"
      min="0"
      max={length}
      step="any"
      disabled={failed || length === 0}
      aria-label={t("audioClip.position")}
      aria-valuetext={t("audioClip.time", {
        at: formatClipTime(at),
        length: formatClipTime(length),
      })}
      onChange={(event) => onSeek(event.currentTarget.valueAsNumber)}
      onKeyDown={(event) => {
        const step = clipKeyStep(event.key, event.currentTarget);
        if (step === undefined) return;
        event.preventDefault();
        onSeek(clock.at() + step);
      }}
    />
  );
}

interface TimeProps {
  clock: Clock;
  duration: number | undefined;
  playing: boolean;
}

function Time({ clock, duration, playing }: TimeProps) {
  const read = () =>
    formatClipTime(playing || clock.at() > 0 ? clock.at() : (clock.measured() ?? duration ?? 0));
  const text = useSyncExternalStore(clock.subscribe, read, read);
  return <span className="culmen-audio-clip__time">{text}</span>;
}

function Failed() {
  const { t } = useMessages(audioClipMessages);
  return (
    <p className="culmen-audio-clip__error" role="status" ref={useNotice()}>
      {t("audioClip.failed")}
    </p>
  );
}

export function AudioClip({
  src,
  duration,
  peaks,
  transcript,
  className,
  style,
  ref,
  ...rest
}: AudioClipProps) {
  const { t, locale } = useMessages(audioClipMessages);
  const [clock] = useState(createClock);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [broken, setBroken] = useState<string>();
  const failed = broken === src;
  const sounding = playing && !failed;
  const wave = useMemo(() => wavePath(peaks ?? []), [peaks]);
  const speed = `${new Intl.NumberFormat(locale).format(rate)}×`;
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const audio = useRef<HTMLAudioElement>(null);

  const seek = (seconds: number) => {
    const length = clock.measured() ?? duration ?? 0;
    const next = Math.min(length, Math.max(0, seconds));
    audio.current!.currentTime = next;
    clock.set({ at: next });
  };
  const toggle = () => {
    if (sounding) return audio.current!.pause();
    const retryAt = failed ? clock.at() : undefined;
    if (failed) setBroken(undefined);
    playClip(audio.current!, { rate, retryAt }, () => setBroken(src));
  };

  useLayoutEffect(() => {
    const paint = () => {
      const percent = clipPercent(clock.at(), clock.measured() ?? duration ?? 0);
      root.current!.style.setProperty("--culmen-audio-clip-percent", `${percent}%`);
    };
    paint();
    return clock.subscribe(paint);
  }, [clock, duration]);
  useLayoutEffect(() => {
    const player = audio.current!;
    return () => {
      player.pause();
      releaseClip(player);
    };
  }, []);
  useEffect(() => {
    const player = audio.current!;
    if (Number.isFinite(player.duration)) clock.set({ measured: player.duration });
    if (player.error) setBroken(player.getAttribute("src")!);
  }, [clock]);

  return (
    <div
      {...rest}
      ref={attach}
      className={classes("culmen-audio-clip", className)}
      role="group"
      data-playing={sounding ? "" : undefined}
      style={{ ...style, "--culmen-audio-clip-percent": "0%" } as CSSProperties}
    >
      <audio
        ref={audio}
        src={src}
        preload={duration === undefined ? "metadata" : "none"}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => seek(0)}
        onTimeUpdate={(event) => {
          const player = event.currentTarget;
          clock.set({ at: player.currentTime });
          if (!player.paused && broken !== undefined) setBroken(undefined);
        }}
        onDurationChange={(event) => {
          const { duration: measured } = event.currentTarget;
          if (Number.isFinite(measured)) clock.set({ measured });
        }}
        onLoadStart={(event) =>
          clock.set({ at: event.currentTarget.currentTime, measured: undefined })
        }
        onError={() => setBroken(src)}
      />
      <div className="culmen-audio-clip__player">
        <IconButton
          className="culmen-audio-clip__play"
          variant="solid"
          icon={sounding ? pauseIcon : playIcon}
          tooltip={false}
          aria-label={t(sounding ? "audioClip.pause" : "audioClip.play")}
          onClick={toggle}
        />
        <div className="culmen-audio-clip__track">
          {wave && (
            <svg
              className="culmen-audio-clip__wave"
              viewBox={`0 0 ${waveWidth(peaks!)} ${waveHeight}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d={wave} />
              <path className="culmen-audio-clip__played" d={wave} />
            </svg>
          )}
          <Position clock={clock} duration={duration} failed={failed} onSeek={seek} />
        </div>
        <Time clock={clock} duration={duration} playing={playing} />
        <Button
          className="culmen-audio-clip__speed"
          variant="ghost"
          size="sm"
          aria-label={t("audioClip.speed", { rate: speed })}
          disabled={failed}
          onClick={() => {
            const next = nextRate(rate);
            setRate(next);
            audio.current!.playbackRate = next;
          }}
        >
          {speed}
        </Button>
      </div>
      {failed && <Failed />}
      {present(transcript) && (
        <details className="culmen-audio-clip__transcript">
          <summary className="culmen-audio-clip__summary">{t("audioClip.transcript")}</summary>
          {transcript}
        </details>
      )}
    </div>
  );
}
