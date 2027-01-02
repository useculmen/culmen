import { isComposingKey } from "@culmen/core/controls";
import { createUniqueId, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { commentsMessages, type PromptValue } from "@culmen/core";
import { useMessages } from "../locale/locale.tsx";
import { PromptEditor, type PromptOptionSource } from "../prompt-editor/prompt-editor.tsx";

export interface CommentFieldProps {
  label: string;
  placeholder?: string | undefined;
  submitLabel: string;
  value: PromptValue;
  mentions: PromptOptionSource | undefined;
  submitShortcut: "enter" | "mod+enter" | undefined;
  isSaving?: boolean;
  hasFailed?: boolean | undefined;
  onWrite: (value: PromptValue) => void;
  onSend: (text: string, event: Event | undefined) => void;
  onEscape?: ((event: KeyboardEvent) => void) | undefined;
  children?: JSX.Element;
}

export function CommentField(props: CommentFieldProps) {
  const { t } = useMessages(commentsMessages);
  const problemId = createUniqueId();
  let cause: Event | undefined;
  const remember = (event: Event) => {
    cause = event;
  };
  return (
    <div
      class="culmen-comments__field"
      ref={(element) => {
        for (const type of ["keydown", "click", "submit"])
          element.addEventListener(type, remember, true);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented && !isComposingKey(event))
          props.onEscape?.(event);
      }}
    >
      <PromptEditor
        aria-label={props.label}
        aria-describedby={props.hasFailed ? problemId : undefined}
        submitLabel={props.submitLabel}
        value={props.value}
        {...(props.placeholder && { placeholder: props.placeholder })}
        {...(props.submitShortcut && { submitShortcut: props.submitShortcut })}
        {...(props.mentions && { mentions: props.mentions })}
        onValueChange={(value, details) => {
          if (details.reason !== "submit") props.onWrite(value);
        }}
        onSubmit={(_, text) => props.onSend(text.trim(), cause)}
      />
      <Show when={props.hasFailed}>
        <p class="culmen-comments__problem" id={problemId}>
          {t("comments.failed")}
        </p>
      </Show>
      <Show when={props.isSaving || props.children}>
        <div class="culmen-comments__field-actions">
          {props.children}
          <Show when={props.isSaving}>
            <span class="culmen-comments__saving">{t("comments.saving")}</span>
          </Show>
        </div>
      </Show>
    </div>
  );
}
