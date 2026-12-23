import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  flush,
  For,
  merge,
  omit,
  Show,
  type Component,
  type ComponentProps,
  untrack,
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
import { createInputHistory } from "@ui-sdk/core";
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuItem,
  TriggerMenuList,
  TriggerMenuStatus,
  createTriggerMenuController,
  type TriggerDefinition,
} from "@ui-sdk/solid/trigger-menu";
import {
  attachmentsMessages,
  promptEditorMessages,
  promptInputMessages,
  createChange,
  type ChangeDetails,
  canSubmitPrompt,
  checkAttachments,
  describeRejections,
  isPromptEmpty,
  keepEqual,
  matchesPromptOption,
  pastePolicy,
  promptLength,
  promptToText,
  type Attachment,
  type AttachmentRejection,
  type InlineCompletionProvider,
  type PromptFormat,
  type PromptOption,
  type PromptRange,
  type PromptValue,
  type QueuedPrompt,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/prompt-editor";
import {
  arrowUpIcon,
  attachIcon,
  chevronDownIcon,
  stopIcon,
  typographyIcon,
  type IconSource,
} from "@culmen/icons";
import { Attachments } from "../attachments/attachments.tsx";
import { Suggestions } from "../suggestions/suggestions.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu } from "../menu/action-menu.tsx";
import { QueuedPrompts } from "../prompt-input/queued-prompts.tsx";
import type { PromptModel } from "../prompt-input/prompt-input.tsx";
import type { FormattingBarProps } from "./formatting-bar.tsx";
import type { attachInlineCompletion } from "./inline-completion.ts";
import { changeFrom, createSelectChange, hasCommandKey } from "../change.ts";

const messages = { ...attachmentsMessages, ...promptEditorMessages, ...promptInputMessages };

type PromptEditorSpecProps = SpecProps<typeof spec>;

export type PromptOptionSource =
  | readonly PromptOption[]
  | ((query: string, signal: AbortSignal) => Promise<readonly PromptOption[]>);

export type PromptEditorChangeReason =
  | TokenInputValueChangeReason
  | "submit"
  | "completion"
  | "history"
  | "suggestion";

export interface PromptSendOption {
  id: string;
  label: string;
  icon?: IconSource;
  disabled?: boolean;
  onSelect: (value: PromptValue, text: string) => void;
}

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
  onValueChange?: (value: PromptValue, details: ChangeDetails<PromptEditorChangeReason>) => void;
  onSubmit?: (value: PromptValue, text: string) => void;
  onStop?: () => void;
  queue?: readonly QueuedPrompt[];
  onQueue?: ((value: PromptValue, text: string) => void) | undefined;
  onRemoveQueued?: ((id: string) => void) | undefined;
  sendOptions?: readonly PromptSendOption[];
  formatting?: boolean | "open";
  history?: readonly PromptValue[];
  suggestions?: readonly string[];
  mentions?: PromptOptionSource;
  commands?: PromptOptionSource;
  attachments?: readonly Attachment[];
  accept?: string;
  maxFiles?: number;
  maxFileSize?: number;
  maxPasteLength?: number;
  onAttach?: (files: File[]) => void;
  onReject?: (rejected: AttachmentRejection<File>[]) => void;
  onRemoveAttachment?: (id: string) => void;
  models?: readonly PromptModel[];
  model?: string;
  onModelChange?: (model: string, details: ChangeDetails) => void;
  submitLabel?: string;
  stopLabel?: string;
  attachLabel?: string;
  modelLabel?: string;
  removeFileLabel?: (name: string) => string;
  complete?: InlineCompletionProvider;
  completionDelay?: number;
  completionLabel?: (text: string) => string;
  start?: JSX.Element;
  end?: JSX.Element;
}

const shown = 8;
const statusDelay = 350;

