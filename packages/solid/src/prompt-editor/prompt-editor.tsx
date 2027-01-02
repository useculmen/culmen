import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  flush,
  For,
  merge,
  omit,
  onCleanup,
  onSettled,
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
  type TokenInputValue,
} from "@ui-sdk/solid/token-input";
import { useShortcutHint } from "@ui-sdk/solid/shortcuts";
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuGroup,
  TriggerMenuGroupLabel,
  TriggerMenuItem,
  TriggerMenuList,
  TriggerMenuStatus,
  createTriggerMenuController,
} from "@ui-sdk/solid/trigger-menu";
import {
  attachmentsMessages,
  promptEditorMessages,
  promptInputMessages,
  type ChangeDetails,
  describeRejections,
  isPromptEmpty,
  keepEqual,
  promptToText,
  type Attachment,
  type AttachmentRejection,
  type EmojiGroup,
  type InlineCompletionProvider,
  type Model,
  type PromptOption,
  type PromptChoices,
  type PromptEffort,
  type PromptValue,
  type QueuedPrompt,
  type SpecProps,
} from "@culmen/core";
import {
  beforeImprovement,
  canSendPrompt,
  createPromptList,
  createPromptSession,
  describePromptToken,
  hasPromptList,
  improvementMessages,
  isPromptBlank,
  loadPromptEmoji,
  offeredChoice,
  otherPromptWay,
  promptLimits,
  promptEntryKey,
  promptListName,
  promptTriggers,
  promptWay,
  promptWayMessages,
  startsWrapped,
  watchPromptRow,
  type ImprovementStage,
  type PromptEditorChangeReason,
  type PromptImprover,
  type PromptListEntry,
  type PromptListState,
  type PromptOptionGroup,
  type PromptOptionSource,
  type PromptSendOption,
  type PromptTemplateSource,
  type PromptTool,
} from "@culmen/core/engines/prompt";
import type spec from "@culmen/core/specs/prompt-editor";
import {
  arrowUpIcon,
  autoFixIcon,
  attachIcon,
  closeIcon,
  chevronDownIcon,
  stopIcon,
  typographyIcon,
  undoIcon,
} from "@culmen/icons";
import { Attachments } from "../attachments/attachments.tsx";
import { Suggestions } from "../suggestions/suggestions.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createNotice, createSpeaker } from "../speaker.ts";
import { ActionMenu } from "../menu/action-menu.tsx";
import { QueuedPrompts } from "../prompt-input/queued-prompts.tsx";
import { VoiceInput } from "../voice-input/voice-input.tsx";
import { AddMenu } from "./add-menu.tsx";
import { Button } from "../button/button.tsx";
import { EmojiPicker } from "../emoji-picker/emoji-picker.tsx";
import { Icon } from "../icon/icon.tsx";
import { ModelPicker } from "../model-picker/model-picker.tsx";
import type { FormattingBarProps } from "./formatting-bar.tsx";
import { changeFrom } from "../change.ts";

export type {
  PromptEditorChangeReason,
  PromptImprover,
  PromptOptionSource,
  PromptSendOption,
  PromptTemplateSource,
  PromptTool,
} from "@culmen/core/engines/prompt";

const messages = { ...attachmentsMessages, ...promptEditorMessages, ...promptInputMessages };

