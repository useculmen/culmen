import { createSignal, merge, omit, onCleanup, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  formatRecordingTime,
  voiceInputMessages,
  type SpecProps,
  type VoiceInputStatus,
  type VoiceProblem,
} from "@culmen/core";
import type { VoiceRecording } from "@culmen/core/engines/voice";
import type spec from "@culmen/core/specs/voice-input";
import { closeIcon, microphoneIcon, stopIcon } from "@culmen/icons";
import { callHandler } from "../change.ts";
import { ignoreHeldEnter } from "../held-enter.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";

type VoiceInputSpecProps = SpecProps<typeof spec>;

export interface VoiceInputProps
  extends
    VoiceInputSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof VoiceInputSpecProps | "children"> {
  maxDuration?: number;
  microphone?: string | undefined;
  onRecord?: ((sound: Blob, duration: number) => void | Promise<void>) | undefined;
  onListen?: ((sound: AsyncIterable<Blob>, signal: AbortSignal) => Promise<void>) | undefined;
}

export function VoiceInput(props: VoiceInputProps) {
  const { t } = useMessages(voiceInputMessages);
  const speaker = createSpeaker(() => ({ level: "quiet" }));
  const merged = merge({ disabled: false } as const, props);
  const rest = omit(
    merged,
    "disabled",
    "maxDuration",
    "microphone",
    "onRecord",
    "onListen",
    "class",
    "onKeyDown",
  );
  const [status, setStatus] = createSignal<VoiceInputStatus>("idle");
  const [problem, setProblem] = createSignal<VoiceProblem>("failed");
  const [seconds, setSeconds] = createSignal(0);
  let root!: HTMLDivElement;
  let toggle!: HTMLButtonElement;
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
  onCleanup(drop);

  const fail = (reason: VoiceProblem) => {
    setProblem(reason);
    setStatus("failed");
  };

  const listen = ({ sound }: VoiceRecording, mine: number) => {
    const { onListen } = merged;
    if (!onListen) return (heard = undefined);
    const { signal } = (listener = new AbortController());
    heard = (async () => onListen(sound, signal))();
    const ended = () => mine === attempt && void finish();
    heard.then(ended, ended);
  };

  const start = async () => {
    const mine = ++attempt;
    setStatus("preparing");
    const engine = await import("@culmen/core/engines/voice").catch(() => undefined);
    if (mine !== attempt) return;
    if (!engine) return fail("failed");
    try {
      const next = await engine.recordVoice({
        onLevel: (level) => root.style.setProperty("--culmen-voice-input-level", level.toFixed(2)),
        onEnded: () => void finish(),
        live: merged.onListen !== undefined,
        microphone: merged.microphone,
      });
      if (mine !== attempt) return next.discard();
      recording = next;
    } catch (error) {
      if (mine === attempt) fail(engine.voiceProblem(error));
      return;
    }
    startedAt = performance.now();
    setSeconds(0);
    setStatus("running");
    listen(recording, mine);
    timer = setInterval(() => {
      const passed = (performance.now() - startedAt) / 1000;
      setSeconds(Math.floor(passed));
      if (merged.maxDuration !== undefined && passed >= merged.maxDuration) void finish();
    }, 250);
  };

  const finish = async () => {
    const duration = (performance.now() - startedAt) / 1000;
    if (!recording) return;
    const last = release()!;
    const mine = attempt;
    if (root.contains(document.activeElement)) toggle.focus();
    setStatus("writing");
    try {
      const sound = last.stop();
      await Promise.all([heard, sound.then((whole) => merged.onRecord?.(whole, duration))]);
      if (mine === attempt) setStatus("idle");
    } catch {
      if (mine === attempt) fail("failed");
    }
  };

  const discard = () => {
    drop();
    if (root.contains(document.activeElement)) toggle.focus();
    setStatus("idle");
  };

  const press = (event: MouseEvent) => {
    if (event.detail > 1) return;
    if (status() === "running") void finish();
    else if (status() === "preparing") discard();
    else if (status() !== "writing") void start();
  };

  const statusText = () => {
    const now = status();
    if (now === "idle") return "";
    return t(`voiceInput.${now === "failed" ? problem() : now}`);
  };

  const isOpen = () => status() === "running" || status() === "preparing";

  return (
    <div
      role="group"
      aria-label={t("voiceInput.label")}
      {...rest}
      ref={[merged.ref, (element) => (root = element)]}
      class={["culmen-voice-input", merged.class]}
      data-status={status()}
      onKeyDown={(event) => {
        if (event.key === "Escape" && isOpen()) {
          event.preventDefault();
          event.stopPropagation();
          discard();
        }
        callHandler(merged.onKeyDown, event);
      }}
    >
      <IconButton
        ref={toggle}
        class="culmen-voice-input__toggle"
        icon={isOpen() ? stopIcon : microphoneIcon}
        aria-label={
          status() === "running"
            ? t("voiceInput.stop")
            : status() === "preparing"
              ? t("voiceInput.discard")
              : t("voiceInput.start")
        }
        aria-disabled={status() === "writing" ? "true" : undefined}
        disabled={merged.disabled && !isOpen()}
        onClick={press}
        onKeyDown={ignoreHeldEnter}
      />
      <Show when={status() === "running"}>
        <span class="culmen-voice-input__level" aria-hidden="true" />
        <span class="culmen-voice-input__time" role="timer">
          {formatRecordingTime(seconds())}
        </span>
        <IconButton
          class="culmen-voice-input__discard"
          icon={closeIcon}
          aria-label={t("voiceInput.discard")}
          onClick={discard}
        />
      </Show>
      <span class="culmen-voice-input__status" role="status" ref={speaker}>
        {statusText()}
      </span>
    </div>
  );
}
