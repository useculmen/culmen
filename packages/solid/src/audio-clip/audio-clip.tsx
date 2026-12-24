import { createMemo, createSignal, omit, onCleanup, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  audioClipMessages,
  formatClipTime,
  nextRate,
  waveHeight,
  wavePath,
  waveWidth,
} from "@culmen/core";
import { pauseIcon, playIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createNotice } from "../speaker.ts";

export interface AudioClipProps extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "role" | "children"
> {
  "aria-label": string;
  src: string;
  duration?: number | undefined;
  peaks?: readonly number[] | undefined;
  transcript?: JSX.Element;
}

const keyStep = 5;

let current: HTMLAudioElement | undefined;

export function AudioClip(props: AudioClipProps) {
  const { t, locale } = useMessages(audioClipMessages);
  const rest = omit(props, "src", "duration", "peaks", "transcript", "class");
  const [playing, setPlaying] = createSignal(false);
  const [at, setAt] = createSignal(0);
  const [measured, setMeasured] = createSignal<number>();
  const [rate, setRate] = createSignal(1);
  const [broken, setBroken] = createSignal<string>();
  const failed = () => broken() === props.src;
  const sounding = () => playing() && !failed();
  const length = () => measured() ?? props.duration ?? 0;
  const wave = createMemo(() => wavePath(props.peaks ?? []));
  const percent = () => (length() > 0 ? Math.min(100, (at() / length()) * 100) : 0);
  const speed = () => `${new Intl.NumberFormat(locale()).format(rate())}×`;
  let audio!: HTMLAudioElement;

  const play = () => {
    if (current !== audio) current?.pause();
    current = audio;
    if (failed()) {
      const from = at();
      setBroken(undefined);
      audio.load();
      audio.currentTime = from;
    }
    audio.playbackRate = rate();
    audio.play().catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "NotSupportedError") setBroken(props.src);
    });
  };
  const seek = (seconds: number) => {
    const next = Math.min(length(), Math.max(0, seconds));
    audio.currentTime = next;
    setAt(next);
  };
  onCleanup(() => {
    if (current === audio) current = undefined;
  });

  return (
    <div
      {...rest}
      class={["culmen-audio-clip", props.class]}
      role="group"
      data-playing={sounding() ? "" : undefined}
      style={{ "--culmen-audio-clip-percent": `${percent()}%` }}
    >
      <audio
        ref={audio}
        src={props.src}
        preload={props.duration === undefined ? "metadata" : "none"}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => seek(0)}
        onTimeUpdate={() => {
          setAt(audio.currentTime);
          if (!audio.paused) setBroken(undefined);
        }}
        onDurationChange={() => {
          if (Number.isFinite(audio.duration)) setMeasured(audio.duration);
        }}
        onLoadStart={() => {
          setMeasured(undefined);
          setAt(audio.currentTime);
        }}
        onError={() => setBroken(props.src)}
      />
      <div class="culmen-audio-clip__player">
        <IconButton
          class="culmen-audio-clip__play"
          variant="solid"
          icon={sounding() ? pauseIcon : playIcon}
          tooltip={false}
          aria-label={t(sounding() ? "audioClip.pause" : "audioClip.play")}
          onClick={() => (sounding() ? audio.pause() : play())}
        />
        <div class="culmen-audio-clip__track">
          <Show when={wave()}>
            <svg
              class="culmen-audio-clip__wave"
              viewBox={`0 0 ${waveWidth(props.peaks ?? [])} ${waveHeight}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d={wave()} />
              <path class="culmen-audio-clip__played" d={wave()} />
            </svg>
          </Show>
          <input
            class="culmen-audio-clip__position"
            type="range"
            min="0"
            max={length()}
            step="any"
            value={at()}
            disabled={failed() || length() === 0}
            aria-label={t("audioClip.position")}
            aria-valuetext={t("audioClip.time", {
              at: formatClipTime(at()),
              length: formatClipTime(length()),
            })}
            onInput={(event) => seek(event.currentTarget.valueAsNumber)}
            onKeyDown={(event) => {
              if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
              event.preventDefault();
              const forward =
                (event.key === "ArrowRight") !==
                (getComputedStyle(event.currentTarget).direction === "rtl");
              seek(at() + (forward ? keyStep : -keyStep));
            }}
          />
        </div>
        <span class="culmen-audio-clip__time">
          {formatClipTime(playing() || at() > 0 ? at() : length())}
        </span>
        <Button
          class="culmen-audio-clip__speed"
          variant="ghost"
          size="sm"
          aria-label={t("audioClip.speed", { rate: speed() })}
          disabled={failed()}
          onClick={() => {
            const next = nextRate(rate());
            setRate(next);
            audio.playbackRate = next;
          }}
        >
          {speed()}
        </Button>
      </div>
      <Show when={failed()}>
        <p class="culmen-audio-clip__error" role="status" ref={createNotice()}>
          {t("audioClip.failed")}
        </p>
      </Show>
      <Show when={props.transcript}>
        <details class="culmen-audio-clip__transcript">
          <summary class="culmen-audio-clip__summary">{t("audioClip.transcript")}</summary>
          {props.transcript}
        </details>
      </Show>
    </div>
  );
}
