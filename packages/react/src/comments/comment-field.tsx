"use client";

import { isComposingKey } from "@culmen/core/controls";
import { commentsMessages, isReplyWaiting, type ReplyDrafts } from "@culmen/core";
import type { PromptOptionSource } from "@culmen/core/engines/prompt";
import { useId, useRef, useSyncExternalStore, type ReactNode, type SyntheticEvent } from "react";
import { useMessages } from "../locale/locale.tsx";
import { PromptEditor } from "../prompt-editor/prompt-editor.tsx";

export interface CommentFieldProps {
  id: string;
  drafts: ReplyDrafts;
  label: string;
  placeholder?: string | undefined;
  submitLabel: string;
  mentions: PromptOptionSource | undefined;
  submitShortcut: "enter" | "mod+enter" | undefined;
  onSend: (text: string, event: Event | undefined) => void;
  onEscape?: ((event: SyntheticEvent) => void) | undefined;
  children?: ReactNode;
}

interface EditorProps extends Omit<CommentFieldProps, "onSend" | "onEscape" | "children"> {
  onSend: (text: string) => void;
  problemId: string | undefined;
}

function Editor({
  id,
  drafts,
  label,
  placeholder,
  submitLabel,
  mentions,
  submitShortcut,
  onSend,
  problemId,
}: EditorProps) {
  const read = () => drafts.get(id).value;
  const value = useSyncExternalStore(drafts.subscribe, read, read);
  return (
    <PromptEditor
      aria-label={label}
      aria-describedby={problemId}
      submitLabel={submitLabel}
      placeholder={placeholder}
      value={value}
      mentions={mentions}
      submitShortcut={submitShortcut}
      onValueChange={(next, details) => {
        if (details.reason !== "submit") drafts.write(id, next);
      }}
      onSubmit={(_, text) => onSend(text.trim())}
    />
  );
}

export function CommentField({ onEscape, children, onSend, ...rest }: CommentFieldProps) {
  const { t } = useMessages(commentsMessages);
  const { id, drafts } = rest;
  const problemId = useId();
  const cause = useRef<Event>(undefined);
  const readWaiting = () => isReplyWaiting(drafts.get(id));
  const readFailed = () => drafts.get(id).hasFailed === true;
  const isSaving = useSyncExternalStore(drafts.subscribe, readWaiting, readWaiting);
  const hasFailed = useSyncExternalStore(drafts.subscribe, readFailed, readFailed);
  const remember = (event: SyntheticEvent) => {
    cause.current = event.nativeEvent;
  };
  return (
    <div
      className="culmen-comments__field"
      onKeyDownCapture={remember}
      onClickCapture={remember}
      onSubmitCapture={remember}
      onKeyDown={(event) => {
        if (!event.currentTarget.contains(event.target as Node)) return;
        if (isComposingKey(event.nativeEvent)) return;
        if (event.key === "Escape" && !event.defaultPrevented) onEscape?.(event);
      }}
    >
      <Editor
        {...rest}
        onSend={(text) => onSend(text, cause.current)}
        problemId={hasFailed ? problemId : undefined}
      />
      {hasFailed && (
        <p className="culmen-comments__problem" id={problemId}>
          {t("comments.failed")}
        </p>
      )}
      {(isSaving || children) && (
        <div className="culmen-comments__field-actions">
          {children}
          {isSaving && <span className="culmen-comments__saving">{t("comments.saving")}</span>}
        </div>
      )}
    </div>
  );
}
