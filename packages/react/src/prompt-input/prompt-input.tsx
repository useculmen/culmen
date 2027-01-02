"use client";

import {
  attachmentsMessages,
  canSubmitPrompt,
  checkAttachments,
  describeRejections,
  filterPromptOptions,
  findPromptTrigger,
  insertPromptOption,
  isPromptEmpty,
  promptInputMessages,
  type Attachment,
  type AttachmentRejection,
  type ChangeDetails,
  type PromptOption,
  type PromptTrigger,
} from "@culmen/core";
import { changeFrom, createTextRestore, isComposingKey } from "@culmen/core/controls";
import { arrowUpIcon, attachIcon, stopIcon } from "@culmen/icons";
import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import { Attachments } from "../attachments/attachments.tsx";
import { classes } from "../classes.ts";
import { useFormReset } from "../form-reset.ts";
import { textKeptByHydration } from "../hydrated.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { useNotice } from "../speak.ts";
import { rememberText } from "../text-change.ts";
import { QueuedPrompts } from "./queued-prompts.tsx";
import type { PromptInputProps } from "./types.ts";

const messages = { ...attachmentsMessages, ...promptInputMessages };

interface AttachedFile {
  file: File;
  attachment: Attachment;
}

interface Rejections {
  id: number;
  list: readonly AttachmentRejection<File>[];
}

function Refusal({ children }: { children: string }) {
  return (
    <p className="culmen-prompt-input__error" role="status" ref={useNotice()}>
      {children}
    </p>
  );
}

