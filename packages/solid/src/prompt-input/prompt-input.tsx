import { isComposingKey } from "@culmen/core/controls";
import { For, Show, createMemo, createSignal, createUniqueId, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  attachmentsMessages,
  promptInputMessages,
  type ChangeDetails,
  canSubmitPrompt,
  checkAttachments,
  describeRejections,
  filterPromptOptions,
  isPromptEmpty,
  type Attachment,
  type AttachmentRejection,
  findPromptTrigger,
  insertPromptOption,
  type PromptOption,
  type PromptTrigger,
  type QueuedPrompt,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/prompt-input";
import { Attachments } from "../attachments/attachments.tsx";
import { arrowUpIcon, attachIcon, stopIcon } from "@culmen/icons";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createNotice } from "../speaker.ts";
import { QueuedPrompts } from "./queued-prompts.tsx";
import {
  callHandler,
  changeFrom,
  createResetEffect,
  createSelectChange,
  createTextRestore,
} from "../change.ts";

const messages = { ...attachmentsMessages, ...promptInputMessages };

type PromptInputSpecProps = SpecProps<typeof spec>;

export interface PromptModel {
  value: string;
  label: string;
}

export interface PromptInputProps
  extends
    PromptInputSpecProps,
    Omit<
      JSX.TextareaHTMLAttributes<HTMLTextAreaElement>,
      keyof PromptInputSpecProps | "value" | "onSubmit" | "children"
    > {
  "aria-label": string;
  defaultValue?: string;
  submitLabel?: string;
  stopLabel?: string;
  attachable?: boolean;
  accept?: string;
  maxFiles?: number;
  maxFileSize?: number;
  attachLabel?: string;
  removeFileLabel?: (name: string) => string;
  commands?: readonly PromptOption[];
  mentions?: readonly PromptOption[];
  optionsLabel?: string;
  models?: readonly PromptModel[];
  model?: string;
  modelLabel?: string;
  onModelChange?: (model: string, details: ChangeDetails) => void;
  onValueChange?: (value: string, details: ChangeDetails) => void;
  onSubmit?: (prompt: string, files: readonly File[]) => void;
  onReject?: (rejected: AttachmentRejection<File>[]) => void;
  onStop?: () => void;
  queue?: readonly QueuedPrompt[];
  onQueue?: ((prompt: string, files: readonly File[]) => void) | undefined;
  onRemoveQueued?: ((id: string, details: ChangeDetails<"remove-press">) => void) | undefined;
}

