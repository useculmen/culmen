"use client";

import {
  formatRecordingTime,
  voiceInputMessages,
  type VoiceInputStatus,
  type VoiceProblem,
} from "@culmen/core";
import { closeIcon, microphoneIcon, stopIcon } from "@culmen/icons";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { classes } from "../classes.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { mergeRefs } from "../refs.ts";
import { useSpeaker } from "../speak.ts";
import { createRecorder, type Recorder } from "./recorder.ts";
import type { VoiceInputProps } from "./types.ts";

const keepFocus = (root: HTMLElement | null, button: HTMLElement | null) => {
  if (root?.contains(document.activeElement)) button?.focus();
};

export function VoiceInput({
  disabled = false,
  maxDuration,
  onRecord,
  onListen,
  className,
  onKeyDown,
  ref,
  ...rest
}: VoiceInputProps) {
  const { t } = useMessages(voiceInputMessages);
  const speaker = useSpeaker<HTMLSpanElement>(() => ({ level: "quiet" }));
  const [status, setStatus] = useState<VoiceInputStatus>("idle");
  const [problem, setProblem] = useState<VoiceProblem>("failed");
  const [seconds, setSeconds] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const toggle = useRef<HTMLButtonElement>(null);
  const options = useRef({ maxDuration, onRecord, onListen });
  const isOpen = status === "running" || status === "preparing";

  const recorder = useRef<Recorder>(null);
  useLayoutEffect(() => {
    options.current = { maxDuration, onRecord, onListen };
  });
  useEffect(() => {
    const own = createRecorder({
      options: () => options.current,
      onStatus: (next, reason = "failed") => {
        if (next === "writing") keepFocus(root.current, toggle.current);
        setProblem(reason);
        setStatus(next);
      },
      onSeconds: setSeconds,
      onLevel: (level) =>
        root.current?.style.setProperty("--culmen-voice-input-level", level.toFixed(2)),
    });
    recorder.current = own;
    return () => {
      own.drop();
      setStatus("idle");
    };
  }, []);

  const discard = () => {
    recorder.current!.drop();
    keepFocus(root.current, toggle.current);
    setStatus("idle");
  };
  const press = (event: MouseEvent) => {
    if (event.detail > 1) return;
    if (status === "running") void recorder.current!.finish();
    else if (status === "preparing") discard();
    else if (status !== "writing") void recorder.current!.start();
  };

  return (
    <div
      role="group"
      aria-label={t("voiceInput.label")}
      {...rest}
      ref={attach}
      className={classes("culmen-voice-input", className)}
      data-status={status}
      onKeyDown={(event) => {
        if (event.key === "Escape" && isOpen) {
          event.preventDefault();
          event.stopPropagation();
          discard();
        }
        onKeyDown?.(event);
      }}
    >
      <IconButton
        ref={toggle}
        className="culmen-voice-input__toggle"
        icon={isOpen ? stopIcon : microphoneIcon}
        aria-label={
          status === "running"
            ? t("voiceInput.stop")
            : status === "preparing"
              ? t("voiceInput.discard")
              : t("voiceInput.start")
        }
        aria-disabled={status === "writing" ? "true" : undefined}
        disabled={disabled && !isOpen}
        onClick={press}
        onKeyDown={ignoreHeldEnter}
      />
      {status === "running" && (
        <>
          <span className="culmen-voice-input__level" aria-hidden="true" />
          <span className="culmen-voice-input__time" role="timer">
            {formatRecordingTime(seconds)}
          </span>
          <IconButton
            className="culmen-voice-input__discard"
            icon={closeIcon}
            aria-label={t("voiceInput.discard")}
            onClick={discard}
          />
        </>
      )}
      <span className="culmen-voice-input__status" role="status" ref={speaker}>
        {status === "idle" ? "" : t(`voiceInput.${status === "failed" ? problem : status}`)}
      </span>
    </div>
  );
}
