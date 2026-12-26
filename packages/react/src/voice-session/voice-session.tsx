"use client";

import { sharedAnnouncer, voiceSessionMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  createVoiceConversation,
  isVoiceOpen,
  type VoiceConversation,
} from "@culmen/core/engines/voice-conversation";
import { captionIcon, closeIcon, microphoneIcon, microphoneOffIcon, stopIcon } from "@culmen/icons";
import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
} from "react";
import { Button } from "../button/button.tsx";
import { Captions } from "../captions/captions.tsx";
import { classes } from "../classes.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { mergeRefs } from "../refs.ts";
import { useSpeaker } from "../speak.ts";
import type { VoiceSessionProps } from "./types.ts";

function LiveCaptions({ conversation }: { conversation: VoiceConversation }) {
  const messages = useSyncExternalStore(
    conversation.subscribe,
    conversation.messages,
    conversation.messages,
  );
  return messages.length > 0 && <Captions messages={messages} />;
}

export function VoiceSession({
  disabled = false,
  transport,
  log,
  runId,
  agent,
  microphone,
  captions,
  defaultCaptions = true,
  onCaptionsChange,
  onStatusChange,
  className,
  onKeyDown,
  ref,
  ...rest
}: VoiceSessionProps) {
  const { t } = useMessages(voiceSessionMessages);
  const speaker = useSpeaker<HTMLSpanElement>(() => ({ level: "quiet", lasting: true }));
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const [ownCaptions, setOwnCaptions] = useState(defaultCaptions);
  const [conversation] = useState(createVoiceConversation);

  const options = useEffectEvent(() => ({ transport, log, runId, agent, microphone }));
  const tellStatus = useEffectEvent<NonNullable<typeof onStatusChange>>((status) =>
    onStatusChange?.(status),
  );
  useEffect(
    () =>
      conversation.attach({
        root: () => root.current,
        toggle: () => toggle.current,
        options: () => options(),
        onStatusChange: (status) => tellStatus(status),
      }),
    [conversation],
  );
  const state = useSyncExternalStore(
    conversation.subscribe,
    conversation.state,
    conversation.state,
  );
  const { status, muted, problem = "failed" } = state;
  const isRunning = status === "running";
  const isOpen = isVoiceOpen(state);
  const isAgentSpeaking = state.speaker === "agent";
  const isTalking = state.speaker !== undefined;
  const showsCaptions = captions ?? ownCaptions;

  useEffect(
    () => (isTalking ? sharedAnnouncer(root.current!.ownerDocument).hold() : undefined),
    [isTalking],
  );

  const toggleCaptions = (event: MouseEvent) => {
    const next = !showsCaptions;
    const details = changeFrom("trigger-press", event.nativeEvent);
    onCaptionsChange?.(next, details);
    if (!details.canceled) setOwnCaptions(next);
  };

  const speakerText = () => {
    if (isAgentSpeaking)
      return t("voiceSession.speaking", { agent: agent ?? t("voiceSession.agent") });
    if (muted) return t("voiceSession.muted");
    return t(isTalking ? "voiceSession.person" : "voiceSession.listening");
  };

  return (
    <div
      role="group"
      aria-label={t("voiceSession.label")}
      {...rest}
      ref={attach}
      className={classes("culmen-voice-session", className)}
      data-status={status}
      data-speaker={state.speaker}
      data-muted={muted ? "" : undefined}
      onKeyDown={(event) => {
        if (event.key === "Escape" && isAgentSpeaking) {
          event.preventDefault();
          event.stopPropagation();
          conversation.interrupt();
        }
        onKeyDown?.(event);
      }}
    >
      {isRunning && showsCaptions && <LiveCaptions conversation={conversation} />}
      <div className="culmen-voice-session__bar">
        <Button
          ref={toggle}
          className="culmen-voice-session__toggle"
          variant={isOpen ? "outline" : "solid"}
          startIcon={isOpen ? closeIcon : microphoneIcon}
          disabled={disabled && !isOpen}
          onClick={(event) => {
            if (event.detail <= 1) conversation.toggle();
          }}
          onKeyDown={ignoreHeldEnter}
        >
          {t(
            isRunning ? "voiceSession.end" : isOpen ? "voiceSession.cancel" : "voiceSession.start",
          )}
        </Button>
        {isRunning && (
          <>
            <span className="culmen-voice-session__speaker">
              <span className="culmen-voice-session__level" aria-hidden="true" />
              {speakerText()}
            </span>
            <div className="culmen-voice-session__controls">
              <IconButton
                icon={muted ? microphoneOffIcon : microphoneIcon}
                aria-label={t("voiceSession.mute")}
                aria-pressed={muted}
                onClick={conversation.toggleMute}
              />
              <IconButton
                icon={stopIcon}
                aria-label={t("voiceSession.interrupt")}
                aria-disabled={isAgentSpeaking ? undefined : "true"}
                onClick={conversation.interrupt}
              />
              <IconButton
                icon={captionIcon}
                aria-label={t("voiceSession.captions")}
                aria-pressed={showsCaptions}
                onClick={toggleCaptions}
              />
            </div>
          </>
        )}
        <span className="culmen-voice-session__status" role="status" ref={speaker}>
          {status === "idle" ? "" : t(`voiceSession.${status === "failed" ? problem : status}`)}
        </span>
      </div>
    </div>
  );
}
