"use client";

import {
  isPromptEmpty,
  promptEditorMessages,
  promptInputMessages,
  type PromptValue,
} from "@culmen/core";
import {
  canSendPrompt,
  isPromptBlank,
  offeredChoice,
  otherPromptWay,
  promptLimits,
  promptWay,
  promptWayMessages,
  type PromptSendOption,
} from "@culmen/core/engines/prompt";
import { arrowUpIcon, attachIcon, stopIcon } from "@culmen/icons";
import {
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useState,
  type ComponentType,
  type SyntheticEvent,
} from "react";
import { classes } from "../classes.ts";
import { EmojiPicker } from "../emoji-picker/emoji-picker.tsx";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ModelPicker } from "../model-picker/model-picker.tsx";
import { QueuedPrompts } from "../prompt-input/queued-prompts.tsx";
import { Suggestions } from "../suggestions/suggestions.tsx";
import { VoiceInput } from "../voice-input/voice-input.tsx";
import { AddMenu } from "./add-menu.tsx";
import { createPromptEditor, useEditorState } from "./editor.ts";
import { Field } from "./field.tsx";
import type { FormattingBarProps } from "./formatting-bar.tsx";
import {
  Files,
  FormattingToggle,
  ImproveButton,
  Improvement,
  Rejection,
  SendOptions,
  SubmitButton,
  ToolButton,
  WhileStreaming,
} from "./parts.tsx";
import { sameProps } from "../use-kept.ts";
import type { PromptEditorProps } from "./types.ts";

const loadFormattingBar = () => import("./formatting-bar.tsx");

const messages = { ...promptEditorMessages, ...promptInputMessages };

const nothing: PromptValue = [];
const none: readonly never[] = [];
const askedByEditor = async () => none;

const SteadyAddMenu = memo(AddMenu, sameProps);
const SteadyFiles = memo(Files, sameProps);
const SteadyEmojiPicker = memo(EmojiPicker, sameProps);
const SteadyField = memo(Field, sameProps);
const SteadyFormattingToggle = memo(FormattingToggle, sameProps);
const SteadyIconButton = memo(IconButton, sameProps);
const SteadyImproveButton = memo(ImproveButton, sameProps);
const SteadyImprovement = memo(Improvement, sameProps);
const SteadyModelPicker = memo(ModelPicker<false>, sameProps);
const SteadyQueuedPrompts = memo(QueuedPrompts, sameProps);
const SteadyRejection = memo(Rejection, sameProps);
const SteadySendOptions = memo(SendOptions, sameProps);
const SteadySubmitButton = memo(SubmitButton, sameProps);
const SteadySuggestions = memo(Suggestions, sameProps);
const SteadyToolButton = memo(ToolButton, sameProps);
const SteadyVoiceInput = memo(VoiceInput, sameProps);
const SteadyWhileStreaming = memo(WhileStreaming, sameProps);

const withoutPress = ({ onSelect: _onSelect, ...option }: PromptSendOption) => option;

const inForm =
  <E extends Event>(handle: (event: E) => void) =>
  (event: SyntheticEvent<HTMLFormElement, E>) => {
    if (event.currentTarget.contains(event.target as Node)) handle(event.nativeEvent);
  };

