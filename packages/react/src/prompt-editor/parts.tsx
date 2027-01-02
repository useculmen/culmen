"use client";

import {
  attachmentsMessages,
  describeRejections,
  promptEditorMessages,
  promptInputMessages,
  type Attachment,
  type AttachmentLimits,
} from "@culmen/core";
import {
  beforeImprovement,
  improvementMessages,
  promptWayMessages,
  type PromptSendOption,
  type PromptTool,
} from "@culmen/core/engines/prompt";
import {
  autoFixIcon,
  chevronDownIcon,
  closeIcon,
  stopIcon,
  typographyIcon,
  undoIcon,
} from "@culmen/icons";
import { useShortcutHint } from "@ui-sdk/react/shortcuts";
import type { ComponentProps, PointerEvent } from "react";
import { Attachments } from "../attachments/attachments.tsx";
import type { AttachmentsProps } from "../attachments/types.ts";
import { Button } from "../button/button.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu } from "../menu/action-menu.tsx";
import { useNotice } from "../speak.ts";
import { useEditorState, type PromptEditorCore } from "./editor.ts";

interface PartProps {
  editor: PromptEditorCore;
  disabled: boolean;
}

export function Improvement({ editor, disabled }: PartProps) {
  const { t } = useMessages(promptEditorMessages);
  const stage = useEditorState(editor, (state) => state.stage);
  if (!stage) return null;
  const before = beforeImprovement(stage);
  return (
    <div className="culmen-prompt-editor__improvement" data-status={stage.status}>
      <span className="culmen-prompt-editor__improvement-text">
        {(stage.status === "running" && stage.text) || t(improvementMessages[stage.status])}
      </span>
      {before && (
        <Button
          className="culmen-prompt-editor__undo-improve"
          variant="ghost"
          size="sm"
          startIcon={undoIcon}
          disabled={disabled}
          onClick={() => editor.session.undoImprovement(before)}
        >
          {t("promptEditor.undoImprove")}
        </Button>
      )}
    </div>
  );
}

export function ImproveButton({ editor, disabled, isEmpty }: PartProps & { isEmpty: boolean }) {
  const { t } = useMessages(promptEditorMessages);
  const isImproving = useEditorState(editor, (state) => state.stage?.status === "running");
  return (
    <IconButton
      className="culmen-prompt-editor__improve"
      icon={isImproving ? stopIcon : autoFixIcon}
      aria-label={t(isImproving ? "promptEditor.stopImproving" : "promptEditor.improve")}
      aria-disabled={isImproving || !isEmpty ? undefined : "true"}
      disabled={disabled}
      onClick={() => editor.session.improve(isImproving)}
    />
  );
}

export function ToolButton({ editor, disabled, tool }: PartProps & { tool: PromptTool }) {
  const { t } = useMessages(promptEditorMessages);
  return (
    <Button
      className="culmen-prompt-editor__tool"
      variant="ghost"
      size="sm"
      {...(tool.icon ? { startIcon: tool.icon } : {})}
      endIcon={closeIcon}
      aria-label={t("promptEditor.turnOff", { tool: tool.label })}
      disabled={disabled}
      onClick={(event) => editor.turnOff(tool.id, event.nativeEvent)}
    >
      {tool.label}
    </Button>
  );
}

interface FilesProps extends Omit<PartProps, "editor"> {
  attachments: readonly Attachment[];
  removeLabels: readonly string[] | undefined;
  showText: AttachmentsProps["showText"];
  onRemove: AttachmentsProps["onRemove"];
}

export function Files({ attachments, removeLabels, ...rest }: FilesProps) {
  return (
    <Attachments
      {...rest}
      className="culmen-prompt-input__attachments"
      attachments={attachments}
      removeLabel={
        removeLabels &&
        ((name) => removeLabels[attachments.findIndex((file) => file.name === name)]!)
      }
    />
  );
}

const keepFocus = (event: PointerEvent) => event.preventDefault();

interface FormattingToggleProps {
  disabled: boolean;
  isOpen: boolean;
  controls: string | undefined;
  onToggle: () => void;
}

export function FormattingToggle({ disabled, isOpen, controls, onToggle }: FormattingToggleProps) {
  const { t } = useMessages(promptEditorMessages);
  return (
    <IconButton
      className="culmen-prompt-editor__formatting-toggle"
      icon={typographyIcon}
      aria-label={t("promptEditor.formatting")}
      aria-expanded={isOpen}
      aria-controls={controls}
      disabled={disabled}
      onPointerDown={keepFocus}
      onClick={onToggle}
    />
  );
}

interface SendOptionsProps extends PartProps {
  options: readonly Omit<PromptSendOption, "onSelect">[];
  canSend: boolean;
}

export function SendOptions({ editor, disabled, options, canSend }: SendOptionsProps) {
  const { t } = useMessages(promptEditorMessages);
  return (
    <ActionMenu
      className="culmen-prompt-editor__send-options"
      icon={chevronDownIcon}
      size="md"
      aria-label={t("promptEditor.sendOptions")}
      disabled={disabled}
      items={options.map((option) => ({
        ...option,
        disabled: option.disabled || !canSend,
        onSelect: () => editor.sendLater(option.id),
      }))}
    />
  );
}

const ways = ["queue", "steer"] as const;

export function WhileStreaming({ editor, disabled }: PartProps) {
  const { t } = useMessages({ ...promptInputMessages, ...promptEditorMessages });
  return (
    <ActionMenu
      className="culmen-prompt-editor__send-options"
      icon={chevronDownIcon}
      size="md"
      aria-label={t("promptEditor.whileStreaming")}
      disabled={disabled}
      items={ways.map((way) => ({
        id: way,
        label: t(promptWayMessages[way]),
        onSelect: () => editor.sendNow(way),
      }))}
    />
  );
}

function Refusal({ children }: { children: string }) {
  return (
    <p className="culmen-prompt-input__error" role="status" ref={useNotice()}>
      {children}
    </p>
  );
}

export function Rejection({
  editor,
  limits,
}: {
  editor: PromptEditorCore;
  limits: AttachmentLimits;
}) {
  const { locale, t } = useMessages(attachmentsMessages);
  const rejected = useEditorState(editor, (state) => state.rejected);
  if (!rejected) return null;
  return (
    <Refusal key={rejected.id}>{describeRejections(rejected.list, limits, t, locale)}</Refusal>
  );
}

export function SubmitButton({
  hasCommandKey,
  ...rest
}: ComponentProps<typeof IconButton> & { hasCommandKey: boolean }) {
  const { ariaKeyshortcuts } = useShortcutHint("mod+enter");
  return <IconButton {...rest} aria-keyshortcuts={hasCommandKey ? ariaKeyshortcuts : undefined} />;
}