type PromptEditorSpecProps = SpecProps<typeof spec>;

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
  onSubmit?: (value: PromptValue, text: string, choices: PromptChoices) => void;
  onStop?: () => void;
  queue?: readonly QueuedPrompt[];
  onQueue?: ((value: PromptValue, text: string, choices: PromptChoices) => void) | undefined;
  onRemoveQueued?: ((id: string, details: ChangeDetails<"remove-press">) => void) | undefined;
  onEditQueued?: ((id: string) => void) | undefined;
  onSendQueued?: ((id: string) => void) | undefined;
  onQueueOrderChange?: ((order: string[], details: ChangeDetails) => void) | undefined;
  onSteer?: ((value: PromptValue, text: string, choices: PromptChoices) => void) | undefined;
  whileStreaming?: "queue" | "steer";
  submitShortcut?: "enter" | "mod+enter";
  transcribe?: ((sound: Blob, duration: number) => Promise<string>) | undefined;
  dictate?:
    | ((sound: AsyncIterable<Blob>, signal: AbortSignal) => AsyncIterable<string>)
    | undefined;
  improve?: PromptImprover | undefined;
  tools?: readonly PromptTool[];
  activeTools?: readonly string[];
  defaultActiveTools?: readonly string[];
  onActiveToolsChange?: (ids: string[], details: ChangeDetails) => void;
  sendOptions?: readonly PromptSendOption[];
  formatting?: boolean | "open";
  history?: readonly PromptValue[];
  suggestions?: readonly string[];
  mentions?: PromptOptionSource;
  commands?: PromptOptionSource;
  templates?: PromptTemplateSource;
  attachments?: readonly Attachment[];
  accept?: string;
  maxFiles?: number;
  maxFileSize?: number;
  maxPasteLength?: number;
  onAttach?: (files: File[]) => void;
  onReject?: (rejected: AttachmentRejection<File>[]) => void;
  onRemoveAttachment?: (id: string, details: ChangeDetails<"remove-press">) => void;
  emoji?: boolean | (() => Promise<readonly EmojiGroup[]>);
  models?: readonly Model[];
  model?: string;
  onModelChange?: (model: string, details: ChangeDetails) => void;
  efforts?: readonly PromptEffort[];
  effort?: string;
  onEffortChange?: (effort: string, details: ChangeDetails) => void;
  submitLabel?: string;
  stopLabel?: string;
  attachLabel?: string;
  modelLabel?: string;
  effortLabel?: string;
  removeFileLabel?: (name: string) => string;
  complete?: InlineCompletionProvider;
  completionDelay?: number;
  completionLabel?: (text: string) => string;
  start?: JSX.Element;
  end?: JSX.Element;
}

const statusDelay = 350;