export function PromptEditor({
  layout = "compact",
  streaming = false,
  disabled = false,
  value,
  defaultValue = nothing,
  onValueChange,
  onSubmit,
  onStop,
  queue = none,
  onQueue,
  onRemoveQueued,
  onEditQueued,
  onSendQueued,
  onQueueOrderChange,
  onSteer,
  whileStreaming = "queue",
  submitShortcut = "enter",
  transcribe,
  dictate,
  improve,
  tools = none,
  activeTools: givenTools,
  defaultActiveTools = none,
  onActiveToolsChange,
  sendOptions = none,
  formatting = false,
  history,
  suggestions = none,
  mentions,
  commands,
  templates,
  attachments = none,
  accept,
  maxFiles,
  maxFileSize,
  maxPasteLength,
  onAttach,
  onReject,
  onRemoveAttachment,
  emoji = false,
  models = none,
  model,
  onModelChange,
  efforts = none,
  effort,
  onEffortChange,
  submitLabel,
  stopLabel,
  attachLabel,
  modelLabel,
  effortLabel,
  removeFileLabel,
  complete,
  completionDelay,
  completionLabel,
  start,
  end,
  className,
  ...attributes
}: PromptEditorProps) {
  const { t } = useMessages(messages);
  const options = {
    value,
    streaming,
    disabled,
    attachments,
    queue,
    whileStreaming,
    submitShortcut,
    formatting,
    emoji,
    history,
    accept,
    maxFiles,
    maxFileSize,
    maxPasteLength,
    mentions,
    commands,
    templates,
    improve,
    complete,
    completionLabel,
    transcribe,
    dictate,
    sendOptions,
    tools,
    models,
    model,
    efforts,
    effort,
    activeTools: givenTools,
    defaultActiveTools,
    onValueChange,
    onSubmit,
    onStop,
    onQueue,
    onSteer,
    onRemoveQueued,
    onEditQueued,
    onSendQueued,
    onQueueOrderChange,
    onAttach,
    onReject,
    onRemoveAttachment,
    onActiveToolsChange,
    onModelChange,
    onEffortChange,
    t,
  };
  const [initial] = useState(defaultValue);
  const [editor] = useState(() => createPromptEditor(options, initial));
  const { attach, session } = editor;
  const isBlank = useEditorState(editor, (state) => isPromptBlank(value ?? state.draft));
  const isEmpty = useEditorState(editor, (state) => isPromptEmpty(value ?? state.draft));
  const isDragging = useEditorState(editor, (state) => state.isDragging);
  const isMultiline = useEditorState(editor, (state) => state.isWrapped || state.isCramped);
  const ownTools = useEditorState(editor, (state) => state.tools);
  const ownModel = useEditorState(editor, (state) => state.model);
  const ownEffort = useEditorState(editor, (state) => state.effort);
  const [isBarOpen, setBarOpen] = useState(formatting === "open");
  const [bar, setBar] = useState<{ FormattingBar: ComponentType<FormattingBarProps> }>();
  const barId = useId();
  const [handlers] = useState(() => ({
    onKeyDown: inForm(session.onKeyDown),
    onKeyDownCapture: inForm(session.onKeyDownCapture),
    onSubmit: inForm(session.onSubmit),
    onCompositionStart: inForm(session.improvement.end),
    onDragOver: inForm(session.onDragOver),
    onDragLeave: inForm(session.onDragLeave),
    onDrop: inForm(session.onDrop),
    onPaste: inForm(session.onPaste),
  }));
  const toggleBar = useCallback(() => setBarOpen((isOpen) => !isOpen), []);

  const isCompact = layout === "compact";
  const hasFormatting = Boolean(formatting);
  const hasTemplates = templates !== undefined;
  const hasCompletions = complete !== undefined;
  const isAttachable = onAttach !== undefined;
  useLayoutEffect(() => editor.update(options));
  useLayoutEffect(() => editor.start(), [editor]);
  useLayoutEffect(() => (isCompact ? editor.watchRow() : undefined), [editor, isCompact]);
  useLayoutEffect(
    () => session.countAttachments(attachments.length),
    [session, attachments.length],
  );
  useEffect(() => {
    if (hasTemplates) session.loadTemplates();
  }, [session, hasTemplates]);
  useEffect(() => {
    if (hasFormatting) session.loadPaste();
  }, [session, hasFormatting]);
  useEffect(
    () => (hasCompletions ? session.watchCompletion(completionDelay) : undefined),
    [session, hasCompletions, completionDelay],
  );
  useEffect(() => {
    if (isBarOpen)
      void loadFormattingBar().then(({ FormattingBar }) =>
        setBar((shown) => shown ?? { FormattingBar: memo(FormattingBar, sameProps) }),
      );
  }, [isBarOpen]);

  const canSend = canSendPrompt(options, isEmpty);
  const isQueueing =
    streaming && promptWay(options) !== undefined && (attachments.length > 0 || !isEmpty);
  const activeTools = givenTools ?? ownTools ?? defaultActiveTools;
  const FormattingBar = formatting && isBarOpen && bar?.FormattingBar;

  return (
    <form
      {...handlers}
      ref={attach}
      className={classes("culmen-prompt-input culmen-prompt-editor", className)}
      data-layout={layout}
      data-multiline={isCompact && isMultiline ? "" : undefined}
      data-dragging={isDragging ? "" : undefined}
      data-streaming={streaming ? "" : undefined}
    >
      {suggestions.length > 0 && isBlank && attachments.length === 0 && !streaming && !disabled && (
        <SteadySuggestions
          className="culmen-prompt-editor__suggestions"
          aria-label={t("promptEditor.suggestions")}
          items={suggestions}
          onSelect={session.suggest}
        />
      )}
      {(onQueue !== undefined || queue.length > 0) && (
        <SteadyQueuedPrompts
          disabled={disabled}
          queue={queue}
          onRemove={onRemoveQueued && editor.removeQueued}
          onEdit={onEditQueued && session.editQueued}
          onSend={onSendQueued && editor.sendQueued}
          onOrderChange={onQueueOrderChange && editor.orderQueue}
        />
      )}
      <div className="culmen-prompt-editor__box">
        {FormattingBar && (
          <FormattingBar id={barId} disabled={disabled} onFormat={session.format} />
        )}
        <SteadyImprovement editor={editor} disabled={disabled} />
        {attachments.length > 0 && (
          <SteadyFiles
            attachments={attachments}
            disabled={disabled}
            removeLabels={removeFileLabel && attachments.map(({ name }) => removeFileLabel(name))}
            showText={onRemoveAttachment && session.showPaste}
            onRemove={onRemoveAttachment && session.removeAttachment}
          />
        )}
        <SteadyField
          editor={editor}
          value={value}
          defaultValue={initial}
          disabled={disabled}
          submitShortcut={submitShortcut}
          attributes={attributes}
          hasCompletions={hasCompletions}
          mentions={typeof mentions === "function" ? askedByEditor : mentions}
          commands={typeof commands === "function" ? askedByEditor : commands}
          templates={typeof templates === "function" ? askedByEditor : templates}
          hasEmoji={Boolean(emoji)}
        />
        <div className="culmen-prompt-input__actions">
          {isAttachable && (
            <>
              <input
                className="culmen-prompt-input__picker"
                type="file"
                multiple
                accept={accept}
                tabIndex={-1}
                aria-hidden="true"
                onChange={(event) => session.attachFrom(event.currentTarget)}
              />
              {tools.length === 0 && (
                <SteadyIconButton
                  className="culmen-prompt-input__attach"
                  icon={attachIcon}
                  aria-label={attachLabel ?? t("promptInput.attach")}
                  disabled={disabled}
                  onClick={editor.openPicker}
                />
              )}
            </>
          )}
          {tools.length > 0 && (
            <>
              <SteadyAddMenu
                tools={tools}
                active={activeTools}
                attachLabel={attachLabel ?? t("promptInput.attach")}
                onAttach={isAttachable ? editor.openPicker : undefined}
                onToggle={editor.toggleTool}
                disabled={disabled}
              />
              {tools
                .filter((tool) => activeTools.includes(tool.id))
                .map((tool) => (
                  <SteadyToolButton key={tool.id} editor={editor} disabled={disabled} tool={tool} />
                ))}
            </>
          )}
          {hasFormatting && (
            <SteadyFormattingToggle
              disabled={disabled}
              isOpen={isBarOpen}
              controls={isBarOpen && bar ? barId : undefined}
              onToggle={toggleBar}
            />
          )}
          {emoji && (
            <SteadyEmojiPicker
              className="culmen-prompt-editor__emoji"
              disabled={disabled}
              load={editor.loadEmoji}
              onSelect={session.insertEmoji}
            />
          )}
          {improve && <SteadyImproveButton editor={editor} disabled={disabled} isEmpty={isEmpty} />}
          {start}
          <div className="culmen-prompt-editor__end">
            {models.length > 0 && (
              <SteadyModelPicker
                className="culmen-prompt-editor__model"
                aria-label={modelLabel ?? t("promptInput.model")}
                disabled={disabled}
                models={models}
                value={offeredChoice(models, model ?? ownModel)}
                onValueChange={editor.chooseModel}
              />
            )}
            {efforts.length > 0 && (
              <SteadyModelPicker
                className="culmen-prompt-editor__effort"
                aria-label={effortLabel ?? t("promptEditor.effort")}
                disabled={disabled}
                models={efforts}
                value={offeredChoice(efforts, effort ?? ownEffort)}
                onValueChange={editor.chooseEffort}
              />
            )}
            {end}
            {(dictate || transcribe) && (
              <SteadyVoiceInput
                className="culmen-prompt-editor__voice"
                disabled={disabled}
                onRecord={dictate ? undefined : session.record}
                onListen={dictate ? session.listen : undefined}
              />
            )}
            {sendOptions.length > 0 && !streaming && (
              <SteadySendOptions
                editor={editor}
                disabled={disabled}
                options={sendOptions.map(withoutPress)}
                canSend={canSend}
              />
            )}
            {isQueueing && otherPromptWay(options) && (
              <SteadyWhileStreaming editor={editor} disabled={disabled} />
            )}
            {isQueueing && (
              <SteadyIconButton
                className="culmen-prompt-input__queue-add"
                icon={arrowUpIcon}
                aria-label={t(promptWayMessages[promptWay(options) ?? "queue"])}
                disabled={disabled}
                onClick={editor.queueNow}
              />
            )}
            <SteadySubmitButton
              className="culmen-prompt-input__submit"
              type="submit"
              variant="solid"
              icon={streaming ? stopIcon : arrowUpIcon}
              aria-label={
                streaming
                  ? (stopLabel ?? t("promptInput.stop"))
                  : (submitLabel ?? t("promptInput.submit"))
              }
              aria-disabled={streaming || canSend ? undefined : "true"}
              hasCommandKey={submitShortcut === "mod+enter" && !streaming}
              disabled={disabled}
            />
          </div>
        </div>
        {isDragging && (
          <div className="culmen-prompt-editor__drop" aria-hidden="true">
            <Icon icon={attachIcon} decorative />
            {t("promptEditor.drop")}
          </div>
        )}
      </div>
      <SteadyRejection editor={editor} limits={promptLimits({ accept, maxFiles, maxFileSize })} />
    </form>
  );
}
