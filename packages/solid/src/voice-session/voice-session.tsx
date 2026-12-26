import { createEffect, createSignal, merge, omit, onCleanup, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  sharedAnnouncer,
  voiceSessionMessages,
  type ChangeDetails,
  type SpecProps,
} from "@culmen/core";
import type { RunLog } from "@culmen/core/engines/runs";
import { createVoiceConversation, isVoiceOpen } from "@culmen/core/engines/voice-conversation";
import type { VoiceSessionStatus, VoiceTransport } from "@culmen/core/engines/voice-session";
import type spec from "@culmen/core/specs/voice-session";
import { captionIcon, closeIcon, microphoneIcon, microphoneOffIcon, stopIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { Captions } from "../captions/captions.tsx";
import { callHandler, changeFrom } from "../change.ts";
import { ignoreHeldEnter } from "../held-enter.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";
import { createStoreSignal } from "../store-signal/store-signal.ts";

type VoiceSessionSpecProps = SpecProps<typeof spec>;

export interface VoiceSessionProps
  extends
    VoiceSessionSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof VoiceSessionSpecProps | "children"> {
  transport: VoiceTransport | (() => Promise<VoiceTransport>);
  log: Pick<RunLog, "report" | "state" | "subscribe">;
  runId: string;
  agent?: string;
  microphone?: string | undefined;
  captions?: boolean;
  defaultCaptions?: boolean;
  onCaptionsChange?: (captions: boolean, details: ChangeDetails<"trigger-press">) => void;
  onStatusChange?: (status: VoiceSessionStatus) => void;
}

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
    "microphone",
    "captions",
    "defaultCaptions",
    "onCaptionsChange",
    "onStatusChange",
    "class",
    "onKeyDown",
  );
  const conversation = createVoiceConversation();
  const state = createStoreSignal(conversation.subscribe, conversation.state);
  const messages = createStoreSignal(conversation.subscribe, conversation.messages);
  const [ownCaptions, setOwnCaptions] = createSignal(untrack(() => merged.defaultCaptions ?? true));
  let root!: HTMLDivElement;
  let toggle!: HTMLButtonElement;

  const isRunning = () => state().status === "running";
  const isOpen = () => isVoiceOpen(state());
  const isAgentSpeaking = () => state().speaker === "agent";
  const showsCaptions = () => merged.captions ?? ownCaptions();

  createEffect(
    () => state().speaker !== undefined,
    (isTalking) => (isTalking ? sharedAnnouncer(root.ownerDocument).hold() : undefined),
  );

  const leave = conversation.attach({
    root: () => root,
    toggle: () => toggle,
    options: () => merged,
    onStatusChange: (status) => merged.onStatusChange?.(status),
  });
  onCleanup(() => queueMicrotask(leave));

  const press = (event: MouseEvent) => {
    if (event.detail <= 1) conversation.toggle();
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
          conversation.interrupt();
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
              onClick={conversation.toggleMute}
            />
            <IconButton
              icon={stopIcon}
              aria-label={t("voiceSession.interrupt")}
              aria-disabled={isAgentSpeaking() ? undefined : "true"}
              onClick={conversation.interrupt}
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