export function PromptInput(props: PromptInputProps) {
  const { locale, t } = useMessages(messages);
  const merged = merge(
    {
      streaming: false,
      disabled: false,
      defaultValue: "",
      attachable: false,
      commands: [],
      mentions: [],
      models: [],
      queue: [],
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "streaming",
    "disabled",
    "defaultValue",
    "submitLabel",
    "stopLabel",
    "attachable",
    "accept",
    "maxFiles",
    "maxFileSize",
    "attachLabel",
    "removeFileLabel",
    "commands",
    "mentions",
    "optionsLabel",
    "models",
    "model",
    "modelLabel",
    "onModelChange",
    "onValueChange",
    "onSubmit",
    "onReject",
    "onStop",
    "queue",
    "onQueue",
    "onRemoveQueued",
    "class",
  );
  const id = createUniqueId();
  const [draft, setDraft] = createSignal(merged.defaultValue);
  const [files, setFiles] = createSignal<readonly { file: File; attachment: Attachment }[]>([]);
  const [rejected, setRejected] = createSignal<readonly AttachmentRejection<File>[]>();
  const [trigger, setTrigger] = createSignal<PromptTrigger | null>(null);
  const [active, setActive] = createSignal(0);
  let field!: HTMLTextAreaElement;
  let picker!: HTMLInputElement;
  let attached = 0;

  const options = createMemo(() => {
    const current = trigger();
    if (!current) return [];
    const source = current.char === "/" ? merged.commands : merged.mentions;
    return filterPromptOptions(source, current.query);
  });
  const open = () => options().length > 0;
  const optionId = (index: number) => `${id}-option-${index}`;

  const text = createTextRestore();
  const write = (value: string, details: ChangeDetails) => {
    merged.onValueChange?.(value, details);
    if (details.canceled) text.restore(field, draft());
    else {
      field.value = value;
      setDraft(value);
    }
    text.forget();
    return !details.canceled;
  };

  const changeModel = createSelectChange(
    () => ({ value: merged.model }),
    () => merged.onModelChange,
  );

  createResetEffect(
    () => field,
    () => {
      field.value = merged.defaultValue;
      setDraft(merged.defaultValue);
      setTrigger(null);
    },
  );

  const track = () => {
    setTrigger(findPromptTrigger(field.value, field.selectionStart));
    setActive(0);
  };

  const choose = (option: PromptOption) => {
    const current = trigger();
    if (!current) return;
    const next = insertPromptOption(field.value, field.selectionStart, current, option.value);
    if (write(next.text, changeFrom("item-press"))) field.setSelectionRange(next.caret, next.caret);
    setTrigger(null);
  };

  const limits = () => ({
    accept: merged.accept,
    maxFileSize: merged.maxFileSize,
    maxFiles: merged.maxFiles,
  });

  const attach = (added: Iterable<File>) => {
    if (!merged.attachable || merged.disabled) return;
    const checked = checkAttachments([...added], files().length, limits());
    const entries = checked.accepted.map((file) => ({
      file,
      attachment: {
        id: `${id}-file-${attached++}`,
        name: file.name,
        size: file.size,
        type: file.type,
        ...(file.type.startsWith("image/") ? { preview: file } : {}),
      },
    }));
    setFiles((current) => [...current, ...entries]);
    setRejected(checked.rejected.length > 0 ? checked.rejected : undefined);
    if (checked.rejected.length > 0) merged.onReject?.(checked.rejected);
  };

  const remove = (key: string) => {
    const remaining = files().filter((entry) => entry.attachment.id !== key);
    setFiles(remaining);
    if (remaining.length === 0) field.focus();
  };

  const send = () => {
    const prompt = draft();
    const attachments = files().map((entry) => entry.attachment);
    const { disabled } = merged;
    const submit = merged.streaming ? merged.onQueue : merged.onSubmit;
    const streaming = merged.streaming && !merged.onQueue;
    if (!canSubmitPrompt({ empty: isPromptEmpty([prompt]), attachments, streaming, disabled }))
      return;
    submit?.(
      prompt,
      files().map((entry) => entry.file),
    );
    setFiles([]);
    setRejected(undefined);
    setTrigger(null);
    write("", changeFrom("submit"));
  };

  const isFilled = createMemo(() => files().length > 0 || !isPromptEmpty([draft()]));
  const queueing = () => merged.streaming && merged.onQueue !== undefined && isFilled();

  const navigate = (event: KeyboardEvent) => {
    const count = options().length;
    if (event.key === "ArrowDown") setActive((index) => (index + 1) % count);
    else if (event.key === "ArrowUp") setActive((index) => (index - 1 + count) % count);
    else if (event.key === "Enter" || event.key === "Tab") choose(options()[active()]!);
    else if (event.key === "Escape") setTrigger(null);
    else return false;
    event.preventDefault();
    return true;
  };

  return (
    <form
      class={["culmen-prompt-input", merged.class]}
      data-streaming={merged.streaming ? "" : undefined}
      onSubmit={(event) => {
        event.preventDefault();
        if (merged.streaming) merged.onStop?.();
        else send();
      }}
      onDragOver={(event) => {
        if (merged.attachable && !merged.disabled && event.dataTransfer?.types.includes("Files"))
          event.preventDefault();
      }}
      onDrop={(event) => {
        if (!merged.attachable || merged.disabled) return;
        event.preventDefault();
        attach(event.dataTransfer?.files ?? []);
      }}
    >
      <Show when={merged.onQueue}>
        <QueuedPrompts
          queue={merged.queue}
          onRemove={
            merged.onRemoveQueued &&
            ((removed, details) => {
              merged.onRemoveQueued?.(removed, details);
              field.focus();
            })
          }
        />
      </Show>
      <Show when={files().length > 0}>
        <Attachments
          class="culmen-prompt-input__attachments"
          attachments={files().map((entry) => entry.attachment)}
          disabled={merged.disabled}
          removeLabel={merged.removeFileLabel}
          onRemove={remove}
        />
      </Show>
      <Show when={open()}>
        <ul
          class="culmen-prompt-input__options"
          id={`${id}-options`}
          role="listbox"
          aria-label={merged.optionsLabel ?? t("promptInput.options")}
        >
          <For each={options()} keyed={({ value }) => value}>
            {(option, index) => (
              <li
                class="culmen-prompt-input__option"
                id={optionId(index())}
                role="option"
                aria-selected={index() === active() ? "true" : "false"}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(option())}
              >
                <span class="culmen-prompt-input__option-label">
                  {trigger()?.char}
                  {option().value}
                </span>
                <Show when={option().description ?? option().label}>
                  {(description) => (
                    <span class="culmen-prompt-input__option-description">{description()}</span>
                  )}
                </Show>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <textarea
        enterkeyhint="send"
        {...rest}
        ref={field}
        class="culmen-prompt-input__field"
        name="prompt"
        rows="1"
        disabled={merged.disabled}
        value={draft()}
        aria-autocomplete={merged.commands.length + merged.mentions.length > 0 ? "list" : undefined}
        aria-controls={open() ? `${id}-options` : undefined}
        aria-activedescendant={open() ? optionId(active()) : undefined}
        onBeforeInput={(event) => {
          text.remember(event.currentTarget);
          callHandler(merged.onBeforeInput, event);
        }}
        onInput={(event) => {
          setRejected(undefined);
          write(event.currentTarget.value, changeFrom("input-change", event));
          track();
        }}
        onClick={track}
        onBlur={() => setTrigger(null)}
        onPaste={(event) => {
          const pasted = [...(event.clipboardData?.files ?? [])];
          if (!merged.attachable || pasted.length === 0) return;
          event.preventDefault();
          attach(pasted);
        }}
        onKeyDown={(event) => {
          if (isComposingKey(event) || (open() && navigate(event))) return;
          if (event.key !== "Enter" || event.shiftKey) return;
          event.preventDefault();
          if (!event.repeat) send();
        }}
      />
      <div class="culmen-prompt-input__actions">
        <Show when={merged.attachable}>
          <input
            ref={picker}
            class="culmen-prompt-input__picker"
            type="file"
            multiple
            accept={merged.accept}
            tabindex="-1"
            aria-hidden="true"
            onChange={(event) => {
              attach(event.currentTarget.files ?? []);
              event.currentTarget.value = "";
            }}
          />
          <IconButton
            class="culmen-prompt-input__attach"
            icon={attachIcon}
            aria-label={merged.attachLabel ?? t("promptInput.attach")}
            disabled={merged.disabled}
            onClick={() => picker.click()}
          />
        </Show>
        <Show when={merged.models.length > 0}>
          <select
            class="culmen-prompt-input__model"
            aria-label={merged.modelLabel ?? t("promptInput.model")}
            disabled={merged.disabled}
            onChange={changeModel}
          >
            <For each={merged.models} keyed={({ value }) => value}>
              {(model) => (
                <option value={model().value} selected={model().value === merged.model}>
                  {model().label}
                </option>
              )}
            </For>
          </select>
        </Show>
        <Show when={queueing()}>
          <IconButton
            class="culmen-prompt-input__queue-add"
            icon={arrowUpIcon}
            aria-label={t("promptInput.addToQueue")}
            disabled={merged.disabled}
            onClick={() => {
              send();
              field.focus();
            }}
          />
        </Show>
        <IconButton
          class="culmen-prompt-input__submit"
          type="submit"
          variant="solid"
          icon={merged.streaming ? stopIcon : arrowUpIcon}
          aria-label={
            merged.streaming
              ? (merged.stopLabel ?? t("promptInput.stop"))
              : (merged.submitLabel ?? t("promptInput.submit"))
          }
          aria-disabled={merged.streaming || isFilled() ? undefined : "true"}
          disabled={merged.disabled}
        />
      </div>
      <Show when={rejected()} keyed>
        {(list) => (
          <p class="culmen-prompt-input__error" role="status" ref={createNotice()}>
            {describeRejections(list, limits(), t, locale())}
          </p>
        )}
      </Show>
    </form>
  );
}
