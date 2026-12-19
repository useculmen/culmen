import { For, Show, createMemo, createSignal, createUniqueId, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  filterPromptSuggestions,
  findPromptTrigger,
  insertPromptSuggestion,
  type PromptSuggestion,
  type PromptTrigger,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/prompt-input";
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
  attachLabel?: string;
  removeFileLabel?: (name: string) => string;
  commands?: readonly PromptSuggestion[];
  mentions?: readonly PromptSuggestion[];
  suggestionsLabel?: string;
  models?: readonly PromptModel[];
  model?: string;
  modelLabel?: string;
  onModelChange?: (model: string) => void;
  onValueChange?: (value: string) => void;
  onSubmit?: (prompt: string, files: readonly File[]) => void;
  onStop?: () => void;
}

export function PromptInput(props: PromptInputProps) {
  const { t } = useLocale();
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
    "attachLabel",
    "removeFileLabel",
    "commands",
    "mentions",
    "suggestionsLabel",
    "models",
    "model",
    "modelLabel",
    "onModelChange",
    "onValueChange",
    "onSubmit",
    "onStop",
    "class",
  );
  const id = createUniqueId();
  const [draft, setDraft] = createSignal(merged.defaultValue);
  const [files, setFiles] = createSignal<readonly File[]>([]);
  const [trigger, setTrigger] = createSignal<PromptTrigger | null>(null);
  const [active, setActive] = createSignal(0);
  let field!: HTMLTextAreaElement;
  let picker!: HTMLInputElement;

  const suggestions = createMemo(() => {
    const current = trigger();
    if (!current) return [];
    const source = current.char === "/" ? merged.commands : merged.mentions;
    return filterPromptSuggestions(source, current.query);
  });
  const open = () => suggestions().length > 0;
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

  const choose = (suggestion: PromptSuggestion) => {
    const current = trigger();
    if (!current) return;
    const next = insertPromptSuggestion(
      field.value,
      field.selectionStart,
      current,
      suggestion.value,
    );
    write(next.text);
    field.setSelectionRange(next.caret, next.caret);
    setTrigger(null);
  };

  const attach = (added: Iterable<File>) => {
    const list = [...added];
    if (merged.attachable) setFiles((current) => [...current, ...list]);
  };

  const send = () => {
    const prompt = draft();
    if (merged.streaming || merged.disabled) return;
    if (prompt.trim() === "" && files().length === 0) return;
    merged.onSubmit?.(prompt, files());
    setFiles([]);
    setTrigger(null);
    write("");
  };

  const navigate = (event: KeyboardEvent) => {
    const count = suggestions().length;
    if (event.key === "ArrowDown") setActive((index) => (index + 1) % count);
    else if (event.key === "ArrowUp") setActive((index) => (index - 1 + count) % count);
    else if (event.key === "Enter" || event.key === "Tab") choose(suggestions()[active()]!);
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
        if (merged.attachable && event.dataTransfer?.types.includes("Files"))
          event.preventDefault();
      }}
      onDrop={(event) => {
        if (!merged.attachable) return;
        event.preventDefault();
        attach(event.dataTransfer?.files ?? []);
      }}
    >
      <Show when={files().length > 0}>
        <ul class="culmen-prompt-input__files">
          <For each={files()}>
            {(file, index) => (
              <li class="culmen-prompt-input__file">
                <span class="culmen-prompt-input__file-name">{file.name}</span>
                <button
                  class="culmen-prompt-input__remove"
                  type="button"
                  aria-label={
                    merged.removeFileLabel?.(file.name) ??
                    t("promptInput.removeFile", { name: file.name })
                  }
                  onClick={() => setFiles((current) => current.filter((_, at) => at !== index()))}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M4 4l8 8M12 4l-8 8" />
                  </svg>
                </button>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <Show when={open()}>
        <ul
          class="culmen-prompt-input__suggestions"
          id={`${id}-suggestions`}
          role="listbox"
          aria-label={merged.suggestionsLabel ?? t("promptInput.suggestions")}
        >
          <For each={suggestions()}>
            {(suggestion, index) => (
              <li
                class="culmen-prompt-input__suggestion"
                id={optionId(index())}
                role="option"
                aria-selected={index() === active() ? "true" : "false"}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(suggestion)}
              >
                <span class="culmen-prompt-input__suggestion-label">
                  {trigger()?.char}
                  {suggestion.value}
                </span>
                <Show when={suggestion.description ?? suggestion.label}>
                  {(detail) => (
                    <span class="culmen-prompt-input__suggestion-detail">{detail()}</span>
                  )}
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
        aria-controls={open() ? `${id}-suggestions` : undefined}
        aria-activedescendant={open() ? optionId(active()) : undefined}
        onInput={(event) => {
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
    </form>
  );
}