export function PromptEditor(props: PromptEditorProps) {
  const { locale, t } = useMessages(messages);
  const merged = merge(
    {
      layout: "compact",
      streaming: false,
      disabled: false,
      defaultValue: [],
      attachments: [],
      models: [],
      efforts: [],
      queue: [],
      sendOptions: [],
      tools: [],
      whileStreaming: "queue",
      submitShortcut: "enter",
      formatting: false,
      emoji: false,
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "layout",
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
    "onEditQueued",
    "onSendQueued",
    "onQueueOrderChange",
    "onSteer",
    "whileStreaming",
    "submitShortcut",
    "transcribe",
    "dictate",
    "improve",
    "tools",
    "activeTools",
    "defaultActiveTools",
    "onActiveToolsChange",
    "sendOptions",
    "formatting",
    "history",
    "suggestions",
    "mentions",
    "commands",
    "templates",
    "attachments",
    "accept",
    "maxFiles",
    "maxFileSize",
    "maxPasteLength",
    "onAttach",
    "onReject",
    "onRemoveAttachment",
    "emoji",
    "models",
    "model",
    "onModelChange",
    "efforts",
    "effort",
    "onEffortChange",
    "submitLabel",
    "stopLabel",
    "attachLabel",
    "modelLabel",
    "effortLabel",
    "removeFileLabel",
    "complete",
    "completionDelay",
    "completionLabel",
    "start",
    "end",
    "class",
  );
  const controller = createTokenInputController();
  const sendKeys = useShortcutHint("mod+enter");
  const menu = createTriggerMenuController();
  const description = createUniqueId();
  const [draft, setDraft] = createSignal<PromptValue>();
  const [completion, setCompletion] = createSignal("");
  const [spoken, setSpoken] = createSignal("");
  const [stage, setStage] = createSignal<ImprovementStage>();
  const [rejected, setRejected] = createSignal<readonly AttachmentRejection<File>[]>();
  const [trigger, setTrigger] = createSignal<string | null>(null);
  const [dragging, setDragging] = createSignal(false);
  const given = createMemo<PromptValue | undefined>((last) => keepEqual(last, merged.value));
  const initial = createMemo<PromptValue>((last) => keepEqual(last, merged.defaultValue));
  const value = () => given() ?? draft() ?? initial();
  const blank = () => isPromptBlank(value());
  const suggesting = () =>
    merged.suggestions !== undefined &&
    merged.suggestions.length > 0 &&
    blank() &&
    merged.attachments.length === 0 &&
    !merged.streaming &&
    !merged.disabled;
  let form!: HTMLFormElement;
  let box!: HTMLDivElement;
  let controls!: HTMLDivElement;
  let picker!: HTMLInputElement;

  const session = createPromptSession({
    controller,
    menu,
    options: () => merged,
    value,
    form: () => form,
    chosen: () => ({ tools: activeTools(), model: chosenModel(), effort: chosenEffort() }),
    t,
    keep: setDraft,
    onSpoken: setSpoken,
    onRejected: setRejected,
    onCompletion: setCompletion,
    onStage: setStage,
    onDragging: setDragging,
    draw: (edit) => edit(),
    flush,
  });
  const { improvement, send } = session;
  onCleanup(session.dispose);
  createEffect(
    () => [value(), merged.disabled] as const,
    ([next, disabled]) => {
      session.follow(next, disabled);
      improvement.follow(next);
    },
  );

  const loadEmoji = () => loadPromptEmoji(merged.emoji);
  const [listed, setListed] = createSignal<PromptListState>({ entries: [], isLoading: false });
  const sources = createMemo(() => ({
    mentions: merged.mentions,
    commands: merged.commands,
    templates: merged.templates,
    templatesLabel: t("promptEditor.templates"),
  }));
  const promptList = createPromptList({
    menu,
    sources,
    fill: session.fillTemplate,
    onChange: setListed,
  });
  onCleanup(promptList.dispose);
  createEffect(sources, promptList.follow);
  const triggers = createMemo(() =>
    promptTriggers({
      ...sources(),
      offers: promptList.offers,
      loadEmoji: merged.emoji ? loadEmoji : undefined,
    }),
  );
  createEffect(
    () => merged.templates !== undefined,
    (offered) => {
      if (offered) session.loadTemplates();
    },
  );
  createEffect(
    () => Boolean(merged.formatting),
    (formatting) => {
      if (formatting) session.loadPaste();
    },
  );

  const sendOptions = (): readonly PromptSendOption[] => merged.sendOptions;
  const improvementText = (shown: ImprovementStage) =>
    (shown.status === "running" && shown.text) || t(improvementMessages[shown.status]);
  const improving = () => stage()?.status === "running";

  const canSend = createMemo(() => canSendPrompt(merged, isPromptEmpty(value())));
  const queueing = () =>
    merged.streaming &&
    promptWay(merged) !== undefined &&
    (merged.attachments.length > 0 || !isPromptEmpty(value()));

  const [barOpen, setBarOpen] = createSignal(untrack(() => merged.formatting === "open"));
  const [Bar, setBar] = createSignal<Component<FormattingBarProps>>();
  const barId = createUniqueId();
  onSettled(session.watchSelection);
  createEffect(barOpen, (open) => {
    if (open)
      void import("./formatting-bar.tsx").then(({ FormattingBar }) => setBar(() => FormattingBar));
  });

  const [wrapped, setWrapped] = createSignal(untrack(() => startsWrapped(value())));
  const [cramped, setCramped] = createSignal(false);
  const compact = () => merged.layout === "compact";
  createEffect(blank, (empty) => {
    if (empty) setWrapped(false);
  });
  createEffect(compact, (wanted) =>
    wanted
      ? watchPromptRow({
          box,
          controls,
          field: form.querySelector<HTMLElement>(".culmen-prompt-editor__field")!,
          isBlank: () => untrack(blank),
          isWrapped: () => untrack(wrapped),
          onCramped: setCramped,
          onWrapped: () => setWrapped(true),
        })
      : undefined,
  );

  const [ownTools, setOwnTools] = createSignal<readonly string[]>();
  const activeTools = () => merged.activeTools ?? ownTools() ?? merged.defaultActiveTools ?? [];
  const [ownModel, setOwnModel] = createSignal<string>();
  const chosenModel = () => offeredChoice(merged.models, merged.model ?? ownModel());
  const [ownEffort, setOwnEffort] = createSignal<string>();
  const chosenEffort = () => offeredChoice(merged.efforts, merged.effort ?? ownEffort());
  const toggleTool = (id: string, on: boolean, event?: Event) => {
    const others = activeTools().filter((each) => each !== id);
    const ids = on ? [...others, id] : others;
    const details = changeFrom("item-press", event);
    merged.onActiveToolsChange?.(ids, details);
    if (!details.canceled) setOwnTools(ids);
  };

  createEffect(
    () => Boolean(merged.emoji),
    (capturing) => {
      if (!capturing) return;
      form.addEventListener("keydown", session.onKeyDownCapture, true);
      return () => form.removeEventListener("keydown", session.onKeyDownCapture, true);
    },
  );

  createEffect(
    () => merged.complete !== undefined && ([merged.completionDelay] as const),
    (options) => (options ? session.watchCompletion(options[0]) : undefined),
  );

  createEffect(() => merged.attachments.length, session.countAttachments);

  return (
    <form
      ref={form}
      class={["culmen-prompt-input culmen-prompt-editor", merged.class]}
      data-layout={merged.layout}
      data-multiline={compact() && (wrapped() || cramped()) ? "" : undefined}
      data-dragging={dragging() ? "" : undefined}
      data-streaming={merged.streaming ? "" : undefined}
      onKeyDown={session.onKeyDown}
      onSubmit={session.onSubmit}
      onCompositionStart={improvement.end}
      onDragOver={session.onDragOver}
      onDragLeave={session.onDragLeave}
      onDrop={session.onDrop}
      onPaste={session.onPaste}
    >
      <Show when={suggesting()}>
        <Suggestions
          class="culmen-prompt-editor__suggestions"
          aria-label={t("promptEditor.suggestions")}
          items={merged.suggestions!}
          onSelect={session.suggest}
        />
      </Show>
      <Show when={merged.onQueue !== undefined || merged.queue.length > 0}>
        <QueuedPrompts
          disabled={merged.disabled}
          queue={merged.queue}
          onRemove={
            merged.onRemoveQueued &&
            ((id, details) => {
              merged.onRemoveQueued?.(id, details);
              controller.focus();
            })
          }
          onEdit={merged.onEditQueued && session.editQueued}
          onSend={
            merged.onSendQueued &&
            ((id) => {
              merged.onSendQueued?.(id);
              controller.focus();
            })
          }
          onOrderChange={
            merged.onQueueOrderChange &&
            ((order, event) => {
              const details = changeFrom("item-press", event);
              merged.onQueueOrderChange?.(order, details);
              return !details.canceled;
            })
          }
        />
      </Show>
      <div ref={box} class="culmen-prompt-editor__box">
        <Show when={merged.formatting && barOpen() && Bar()} keyed>
          {(FormattingBar) => (
            <FormattingBar
              id={barId}
              disabled={merged.disabled}
              onFormat={(wanted) => void session.format(wanted)}
            />
          )}
        </Show>
        <Show when={stage()}>
          {(shown) => (
            <div class="culmen-prompt-editor__improvement" data-status={shown().status}>
              <span class="culmen-prompt-editor__improvement-text">{improvementText(shown())}</span>
              <Show when={beforeImprovement(shown())}>
                {(before) => (
                  <Button
                    class="culmen-prompt-editor__undo-improve"
                    variant="ghost"
                    size="sm"
                    startIcon={undoIcon}
                    disabled={merged.disabled}
                    onClick={() => session.undoImprovement(before())}
                  >
                    {t("promptEditor.undoImprove")}
                  </Button>
                )}
              </Show>
            </div>
          )}
        </Show>
        <Show when={merged.attachments.length > 0}>
          <Attachments
            class="culmen-prompt-input__attachments"
            attachments={merged.attachments}
            disabled={merged.disabled}
            removeLabel={merged.removeFileLabel}
            showText={session.showPaste}
            onRemove={merged.onRemoveAttachment && session.removeAttachment}
          />
        </Show>
        <TokenInput
          controller={controller}
          value={value() as TokenInputValue}
          disabled={merged.disabled}
          submitShortcut={merged.submitShortcut}
          getTokenDescription={(token) => describePromptToken(token, t)}
          onValueChange={session.onChange}
          onSubmit={(_value, { event }) => session.onEnter(event)}
        >
          <TokenInputEditor
            writingsuggestions={merged.complete ? "false" : undefined}
            enterkeyhint={merged.submitShortcut === "enter" ? "send" : "enter"}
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
                {session.completionLabel(text())}
              </span>
            )}
          </Show>
          <TriggerMenu
            controller={menu}
            triggers={triggers()}
            pendingAnnouncement={t("promptEditor.loading")}
            {...(listed().isLoading ? { status: "loading" } : {})}
            onQueryChange={promptList.follow}
            onOpenChange={(open, details) => {
              promptList.onOpenChange(open, details);
              if (open && !details.canceled) setTrigger(details.trigger);
            }}
            onSelect={promptList.select}
          >
            <TriggerMenuContent class="culmen-prompt-editor__menu" side="top">
              <TriggerMenuList
                aria-label={t(promptListName(trigger(), merged.commands !== undefined))}
              >
                {(state) => (
                  <Entries
                    entries={
                      hasPromptList(trigger(), merged)
                        ? listed().entries
                        : (state.items as PromptListEntry[])
                    }
                    emoji={trigger() === ":"}
                  />
                )}
              </TriggerMenuList>
            </TriggerMenuContent>
            <TriggerMenuStatus
              class="culmen-prompt-editor__status"
              ref={createSpeaker(() => ({ level: "quiet" }))}
            >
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
        <div ref={controls} class="culmen-prompt-input__actions">
          <Show when={merged.onAttach}>
            <input
              ref={picker}
              class="culmen-prompt-input__picker"
              type="file"
              multiple
              accept={merged.accept}
              tabindex="-1"
              aria-hidden="true"
              onChange={(event) => session.attachFrom(event.currentTarget)}
            />
            <Show when={merged.tools.length === 0}>
              <IconButton
                class="culmen-prompt-input__attach"
                icon={attachIcon}
                aria-label={merged.attachLabel ?? t("promptInput.attach")}
                disabled={merged.disabled}
                onClick={() => picker.click()}
              />
            </Show>
          </Show>
          <Show when={merged.tools.length > 0}>
            <AddMenu
              tools={merged.tools}
              active={activeTools()}
              attachLabel={merged.attachLabel ?? t("promptInput.attach")}
              onAttach={merged.onAttach && (() => picker.click())}
              onToggle={toggleTool}
              disabled={merged.disabled}
            />
            <For
              each={merged.tools.filter((tool) => activeTools().includes(tool.id))}
              keyed={(tool) => tool.id}
            >
              {(tool) => (
                <Button
                  class="culmen-prompt-editor__tool"
                  variant="ghost"
                  size="sm"
                  {...(tool().icon ? { startIcon: tool().icon! } : {})}
                  endIcon={closeIcon}
                  aria-label={t("promptEditor.turnOff", { tool: tool().label })}
                  disabled={merged.disabled}
                  onClick={(event) => {
                    toggleTool(tool().id, false, event);
                    controller.focus();
                  }}
                >
                  {tool().label}
                </Button>
              )}
            </For>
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
          <Show when={merged.emoji}>
            <EmojiPicker
              class="culmen-prompt-editor__emoji"
              disabled={merged.disabled}
              load={loadEmoji}
              onSelect={session.insertEmoji}
            />
          </Show>
          <Show when={merged.improve}>
            <IconButton
              class="culmen-prompt-editor__improve"
              icon={improving() ? stopIcon : autoFixIcon}
              aria-label={t(improving() ? "promptEditor.stopImproving" : "promptEditor.improve")}
              aria-disabled={improving() || !isPromptEmpty(value()) ? undefined : "true"}
              disabled={merged.disabled}
              onClick={() => session.improve(improving())}
            />
          </Show>
          {merged.start}
          <div class="culmen-prompt-editor__end">
            <Show when={merged.models.length > 0}>
              <ModelPicker
                class="culmen-prompt-editor__model"
                aria-label={merged.modelLabel ?? t("promptInput.model")}
                disabled={merged.disabled}
                models={merged.models}
                value={chosenModel()}
                onValueChange={(model, details) => {
                  if (model === null) return details.cancel();
                  merged.onModelChange?.(model, details);
                  if (!details.canceled) setOwnModel(model);
                }}
              />
            </Show>
            <Show when={merged.efforts.length > 0}>
              <ModelPicker
                class="culmen-prompt-editor__effort"
                aria-label={merged.effortLabel ?? t("promptEditor.effort")}
                disabled={merged.disabled}
                models={merged.efforts}
                value={chosenEffort()}
                onValueChange={(effort, details) => {
                  if (effort === null) return details.cancel();
                  merged.onEffortChange?.(effort, details);
                  if (!details.canceled) setOwnEffort(effort);
                }}
              />
            </Show>
            {merged.end}
            <Show when={merged.dictate || merged.transcribe}>
              <VoiceInput
                class="culmen-prompt-editor__voice"
                disabled={merged.disabled}
                onRecord={merged.dictate ? undefined : session.record}
                onListen={merged.dictate ? session.listen : undefined}
              />
            </Show>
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
            <Show when={queueing() && otherPromptWay(merged)}>
              <ActionMenu
                class="culmen-prompt-editor__send-options"
                icon={chevronDownIcon}
                size="md"
                aria-label={t("promptEditor.whileStreaming")}
                disabled={merged.disabled}
                items={(["queue", "steer"] as const).map((wanted) => ({
                  id: wanted,
                  label: t(promptWayMessages[wanted]),
                  onSelect: () => {
                    send(wanted);
                    controller.focus();
                  },
                }))}
              />
            </Show>
            <Show when={queueing()}>
              <IconButton
                class="culmen-prompt-input__queue-add"
                icon={arrowUpIcon}
                aria-label={t(promptWayMessages[promptWay(merged) ?? "queue"])}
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
              aria-disabled={merged.streaming || canSend() ? undefined : "true"}
              aria-keyshortcuts={
                merged.submitShortcut === "mod+enter" && !merged.streaming
                  ? sendKeys.ariaKeyshortcuts()
                  : undefined
              }
              disabled={merged.disabled}
            />
          </div>
        </div>
        <Show when={dragging()}>
          <div class="culmen-prompt-editor__drop" aria-hidden="true">
            <Icon icon={attachIcon} decorative />
            {t("promptEditor.drop")}
          </div>
        </Show>
      </div>
      <Show when={rejected()} keyed>
        {(list) => (
          <p class="culmen-prompt-input__error" role="status" ref={createNotice()}>
            {describeRejections(list, promptLimits(merged), t, locale())}
          </p>
        )}
      </Show>
    </form>
  );
}