export function PromptInput({
  streaming = false,
  disabled = false,
  defaultValue = "",
  submitLabel,
  stopLabel,
  attachable = false,
  accept,
  maxFiles,
  maxFileSize,
  attachLabel,
  removeFileLabel,
  commands = [],
  mentions = [],
  optionsLabel,
  models = [],
  model,
  modelLabel,
  onModelChange,
  onValueChange,
  onSubmit,
  onReject,
  onStop,
  queue = [],
  onQueue,
  onRemoveQueued,
  className,
  ref,
  onInput,
  onClick,
  onBlur,
  onPaste,
  onKeyDown,
  ...rest
}: PromptInputProps) {
  const { locale, t } = useMessages(messages);
  const id = useId();
  const [firstText] = useState(defaultValue);
  const [draft, setDraft] = useState(firstText);
  const [files, setFiles] = useState<readonly AttachedFile[]>([]);
  const [rejected, setRejected] = useState<Rejections>();
  const [trigger, setTrigger] = useState<PromptTrigger | null>(null);
  const [active, setActive] = useState(0);
  const [text] = useState(createTextRestore);
  const field = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const modelSelect = useRef<HTMLSelectElement>(null);
  const kept = useRef(firstText);
  const lastModel = useRef<string>(undefined);
  const count = useRef(0);
  const attachField = useMemo(
    () => mergeRefs<HTMLTextAreaElement>(field, ref, rememberText(text)),
    [field, ref, text],
  );
  const followText = () => {
    kept.current = field.current!.value;
    setDraft(kept.current);
  };
  const followModel = () => {
    lastModel.current = modelSelect.current?.value;
  };
  useLayoutEffect(followText, []);
  useLayoutEffect(followModel, [models, model]);
  useFormReset(field, () => {
    if (model !== undefined && modelSelect.current) modelSelect.current.value = model;
    followText();
    followModel();
    setTrigger(null);
  });

  const options = trigger
    ? filterPromptOptions(trigger.char === "/" ? commands : mentions, trigger.query)
    : [];
  const open = options.length > 0;
  const optionId = (index: number) => `${id}-option-${index}`;
  const limits = { accept, maxSize: maxFileSize, maxFiles };
  const canAttach = attachable && !disabled;
  const isFilled = files.length > 0 || !isPromptEmpty([draft]);
  const isQueueing = streaming && onQueue !== undefined && isFilled;

  const write = (value: string, details: ChangeDetails) => {
    const control = field.current!;
    onValueChange?.(value, details);
    if (details.canceled) text.restore(control, kept.current);
    else {
      control.value = value;
      kept.current = value;
      setDraft(value);
    }
    text.forget();
    return !details.canceled;
  };

  const track = () => {
    setTrigger(findPromptTrigger(field.current!.value, field.current!.selectionStart));
    setActive(0);
  };

  const choose = (option: PromptOption) => {
    const control = field.current!;
    if (!trigger) return;
    const next = insertPromptOption(control.value, control.selectionStart, trigger, option.value);
    if (write(next.text, changeFrom("item-press")))
      control.setSelectionRange(next.caret, next.caret);
    setTrigger(null);
  };

  const attach = (added: Iterable<File>) => {
    if (!canAttach) return;
    const checked = checkAttachments([...added], files.length, limits);
    const entries = checked.accepted.map((file) => ({
      file,
      attachment: {
        id: `${id}-file-${count.current++}`,
        name: file.name,
        size: file.size,
        type: file.type,
        ...(file.type.startsWith("image/") ? { preview: file } : {}),
      },
    }));
    setFiles((current) => [...current, ...entries]);
    setRejected(
      checked.rejected.length > 0 ? { id: count.current++, list: checked.rejected } : undefined,
    );
    if (checked.rejected.length > 0) onReject?.(checked.rejected);
  };

  const remove = (key: string) => {
    const remaining = files.filter(({ attachment }) => attachment.id !== key);
    setFiles(remaining);
    if (remaining.length === 0) field.current!.focus();
  };

  const send = () => {
    const prompt = kept.current;
    const sendable = canSubmitPrompt({
      empty: isPromptEmpty([prompt]),
      attachments: files.map(({ attachment }) => attachment),
      streaming: streaming && !onQueue,
      disabled,
    });
    if (!sendable) return;
    const submit = streaming ? onQueue : onSubmit;
    submit?.(
      prompt,
      files.map(({ file }) => file),
    );
    setFiles([]);
    setRejected(undefined);
    setTrigger(null);
    write("", changeFrom("submit"));
  };

  const changeModel = (event: ChangeEvent<HTMLSelectElement>) => {
    const select = event.currentTarget;
    const details = changeFrom("item-press", event.nativeEvent);
    onModelChange?.(select.value, details);
    if (details.canceled) select.value = model ?? lastModel.current ?? models[0]!.value;
    else lastModel.current = select.value;
  };

  const navigate = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown") setActive((active + 1) % options.length);
    else if (event.key === "ArrowUp") setActive((active - 1 + options.length) % options.length);
    else if (event.key === "Enter" || event.key === "Tab") choose(options[active]!);
    else if (event.key === "Escape") setTrigger(null);
    else return false;
    event.preventDefault();
    return true;
  };

  return (
    <form
      className={classes("culmen-prompt-input", className)}
      data-streaming={streaming ? "" : undefined}
      onSubmit={(event) => {
        event.preventDefault();
        if (streaming) onStop?.();
        else send();
      }}
      onDragOver={(event) => {
        if (canAttach && event.dataTransfer.types.includes("Files")) event.preventDefault();
      }}
      onDrop={(event) => {
        if (!canAttach) return;
        event.preventDefault();
        attach(event.dataTransfer.files);
      }}
    >
      {onQueue && (
        <QueuedPrompts
          queue={queue}
          onRemove={
            onRemoveQueued &&
            ((removed, details) => {
              onRemoveQueued(removed, details);
              field.current!.focus();
            })
          }
        />
      )}
      {files.length > 0 && (
        <Attachments
          className="culmen-prompt-input__attachments"
          attachments={files.map(({ attachment }) => attachment)}
          disabled={disabled}
          removeLabel={removeFileLabel}
          onRemove={remove}
        />
      )}
      {open && (
        <ul
          className="culmen-prompt-input__options"
          id={`${id}-options`}
          role="listbox"
          aria-label={optionsLabel ?? t("promptInput.options")}
        >
          {options.map((option, index) => {
            const description = option.description ?? option.label;
            return (
              <li
                key={option.value}
                className="culmen-prompt-input__option"
                id={optionId(index)}
                role="option"
                aria-selected={index === active}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
              >
                <span className="culmen-prompt-input__option-label">
                  {trigger?.char}
                  {option.value}
                </span>
                {description && (
                  <span className="culmen-prompt-input__option-description">{description}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <textarea
        enterKeyHint="send"
        {...rest}
        ref={attachField}
        className="culmen-prompt-input__field"
        name="prompt"
        rows={1}
        disabled={disabled}
        defaultValue={textKeptByHydration(firstText)}
        aria-autocomplete={commands.length + mentions.length > 0 ? "list" : undefined}
        aria-controls={open ? `${id}-options` : undefined}
        aria-activedescendant={open ? optionId(active) : undefined}
        onInput={(event) => {
          setRejected(undefined);
          write(event.currentTarget.value, changeFrom("input-change", event.nativeEvent));
          track();
          onInput?.(event);
        }}
        onClick={(event) => {
          onClick?.(event);
          track();
        }}
        onBlur={(event) => {
          onBlur?.(event);
          setTrigger(null);
        }}
        onPaste={(event) => {
          onPaste?.(event);
          const pasted = [...event.clipboardData.files];
          if (event.defaultPrevented || !attachable || pasted.length === 0) return;
          event.preventDefault();
          attach(pasted);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || isComposingKey(event.nativeEvent)) return;
          if (open && navigate(event)) return;
          if (event.key !== "Enter" || event.shiftKey) return;
          event.preventDefault();
          if (!event.repeat) send();
        }}
      />
      <div className="culmen-prompt-input__actions">
        {attachable && (
          <>
            <input
              ref={picker}
              className="culmen-prompt-input__picker"
              type="file"
              multiple
              accept={accept}
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => {
                attach(event.currentTarget.files ?? []);
                event.currentTarget.value = "";
              }}
            />
            <IconButton
              className="culmen-prompt-input__attach"
              icon={attachIcon}
              aria-label={attachLabel ?? t("promptInput.attach")}
              disabled={disabled}
              onClick={() => picker.current!.click()}
            />
          </>
        )}
        {models.length > 0 && (
          <select
            ref={modelSelect}
            className="culmen-prompt-input__model"
            aria-label={modelLabel ?? t("promptInput.model")}
            disabled={disabled}
            {...(model === undefined ? {} : { value: model })}
            onChange={changeModel}
          >
            {models.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        )}
        {isQueueing && (
          <IconButton
            className="culmen-prompt-input__queue-add"
            icon={arrowUpIcon}
            aria-label={t("promptInput.addToQueue")}
            disabled={disabled}
            onClick={() => {
              send();
              field.current!.focus();
            }}
          />
        )}
        <IconButton
          className="culmen-prompt-input__submit"
          type="submit"
          variant="solid"
          icon={streaming ? stopIcon : arrowUpIcon}
          aria-label={
            streaming
              ? (stopLabel ?? t("promptInput.stop"))
              : (submitLabel ?? t("promptInput.submit"))
          }
          aria-disabled={streaming || isFilled ? undefined : "true"}
          disabled={disabled}
        />
      </div>
      {rejected && (
        <Refusal key={rejected.id}>{describeRejections(rejected.list, limits, t, locale)}</Refusal>
      )}
    </form>
  );
}
