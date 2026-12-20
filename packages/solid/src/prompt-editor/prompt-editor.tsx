import {
  createEffect,
  createMemo,
  createSignal,
  For,
  merge,
  omit,
  Show,
  type ComponentProps,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  TokenInput,
  TokenInputEditor,
  createTokenInputController,
  type Token,
  type TokenInputValue,
  type TokenInputValueChangeReason,
} from "@ui-sdk/solid/token-input";
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuItem,
  TriggerMenuList,
  TriggerMenuStatus,
  type TriggerDefinition,
} from "@ui-sdk/solid/trigger-menu";
import {
  canSubmitPrompt,
  checkAttachments,
  describeRejections,
  isPromptEmpty,
  matchesPromptOption,
  promptToText,
  type Attachment,
  type AttachmentRejection,
  type PromptOption,
  type PromptValue,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/prompt-editor";
import { Attachments } from "../attachments/attachments.tsx";
import { useLocale } from "../locale/locale.tsx";
import type { PromptModel } from "../prompt-input/prompt-input.tsx";

type PromptEditorSpecProps = SpecProps<typeof spec>;

export type PromptOptionSource =
  | readonly PromptOption[]
  | ((query: string, signal: AbortSignal) => Promise<readonly PromptOption[]>);

export type PromptEditorChangeReason = TokenInputValueChangeReason | "submit";

export interface PromptEditorProps
  extends
    PromptEditorSpecProps,
    Omit<
      ComponentProps<typeof TokenInputEditor>,
      keyof PromptEditorSpecProps | "class" | "render" | "onSubmit"
    > {
  "aria-label": string;
  class?: string;
  value?: PromptValue;
  defaultValue?: PromptValue;
  onValueChange?: (value: PromptValue, reason: PromptEditorChangeReason) => void;
  onSubmit?: (value: PromptValue, text: string) => void;
  onStop?: () => void;
  mentions?: PromptOptionSource;
  commands?: PromptOptionSource;
  attachments?: readonly Attachment[];
  accept?: string;
  maxFiles?: number;
  maxFileSize?: number;
  onAttach?: (files: File[]) => void;
  onReject?: (rejected: AttachmentRejection<File>[]) => void;
  onRemoveAttachment?: (id: string) => void;
  models?: readonly PromptModel[];
  model?: string;
  onModelChange?: (model: string) => void;
  submitLabel?: string;
  stopLabel?: string;
  attachLabel?: string;
  modelLabel?: string;
  removeFileLabel?: (name: string) => string;
  start?: JSX.Element;
  end?: JSX.Element;
}

const shown = 8;
const statusDelay = 350;

const rule = (char: string, type: string, source: PromptOptionSource): TriggerDefinition => ({
  char,
  type,
  maxVisible: shown,
  filter: (item, query) => matchesPromptOption(item, query),
  items:
    typeof source === "function"
      ? (query, { signal }) => source(query, signal).then((options) => [...options])
      : [...source],
});

export function PromptEditor(props: PromptEditorProps) {
  const { locale, t } = useLocale();
  const merged = merge(
    {
      streaming: false,
      disabled: false,
      defaultValue: [],
      attachments: [],
      models: [],
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "streaming",
    "disabled",
    "value",
    "defaultValue",
    "onValueChange",
    "onSubmit",
    "onStop",
    "mentions",
    "commands",
    "attachments",
    "accept",
    "maxFiles",
    "maxFileSize",
    "onAttach",
    "onReject",
    "onRemoveAttachment",
    "models",
    "model",
    "onModelChange",
    "submitLabel",
    "stopLabel",
    "attachLabel",
    "modelLabel",
    "removeFileLabel",
    "start",
    "end",
    "class",
  );
  const controller = createTokenInputController();
  const [draft, setDraft] = createSignal<PromptValue>();
  const [rejected, setRejected] = createSignal<readonly AttachmentRejection<File>[]>();
  const [trigger, setTrigger] = createSignal<string | null>(null);
  const value = () => merged.value ?? draft() ?? merged.defaultValue;
  const attachable = () => merged.onAttach !== undefined && !merged.disabled;
  let picker!: HTMLInputElement;
  let refocus = false;

  const change = (next: PromptValue, reason: PromptEditorChangeReason) => {
    setDraft(next);
    merged.onValueChange?.(next, reason);
  };

  const triggers = createMemo(() => [
    ...(merged.mentions ? [rule("@", "mention", merged.mentions)] : []),
    ...(merged.commands
      ? [{ ...rule("/", "command", merged.commands), boundary: "line" as const }]
      : []),
  ]);

  const describe = (token: Token) => {
    const type =
      token.type === "mention" || token.type === "command"
        ? t(`promptEditor.${token.type}`)
        : token.type;
    if (token.status === "pending") return t("promptEditor.pendingToken", { type });
    if (token.status === "unresolved") return t("promptEditor.unresolvedToken", { type });
    return type;
  };

  const limits = () => ({
    accept: merged.accept,
    maxSize: merged.maxFileSize,
    maxFiles: merged.maxFiles,
  });

  const attach = (added: Iterable<File>) => {
    const checked = checkAttachments([...added], merged.attachments.length, limits());
    if (checked.accepted.length > 0) merged.onAttach?.(checked.accepted);
    setRejected(checked.rejected.length > 0 ? checked.rejected : undefined);
    if (checked.rejected.length > 0) merged.onReject?.(checked.rejected);
  };

  const send = () => {
    const current = value();
    const { attachments, streaming, disabled } = merged;
    if (!canSubmitPrompt({ empty: isPromptEmpty(current), attachments, streaming, disabled }))
      return;
    merged.onSubmit?.(current, promptToText(current));
    setRejected(undefined);
    change([], "submit");
  };

  createEffect(
    () => merged.attachments.length,
    (count) => {
      const wanted = refocus;
      refocus = false;
      if (count === 0 && wanted) controller.focus();
    },
  );

  return (
    <form
      class={["culmen-prompt-input culmen-prompt-editor", merged.class]}
      data-streaming={merged.streaming ? "" : undefined}
      onSubmit={(event) => {
        event.preventDefault();
        if (merged.streaming) merged.onStop?.();
        else send();
      }}
      onDragOver={(event) => {
        if (attachable() && event.dataTransfer?.types.includes("Files")) event.preventDefault();
      }}
      onDrop={(event) => {
        if (!attachable()) return;
        event.preventDefault();
        attach(event.dataTransfer?.files ?? []);
      }}
      onPaste={(event) => {
        const pasted = [...(event.clipboardData?.files ?? [])];
        if (attachable() && pasted.length > 0) attach(pasted);
      }}
    >
      <Show when={merged.attachments.length > 0}>
        <Attachments
          class="culmen-prompt-input__attachments"
          attachments={merged.attachments}
          disabled={merged.disabled}
          removeLabel={merged.removeFileLabel}
          onRemove={
            merged.onRemoveAttachment &&
            ((id) => {
              refocus = merged.attachments.length === 1;
              merged.onRemoveAttachment?.(id);
            })
          }
        />
      </Show>
      <TokenInput
        controller={controller}
        value={value() as TokenInputValue}
        disabled={merged.disabled}
        submitShortcut="enter"
        getTokenDescription={describe}
        onValueChange={(next, details) => {
          setRejected(undefined);
          change(next, details.reason);
        }}
        onSubmit={send}
      >
        <TokenInputEditor {...rest} class="culmen-prompt-editor__field" />
        <TriggerMenu
          triggers={triggers()}
          pendingAnnouncement={t("promptEditor.loading")}
          onOpenChange={(open, details) => open && setTrigger(details.trigger)}
        >
          <TriggerMenuContent class="culmen-prompt-editor__menu" side="top">
            <TriggerMenuList
              aria-label={t(trigger() === "/" ? "promptEditor.commands" : "promptEditor.mentions")}
            >
              {(state) => (
                <For each={state.items as PromptOption[]}>
                  {(option) => (
                    <TriggerMenuItem
                      class="culmen-prompt-editor__option"
                      value={option.value}
                      label={option.label}
                    >
                      <span class="culmen-prompt-editor__option-label">{option.label}</span>
                      <Show when={option.description}>
                        <span class="culmen-prompt-editor__option-detail">
                          {option.description}
                        </span>
                      </Show>
                    </TriggerMenuItem>
                  )}
                </For>
              )}
            </TriggerMenuList>
          </TriggerMenuContent>
          <TriggerMenuStatus class="culmen-prompt-editor__status">
            {(state) => (
              <Settled
                text={
                  state.loading
                    ? t("promptEditor.loading")
                    : state.open
                      ? t("promptEditor.options", { count: state.count })
                      : ""
                }
              />
            )}
          </TriggerMenuStatus>
        </TriggerMenu>
      </TokenInput>
      <div class="culmen-prompt-input__actions">
        <Show when={merged.onAttach}>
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
        {merged.start}
        <div class="culmen-prompt-editor__end">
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
          {merged.end}
          <button class="culmen-prompt-input__submit" type="submit" disabled={merged.disabled}>
            {merged.streaming
              ? (merged.stopLabel ?? t("promptInput.stop"))
              : (merged.submitLabel ?? t("promptInput.submit"))}
          </button>
        </div>
      </div>
      <Show when={rejected()} keyed>
        {(list) => (
          <p class="culmen-prompt-input__error" role="alert">
            {describeRejections(list, limits(), t, locale())}
          </p>
        )}
      </Show>
    </form>
  );
}

function Settled(props: { text: string }) {
  const [spoken, setSpoken] = createSignal("");
  createEffect(
    () => props.text,
    (text) => {
      if (text === "") return void setSpoken("");
      const timer = setTimeout(() => setSpoken(text), statusDelay);
      return () => clearTimeout(timer);
    },
  );
  return <>{spoken()}</>;
}