const keyFormats: Readonly<Record<string, PromptFormat>> = { b: "bold", i: "italic", e: "code" };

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
  const { locale, t } = useMessages(messages);
  const merged = merge(
    {
      streaming: false,
      disabled: false,
      defaultValue: [],
      attachments: [],
      models: [],
      queue: [],
      sendOptions: [],
      formatting: false,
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
    "queue",
    "onQueue",
    "onRemoveQueued",
    "sendOptions",
    "formatting",
    "history",
    "suggestions",
    "mentions",
    "commands",
    "attachments",
    "accept",
    "maxFiles",
    "maxFileSize",
    "maxPasteLength",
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
    "complete",
    "completionDelay",
    "completionLabel",
    "start",
    "end",
    "class",
  );
  const controller = createTokenInputController();
  const menu = createTriggerMenuController();
  const description = createUniqueId();
  const [draft, setDraft] = createSignal<PromptValue>();
  const [completion, setCompletion] = createSignal("");
  const [spoken, setSpoken] = createSignal("");
  const [rejected, setRejected] = createSignal<readonly AttachmentRejection<File>[]>();
  const [trigger, setTrigger] = createSignal<string | null>(null);
  const given = createMemo<PromptValue | undefined>((last) => keepEqual(last, merged.value));
  const initial = createMemo<PromptValue>((last) => keepEqual(last, merged.defaultValue));
  const value = () => given() ?? draft() ?? initial();
  const attachable = () => merged.onAttach !== undefined && !merged.disabled;
  const suggesting = () =>
    merged.suggestions !== undefined &&
    merged.suggestions.length > 0 &&
    value().every((segment) => segment === "") &&
    merged.attachments.length === 0 &&
    !merged.streaming &&
    !merged.disabled;
  let form!: HTMLFormElement;
  let picker!: HTMLInputElement;
  let refocus = false;
  let latest: PromptValue = [];
  let locked = false;
  let cause: PromptEditorChangeReason | undefined;
  let recalled: PromptValue | undefined;
  let layer: { sync: () => void } | undefined;

  const report = (next: PromptValue, details: ChangeDetails<PromptEditorChangeReason>) => {
    merged.onValueChange?.(next, details);
    if (!details.canceled) setDraft(next);
    return !details.canceled;
  };

  const write = (reason: PromptEditorChangeReason, edit: () => void) => {
    cause = reason;
    edit();
    cause = undefined;
  };

  const changeModel = createSelectChange(
    () => ({ value: merged.model }),
    () => merged.onModelChange,
  );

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
    return checked.accepted.length > 0;
  };

  const attachPaste = (text: string) => {
    const name = t("promptEditor.pastedFile");
    if (!attach([new File([text], name, { type: "text/plain" })])) return;
    setSpoken("");
    flush();
    setSpoken(t("promptEditor.pastedAsFile", { name }));
  };

  const history = createInputHistory<PromptValue>({
    entries: () => merged.history,
    read: () => latest,
    write: (entry) => write("history", () => controller.setValue(entry as TokenInputValue)),
    atEdge: (direction) => {
      const range = controller.editor.selection();
      if (!range || range.start !== range.end || completion()) return false;
      const length = promptLength(latest);
      return (
        latest === recalled || Math.min(range.end, length) === (direction === "up" ? 0 : length)
      );
    },
  });

  const canSend = createMemo(() =>
    canSubmitPrompt({
      empty: isPromptEmpty(value()),
      attachments: merged.attachments,
      streaming: merged.streaming && !merged.onQueue,
      disabled: merged.disabled,
    }),
  );

  const send = () => {
    if (!canSend()) return;
    const current = value();
    const submit = merged.streaming ? merged.onQueue : merged.onSubmit;
    submit?.(current, promptToText(current));
    setRejected(undefined);
    history.reset();
    report([], changeFrom("submit"));
  };

  const sendOptions = (): readonly PromptSendOption[] => merged.sendOptions;
  const queueing = () =>
    merged.streaming &&
    merged.onQueue !== undefined &&
    (merged.attachments.length > 0 || !isPromptEmpty(value()));

  const [barOpen, setBarOpen] = createSignal(untrack(() => merged.formatting === "open"));
  const [Bar, setBar] = createSignal<Component<FormattingBarProps>>();
  const barId = createUniqueId();
  let selected: PromptRange | undefined;
  createEffect(
    () => Boolean(merged.formatting),
    (formatting) =>
      formatting
        ? controller.editor.subscribe(() => {
            selected = controller.editor.selection() ?? selected;
          })
        : undefined,
  );
  const format = async (wanted: PromptFormat) => {
    const { applyFormat } = await import("./apply-format.ts");
    const length = promptLength(latest);
    const range = controller.editor.selection() ?? selected ?? { start: length, end: length };
    const start = Math.min(range.start, length);
    const end = Math.min(range.end, length);
    applyFormat(controller, latest, { start, end }, wanted);
  };
  createEffect(barOpen, (open) => {
    if (open)
      void import("./formatting-bar.tsx").then(({ FormattingBar }) => setBar(() => FormattingBar));
  });
  const formatByKey = (event: KeyboardEvent) => {
    if (!merged.formatting || merged.disabled || event.shiftKey || event.altKey) return;
    if (event.isComposing || !hasCommandKey(event)) return;
    const wanted = keyFormats[event.key.toLowerCase()];
    if (!wanted) return;
    event.preventDefault();
    void format(wanted);
  };

  const label = (text: string) =>
    merged.completionLabel?.(text.trim()) ?? t("promptEditor.completion", { text: text.trim() });

  createEffect(
    () => [value(), merged.disabled] as const,
    ([next, disabled]) => {
      latest = next;
      locked = disabled;
      layer?.sync();
    },
  );

  createEffect(
    () => merged.complete !== undefined && ([merged.completionDelay] as const),
    (options) => {
      const editor = form.querySelector<HTMLElement>(".culmen-prompt-editor__field");
      if (!options || !editor) return;
      let attached: ReturnType<typeof attachInlineCompletion> | undefined;
      let showing = "";
      let active = true;
      void import("./inline-completion.ts").then(({ attachInlineCompletion }) => {
        if (!active) return;
        layer = attached = attachInlineCompletion({
          form,
          editor,
          controller,
          menu,
          complete: (request, signal) => merged.complete!(request, signal),
          delay: options[0],
          value: () => latest,
          disabled: () => locked,
          onChange: (text) => {
            if (!text || !showing) setSpoken(text ? label(text) : "");
            showing = text;
            setCompletion(text);
          },
          onAccept: (text) => {
            write("completion", () => controller.insert(text, { at: "end" }));
            setSpoken(t("promptEditor.completionInserted", { text: text.trim() }));
          },
        });
      });
      return () => {
        active = false;
        attached?.dispose();
        layer = undefined;
        setCompletion("");
        setSpoken("");
      };
    },
  );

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
      ref={form}
      class={["culmen-prompt-input culmen-prompt-editor", merged.class]}
      data-streaming={merged.streaming ? "" : undefined}
      onKeyDown={(event) => {
        if (event.target !== controller.editor.element) return;
        formatByKey(event);
        history.keydown(event);
      }}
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
      <Show when={suggesting()}>
        <Suggestions
          class="culmen-prompt-editor__suggestions"
          aria-label={t("promptEditor.suggestions")}
          items={merged.suggestions!}
          onSelect={(suggestion) => {
            controller.focus();
            write("suggestion", () => controller.setValue([suggestion]));
          }}
        />
      </Show>
      <Show when={merged.onQueue}>
        <QueuedPrompts
          queue={merged.queue}
          onRemove={
            merged.onRemoveQueued &&
            ((id) => {
              merged.onRemoveQueued?.(id);
              controller.focus();
            })
          }
        />
      </Show>
      <Show when={merged.formatting && barOpen() && Bar()} keyed>
        {(FormattingBar) => (
          <FormattingBar
            id={barId}
            disabled={merged.disabled}
            onFormat={(wanted) => void format(wanted)}
          />
        )}
      </Show>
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
          if (details.reason === "paste" && attachable()) {
            const text = details.event?.clipboardData?.getData("text/plain") ?? "";
            if (pastePolicy(text, { maxPasteLength: merged.maxPasteLength }) === "attachment") {
              details.cancel();
              return attachPaste(text);
            }
          }
          setRejected(undefined);
          const { source, event } = details;
          const change = cause
            ? changeFrom(cause)
            : createChange(details.reason, { source, event });
          if (!report(next, change)) return details.cancel();
          latest = next;
          if (cause === "history") recalled = next;
        }}
        onSubmit={(_value, { event }) => {
          if (!(event instanceof KeyboardEvent && event.repeat)) send();
        }}
      >
        <TokenInputEditor
          {...rest}
          class="culmen-prompt-editor__field"
          aria-describedby={
            [rest["aria-describedby"], completion() && description].filter(Boolean).join(" ") ||
            undefined
          }
        />
        <Show when={completion()}>
          {(text) => (
            <span id={description} hidden>
              {label(text())}
            </span>
          )}
        </Show>
        <TriggerMenu
          controller={menu}
          triggers={triggers()}
          pendingAnnouncement={t("promptEditor.loading")}
          onOpenChange={(open, details) => open && setTrigger(details.trigger)}
        >
          <TriggerMenuContent class="culmen-prompt-editor__menu" side="top">
            <TriggerMenuList
              aria-label={t(trigger() === "/" ? "promptEditor.commands" : "promptEditor.mentions")}
            >
              {(state) => (
                <For each={state.items as PromptOption[]} keyed={(entry) => entry.value}>
                  {(option) => (
                    <TriggerMenuItem
                      class="culmen-prompt-editor__option"
                      value={option().value}
                      label={option().label}
                    >
                      <span class="culmen-prompt-editor__option-label">{option().label}</span>
                      <Show when={option().description}>
                        <span class="culmen-prompt-editor__option-detail">
                          {option().description}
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
                      : spoken()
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
          <IconButton
            class="culmen-prompt-input__attach"
            icon={attachIcon}
            aria-label={merged.attachLabel ?? t("promptInput.attach")}
            disabled={merged.disabled}
            onClick={() => picker.click()}
          />
        </Show>
        <Show when={merged.formatting}>
          <IconButton
            class="culmen-prompt-editor__formatting-toggle"
            icon={typographyIcon}
            aria-label={t("promptEditor.formatting")}
            aria-expanded={barOpen() ? "true" : "false"}
            aria-controls={barOpen() && Bar() ? barId : undefined}
            disabled={merged.disabled}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => setBarOpen((open) => !open)}
          />
        </Show>
        {merged.start}
        <div class="culmen-prompt-editor__end">
          <Show when={merged.models.length > 0}>
            <select
              class="culmen-prompt-input__model"
              aria-label={merged.modelLabel ?? t("promptInput.model")}
              disabled={merged.disabled}
              onChange={changeModel}
            >
              <For each={merged.models} keyed={(entry) => entry.value}>
                {(model) => (
                  <option value={model().value} selected={model().value === merged.model}>
                    {model().label}
                  </option>
                )}
              </For>
            </select>
          </Show>
          {merged.end}
          <Show when={merged.sendOptions.length > 0 && !merged.streaming}>
            <ActionMenu
              class="culmen-prompt-editor__send-options"
              icon={chevronDownIcon}
              size="md"
              aria-label={t("promptEditor.sendOptions")}
              disabled={merged.disabled}
              items={sendOptions().map(({ onSelect, ...option }) => ({
                ...option,
                disabled: option.disabled || !canSend(),
                onSelect: () => onSelect(value(), promptToText(value())),
              }))}
            />
          </Show>
          <Show when={queueing()}>
            <IconButton
              class="culmen-prompt-input__queue-add"
              icon={arrowUpIcon}
              aria-label={t("promptInput.addToQueue")}
              disabled={merged.disabled}
              onClick={() => {
                send();
                controller.focus();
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
            disabled={merged.disabled}
          />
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
