import { createEffect, createSignal, merge, omit, onCleanup, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  sharedAnnouncer,
  voiceSessionMessages,
  type ChangeDetails,
  type ChatMessage,
  type SpecProps,
} from "@culmen/core";
import type { RunLog } from "@culmen/core/engines/runs";
import type {
  VoiceSession as Session,
  VoiceSessionState,
  VoiceSessionStatus,
  VoiceTransport,
} from "@culmen/core/engines/voice-session";
import type spec from "@culmen/core/specs/voice-session";
import { captionIcon, closeIcon, microphoneIcon, microphoneOffIcon, stopIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { Captions } from "../captions/captions.tsx";
import { callHandler, changeFrom } from "../change.ts";
import { ignoreHeldEnter } from "../held-enter.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";

type VoiceSessionSpecProps = SpecProps<typeof spec>;

export interface VoiceSessionProps
  extends
    VoiceSessionSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof VoiceSessionSpecProps | "children"> {
  transport: VoiceTransport | (() => Promise<VoiceTransport>);
  log: Pick<RunLog, "report" | "state" | "subscribe">;
  runId: string;
  agent?: string;
  captions?: boolean;
  defaultCaptions?: boolean;
  onCaptionsChange?: (captions: boolean, details: ChangeDetails<"trigger-press">) => void;
  onStatusChange?: (status: VoiceSessionStatus) => void;
}

const idle: VoiceSessionState = { status: "idle", muted: false };

export function VoiceSession(props: VoiceSessionProps) {
  const { t } = useMessages(voiceSessionMessages);
  const merged = merge({ disabled: false } as const, props);
  const rest = omit(
    merged,
    "disabled",
    "transport",
    "log",
    "runId",
    "agent",
    "captions",
    "defaultCaptions",
    "onCaptionsChange",
    "onStatusChange",
    "class",
    "onKeyDown",
  );
  const [state, setState] = createSignal(idle);
  const [ownCaptions, setOwnCaptions] = createSignal(untrack(() => merged.defaultCaptions ?? true));
  const [messages, setMessages] = createSignal<readonly ChatMessage[]>([]);
  let root!: HTMLDivElement;
  let toggle!: HTMLButtonElement;
  let session: Session | undefined;
  let attempt = 0;
  let unfollow: (() => void) | undefined;

  const isRunning = () => state().status === "running";
  const isOpen = () => isRunning() || state().status === "preparing";
  const isAgentSpeaking = () => state().speaker === "agent";
  const showsCaptions = () => merged.captions ?? ownCaptions();

  createEffect(
    () => state().speaker !== undefined,
    (isTalking) => (isTalking ? sharedAnnouncer(root.ownerDocument).hold() : undefined),
  );

  const change = (next: VoiceSessionState) => {
    const hasNewStatus = next.status !== untrack(state).status;
    if (next.status !== "running" && root.contains(document.activeElement)) toggle.focus();
    setState(next);
    if (next.status === "done" || next.status === "failed") unfollow?.();
    if (hasNewStatus) merged.onStatusChange?.(next.status);
  };

  const start = async () => {
    const mine = ++attempt;
    const { transport, log, runId, agent } = merged;
    change({ status: "preparing", muted: false });
    const engine = await import("@culmen/core/engines/voice-session").catch(() => undefined);
    if (mine !== attempt) return;
    if (!engine) return change({ status: "failed", muted: false, problem: "failed" });
    session = engine.createVoiceSession({
      transport: {
        connect: async (connection) => {
          const loaded = typeof transport === "function" ? await transport() : transport;
          connection.signal.throwIfAborted();
          return loaded.connect(connection);
        },
      },
      log,
      runId,
      ...(agent === undefined ? {} : { agent }),
      onChange: (next) => {
        if (mine === attempt) change(next);
      },
      onLevel: (level) =>
        root.style.setProperty("--culmen-voice-session-level", Math.min(1, level * 4).toFixed(2)),
    });
    const current = session;
    setMessages([]);
    unfollow = log.subscribe(() => setMessages(current.messages()));
    await current.start();
  };

  const stop = () => {
    attempt += 1;
    const last = session;
    session = undefined;
    unfollow?.();
    last?.stop();
  };
  onCleanup(() => queueMicrotask(stop));

  const press = (event: MouseEvent) => {
    if (event.detail > 1) return;
    if (!isOpen()) return void start();
    const status = isRunning() ? "done" : "idle";
    try {
      stop();
    } finally {
      change({ status, muted: false });
    }
  };

  const toggleCaptions = (event: MouseEvent) => {
    const next = !showsCaptions();
    const details = changeFrom("trigger-press", event);
    merged.onCaptionsChange?.(next, details);
    if (!details.canceled) setOwnCaptions(next);
  };

  const speakerText = () => {
    if (isAgentSpeaking())
      return t("voiceSession.speaking", { agent: merged.agent ?? t("voiceSession.agent") });
    if (state().muted) return t("voiceSession.muted");
    return t(state().speaker === "person" ? "voiceSession.person" : "voiceSession.listening");
  };

  const statusText = () => {
    const { status, problem = "failed" } = state();
    return status === "idle" ? "" : t(`voiceSession.${status === "failed" ? problem : status}`);
  };

  const toggleText = () => {
    if (isRunning()) return t("voiceSession.end");
    return t(isOpen() ? "voiceSession.cancel" : "voiceSession.start");
  };

  return (
    <div
      role="group"
      aria-label={t("voiceSession.label")}
      {...rest}
      ref={[merged.ref, (element) => (root = element)]}
      class={["culmen-voice-session", merged.class]}
      data-status={state().status}
      data-speaker={state().speaker}
      data-muted={state().muted ? "" : undefined}
      onKeyDown={(event) => {
        if (event.key === "Escape" && isAgentSpeaking()) {
          event.preventDefault();
          event.stopPropagation();
          session?.interrupt();
        }
        callHandler(merged.onKeyDown, event);
      }}
    >
      <Show when={isRunning() && showsCaptions() && messages().length > 0}>
        <Captions messages={messages()} />
      </Show>
      <div class="culmen-voice-session__bar">
        <Button
          ref={toggle}
          class="culmen-voice-session__toggle"
          variant={isOpen() ? "outline" : "solid"}
          startIcon={isOpen() ? closeIcon : microphoneIcon}
          disabled={merged.disabled && !isOpen()}
          onClick={press}
          onKeyDown={ignoreHeldEnter}
        >
          {toggleText()}
        </Button>
        <Show when={isRunning()}>
          <span class="culmen-voice-session__speaker">
            <span class="culmen-voice-session__level" aria-hidden="true" />
            {speakerText()}
          </span>
          <div class="culmen-voice-session__controls">
            <IconButton
              icon={state().muted ? microphoneOffIcon : microphoneIcon}
              aria-label={t("voiceSession.mute")}
              aria-pressed={state().muted ? "true" : "false"}
              onClick={() => session?.mute(!state().muted)}
            />
            <IconButton
              icon={stopIcon}
              aria-label={t("voiceSession.interrupt")}
              aria-disabled={isAgentSpeaking() ? undefined : "true"}
              onClick={() => session?.interrupt()}
            />
            <IconButton
              icon={captionIcon}
              aria-label={t("voiceSession.captions")}
              aria-pressed={showsCaptions() ? "true" : "false"}
              onClick={toggleCaptions}
            />
          </div>
        </Show>
        <span
          class="culmen-voice-session__status"
          role="status"
          ref={createSpeaker(() => ({ level: "quiet", lasting: true }))}
        >
          {statusText()}
        </span>
      </div>
    </div>
  );
}
