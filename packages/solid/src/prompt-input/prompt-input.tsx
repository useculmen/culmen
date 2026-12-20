import { For, Show, createMemo, createSignal, createUniqueId, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  checkAttachments,
  filterPromptOptions,
  formatFileSize,
  type Attachment,
  type AttachmentRejection,
  findPromptTrigger,
  insertPromptOption,
  type PromptOption,
  type PromptTrigger,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/prompt-input";
import { Attachments } from "../attachments/attachments.tsx";
import { useLocale } from "../locale/locale.tsx";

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
  onModelChange?: (model: string) => void;
  onValueChange?: (value: string) => void;
  onSubmit?: (prompt: string, files: readonly File[]) => void;
  onReject?: (rejected: AttachmentRejection<File>[]) => void;
  onStop?: () => void;
}

export function PromptInput(props: PromptInputProps) {
  const { locale, t } = useLocale();
  const merged = merge(
    {
      streaming: false,
      disabled: false,
      defaultValue: "",
      attachable: false,
      commands: [],
      mentions: [],
      models: [],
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

  const write = (value: string) => {
    setDraft(value);
    field.value = value;
    merged.onValueChange?.(value);
  };

  const track = () => {
    setTrigger(findPromptTrigger(field.value, field.selectionStart));
    setActive(0);
  };

  const choose = (option: PromptOption) => {
    const current = trigger();
    if (!current) return;
    const next = insertPromptOption(field.value, field.selectionStart, current, option.value);
    write(next.text);
    field.setSelectionRange(next.caret, next.caret);
    setTrigger(null);
  };

  const rejection = ({ file, reason }: AttachmentRejection<File>) => {
    const name = file.name;
    if (reason === "type") return t("attachments.rejectedType", { name });
    if (reason === "size")
      return t("attachments.rejectedSize", {
        name,
        max: formatFileSize(merged.maxFileSize ?? 0, locale()),
      });
    return t("attachments.rejectedCount", { count: merged.maxFiles ?? 0 });
  };

  const attach = (added: Iterable<File>) => {
    if (!merged.attachable || merged.disabled) return;
    const checked = checkAttachments([...added], files().length, {
      accept: merged.accept,
      maxSize: merged.maxFileSize,
      maxFiles: merged.maxFiles,
    });
    const entries = checked.accepted.map((file) => ({
      file,
      attachment: {
        id: `${id}-file-${attached++}`,
        name: file.name,
        size: file.size,
        type: file.type,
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
    if (merged.streaming || merged.disabled) return;
    if (prompt.trim() === "" && files().length === 0) return;
    merged.onSubmit?.(
      prompt,
      files().map((entry) => entry.file),
    );
    setFiles([]);
    setRejected(undefined);
    setTrigger(null);
    write("");
  };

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
          <For each={options()}>
            {(option, index) => (
              <li
                class="culmen-prompt-input__option"
                id={optionId(index())}
                role="option"
                aria-selected={index() === active() ? "true" : "false"}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
              >
                <span class="culmen-prompt-input__option-label">
                  {trigger()?.char}
                  {option.value}
                </span>
                <Show when={option.description ?? option.label}>
                  {(detail) => <span class="culmen-prompt-input__option-detail">{detail()}</span>}
                </Show>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <textarea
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
        onInput={(event) => {
          setRejected(undefined);
          setDraft(event.currentTarget.value);
          merged.onValueChange?.(event.currentTarget.value);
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
          if (open() && navigate(event)) return;
          if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
          event.preventDefault();
          send();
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
          <button
            class="culmen-prompt-input__attach"
            type="button"
            aria-label={merged.attachLabel ?? t("promptInput.attach")}
            disabled={merged.disabled}
            onClick={() => picker.click()}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M8 3v10M3 8h10" />
            </svg>
          </button>
        </Show>
        <Show when={merged.models.length > 0}>
          <select
            class="culmen-prompt-input__model"
            aria-label={merged.modelLabel ?? t("promptInput.model")}
            disabled={merged.disabled}
            onChange={(event) => merged.onModelChange?.(event.currentTarget.value)}
          >
            <For each={merged.models}>
              {(model) => (
                <option value={model.value} selected={model.value === merged.model}>
                  {model.label}
                </option>
              )}
            </For>
          </select>
        </Show>
        <button class="culmen-prompt-input__submit" type="submit" disabled={merged.disabled}>
          {merged.streaming
            ? (merged.stopLabel ?? t("promptInput.stop"))
            : (merged.submitLabel ?? t("promptInput.submit"))}
        </button>
      </div>
      <Show when={rejected()} keyed>
        {(list) => (
          <p class="culmen-prompt-input__error" role="alert">
            {[...new Set(list.map(rejection))].join(" ")}
          </p>
        )}
      </Show>
    </form>
  );
}