function Entries(props: { entries: readonly PromptListEntry[]; emoji: boolean }) {
  return (
    <For each={props.entries} keyed={promptEntryKey}>
      {(entry) => (
        <Show
          when={"type" in entry() && (entry() as PromptOptionGroup)}
          fallback={<Option option={entry() as PromptOption} emoji={props.emoji} />}
        >
          {(group) => (
            <TriggerMenuGroup class="culmen-prompt-editor__option-group">
              <TriggerMenuGroupLabel class="culmen-prompt-editor__option-group-label">
                {group().label}
              </TriggerMenuGroupLabel>
              <Entries entries={group().items} emoji={false} />
            </TriggerMenuGroup>
          )}
        </Show>
      )}
    </For>
  );
}

function Option(props: { option: PromptOption; emoji: boolean }) {
  return (
    <TriggerMenuItem
      class="culmen-prompt-editor__option"
      value={props.option.value}
      label={props.option.label}
    >
      <Show when={props.emoji}>
        <span class="culmen-prompt-editor__option-emoji" aria-hidden="true">
          {props.option.value}
        </span>
      </Show>
      <span class="culmen-prompt-editor__option-label">{props.option.label}</span>
      <Show when={props.option.description}>
        <span class="culmen-prompt-editor__option-description">{props.option.description}</span>
      </Show>
    </TriggerMenuItem>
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
