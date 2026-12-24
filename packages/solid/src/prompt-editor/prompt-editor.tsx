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
  fromText,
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
  flatPrompt,
  pastePolicy,
  slicePrompt,
  spaceDictation,
  promptLength,
  promptToText,
  searchEmoji,
  type Attachment,
  type AttachmentRejection,
  type EmojiGroup,
  type InlineCompletionProvider,
  type Model,
  type PromptFormat,
  type PromptOption,
  type PromptRange,
  type PromptChoices,
  type PromptValue,
  type QueuedPrompt,
  type SpecProps,
} from "@culmen/core";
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
  type IconSource,
} from "@culmen/icons";
import { Attachments } from "../attachments/attachments.tsx";
import { Suggestions } from "../suggestions/suggestions.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createNotice, createSpeaker } from "../speaker.ts";
import { ActionMenu } from "../menu/action-menu.tsx";
import { QueuedPrompts } from "../prompt-input/queued-prompts.tsx";
import { VoiceInput } from "../voice-input/voice-input.tsx";
import {
  createImprovement,
  type ImprovementStage,
  type PromptImprover,
} from "./create-improvement.ts";
import { AddMenu } from "./add-menu.tsx";
import type { PromptTool } from "./add-list.tsx";
import { Button } from "../button/button.tsx";
import { EmojiPicker } from "../emoji-picker/emoji-picker.tsx";
import { Icon } from "../icon/icon.tsx";
import { ModelPicker } from "../model-picker/model-picker.tsx";
import { controlsWidth, leavesTooLittle, wrapsLine } from "./row-fit.ts";
import type { FormattingBarProps } from "./formatting-bar.tsx";
import type { attachInlineCompletion } from "./inline-completion.ts";
import { changeFrom, hasCommandKey } from "../change.ts";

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
  | "suggestion"
  | "emoji"
  | "queue"
  | "dictation"
  | "improve";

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
const longerThanARow = 80;

const keyFormats: Readonly<Record<string, PromptFormat>> = { b: "bold", i: "italic", e: "code" };

const listNames: Readonly<
  Record<string, "promptEditor.mentions" | "promptEditor.commands" | "promptEditor.emoji">
> = { "@": "promptEditor.mentions", "/": "promptEditor.commands", ":": "promptEditor.emoji" };

const loadEnglish = () => import("@culmen/core/emoji").then(({ englishEmoji }) => englishEmoji);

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

const formatted =
  /<(?:b|strong|i|em|s|del|strike|code|pre|a|ul|ol|blockquote|h[1-6]|table)[\s>]|font-weight:\s*(?:bold|[6-9]00)|font-style:\s*italic|line-through/i;
const improvementWords = {
  running: "promptEditor.improving",
  done: "promptEditor.improved",
  unchanged: "promptEditor.improveUnchanged",
  failed: "promptEditor.improveFailed",
} as const;
const beforeImproving = (stage: ImprovementStage) =>
  stage.status === "done" ? stage.before : undefined;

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
      queue: [],
      sendOptions: [],
      tools: [],
      whileStreaming: "queue",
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
    blank() &&
    merged.attachments.length === 0 &&
    !merged.streaming &&
    !merged.disabled;
  const blank = () => value().every((segment) => segment === "");
  let form!: HTMLFormElement;
  let box!: HTMLDivElement;
  let controls!: HTMLDivElement;
  let picker!: HTMLInputElement;
  let refocus = false;
  let latest: PromptValue = [];
  let locked = false;
  let refused = false;
  let quiet = false;
  let passed: PromptValue | undefined;
  let selected: PromptRange | undefined;
  let cause: PromptEditorChangeReason | undefined;
  let recalled: PromptValue | undefined;
  let layer: { sync: () => void } | undefined;

  const report = (next: PromptValue, details: ChangeDetails<PromptEditorChangeReason>) => {
    merged.onValueChange?.(next, details);
    refused = details.canceled;
    if (!details.canceled) setDraft(next);
    return !details.canceled;
  };

  const write = (reason: PromptEditorChangeReason, edit: () => void) => {
    cause = reason;
    edit();
    cause = undefined;
  };

  const loadEmoji = () => (typeof merged.emoji === "function" ? merged.emoji() : loadEnglish());
  const findEmoji = async (query: string): Promise<PromptOption[]> =>
    searchEmoji(await loadEmoji(), query)
      .filter(({ image }) => image === undefined)
      .slice(0, shown)
      .map(({ character, name }) => ({ value: character, label: name }));

  const triggers = createMemo(() => [
    ...(merged.mentions ? [rule("@", "mention", merged.mentions)] : []),
    ...(merged.commands
      ? [{ ...rule("/", "command", merged.commands), boundary: "line" as const }]
      : []),
    ...(merged.emoji
      ? [
          {
            char: ":",
            items: (query: string) => (query.length < 2 ? [] : findEmoji(query)),
            insert: (item: { value: string }) => item.value,
          },
        ]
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

  const pastes = new Map<string, { text: string; size: number }>();
  const attachPaste = (text: string) => {
    const taken = (name: string) =>
      pastes.has(name) || merged.attachments.some((attachment) => attachment.name === name);
    let name = t("promptEditor.pastedFile");
    for (let number = 2; taken(name); number += 1)
      name = t("promptEditor.nextPastedFile", { number });
    const file = new File([text], name, { type: "text/plain" });
    pastes.set(name, { text, size: file.size });
    if (!attach([file])) return void pastes.delete(name);
    setSpoken("");
    flush();
    setSpoken(t("promptEditor.pastedAsFile", { name }));
  };

  const insert = (
    reason: PromptEditorChangeReason,
    content: string | TokenInputValue,
    at: PromptRange,
  ) => {
    refused = false;
    write(reason, () => controller.insert(content, { at }));
    if (refused) return false;
    const end = at.start + promptLength(typeof content === "string" ? [content] : content);
    selected = { start: end, end };
    return true;
  };
  const showPaste = ({ id, name, size }: Attachment) => {
    const paste = pastes.get(name);
    if (!paste || paste.size !== size || !merged.onRemoveAttachment) return undefined;
    return (event: MouseEvent) => {
      const at = place();
      controller.focus();
      if (!insert("paste", fromText(paste.text), at)) return;
      const details = changeFrom("remove-press", event);
      merged.onRemoveAttachment?.(id, details);
      if (!details.canceled) pastes.delete(name);
    };
  };
  let toMarkdown: ((html: string) => string) | undefined;
  createEffect(
    () => Boolean(merged.formatting),
    (formatting) => {
      if (!formatting) return;
      void import("@culmen/core/engines/paste").then(
        (engine) => (toMarkdown = engine.htmlToMarkdown),
        () => {},
      );
    },
  );
  const pasteFormatted = (pasted: DataTransfer | null | undefined) => {
    const html = pasted?.getData("text/html") ?? "";
    if (!merged.formatting || !toMarkdown || !formatted.test(html)) return false;
    if (pasted!.getData("text/plain").includes("[@")) return false;
    const markdown = toMarkdown(html);
    if (markdown === "") return false;
    const at = place();
    queueMicrotask(() => insert("paste", markdown, at));
    return true;
  };

  const record = async (sound: Blob, duration: number) => {
    const text = (await merged.transcribe!(sound, duration)).trim();
    if (text === "") return;
    const at = place();
    if (form.contains(document.activeElement)) controller.focus();
    insert("dictation", spaceDictation(text, flatPrompt(latest), at), at);
  };

  let listening: AbortController | undefined;
  let removed = false;
  onCleanup(() => (removed = true));
  const listen = async (sound: AsyncIterable<Blob>, signal: AbortSignal) => {
    const dictate = merged.dictate!;
    const stop = (listening = new AbortController());
    improvement.end();
    const { createLiveText } = await import("./live-text.ts");
    if (signal.aborted || stop.signal.aborted || removed) return;
    const live = createLiveText({
      controller,
      form,
      read: () => latest,
      place,
      insert: (content, at) => insert("dictation", content, at),
      tell: (next) => {
        if (!report(next, changeFrom("dictation"))) return false;
        latest = next;
        return true;
      },
      restore: (content, at) => {
        refused = false;
        const next = [
          ...slicePrompt(latest, 0, at.start),
          ...content,
          ...slicePrompt(latest, at.end, promptLength(latest)),
        ];
        write("dictation", () => controller.setValue(next as TokenInputValue));
        return !refused;
      },
      remember: (range) => (selected = range),
      quietly: (edit) => {
        quiet = true;
        passed = undefined;
        edit();
        quiet = false;
        return passed;
      },
      isRemoved: () => removed,
      stop,
    });
    await live.follow((ended) => dictate(sound, ended), signal);
  };

  const improvement = createImprovement({
    value,
    improver: () => merged.improve,
    write: (next) => {
      if (merged.disabled) return false;
      refused = false;
      write("improve", () => controller.setValue(next as TokenInputValue));
      const end = promptLength(next);
      if (!refused) selected = { start: end, end };
      return !refused;
    },
    onStage: (status) => setSpoken(status ? t(improvementWords[status]) : ""),
  });
  const improvementText = (stage: ImprovementStage) =>
    (stage.status === "running" && stage.text) || t(improvementWords[stage.status]);
  const improving = () => improvement.stage()?.status === "running";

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

  const way = () => {
    const wanted = merged.whileStreaming;
    if (merged.onQueue && merged.onSteer) return wanted;
    return merged.onQueue ? "queue" : merged.onSteer ? "steer" : undefined;
  };
  const otherWay = () =>
    merged.onQueue && merged.onSteer ? (way() === "queue" ? "steer" : "queue") : undefined;
  const wayLabel = (wanted: "queue" | "steer") =>
    t(wanted === "queue" ? "promptInput.addToQueue" : "promptEditor.steer");

  const canSend = createMemo(() =>
    canSubmitPrompt({
      empty: isPromptEmpty(value()),
      attachments: merged.attachments,
      streaming: merged.streaming && way() === undefined,
      disabled: merged.disabled,
    }),
  );

  const send = (wanted = way()) => {
    if (!canSend()) return;
    const current = value();
    const submit = !merged.streaming
      ? merged.onSubmit
      : wanted === "steer"
        ? merged.onSteer
        : merged.onQueue;
    const model = chosenModel();
    submit?.(current, promptToText(current), {
      attachments: merged.attachments,
      tools: activeTools().filter((id) => merged.tools.some((tool) => tool.id === id)),
      ...(model === undefined ? {} : { model }),
    });
    improvement.end();
    listening?.abort();
    setRejected(undefined);
    history.reset();
    pastes.clear();
    report([], changeFrom("submit"));
  };

  const sendOptions = (): readonly PromptSendOption[] => merged.sendOptions;
  const queueing = () =>
    merged.streaming &&
    way() !== undefined &&
    (merged.attachments.length > 0 || !isPromptEmpty(value()));

  const [barOpen, setBarOpen] = createSignal(untrack(() => merged.formatting === "open"));
  const [Bar, setBar] = createSignal<Component<FormattingBarProps>>();
  const barId = createUniqueId();
  createEffect(
    () =>
      Boolean(
        merged.formatting ||
        merged.emoji ||
        merged.transcribe ||
        merged.dictate ||
        merged.maxPasteLength !== undefined,
      ),
    (inserting) =>
      inserting
        ? controller.editor.subscribe(() => {
            selected = controller.editor.selection() ?? selected;
          })
        : undefined,
  );
  const place = () => {
    const length = promptLength(latest);
    const range = controller.editor.selection() ?? selected ?? { start: length, end: length };
    return { start: Math.min(range.start, length), end: Math.min(range.end, length) };
  };
  const format = async (wanted: PromptFormat) => {
    const { applyFormat } = await import("./apply-format.ts");
    applyFormat(controller, latest, place(), wanted);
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

  const [wrapped, setWrapped] = createSignal(
    untrack(
      () =>
        promptLength(value()) > longerThanARow ||
        value().some((segment) => typeof segment === "string" && segment.includes("\n")),
    ),
  );
  const [cramped, setCramped] = createSignal(false);
  const compact = () => merged.layout === "compact";
  createEffect(blank, (empty) => {
    if (empty) setWrapped(false);
  });
  createEffect(compact, (wanted) => {
    if (!wanted) return;
    const field = form.querySelector<HTMLElement>(".culmen-prompt-editor__field")!;
    let next = 0;
    const measure = () => {
      setCramped(leavesTooLittle(box, controls));
      if (!untrack(blank) && wrapsLine(field)) setWrapped(true);
    };
    measure();
    const widths = () => `${box.offsetWidth} ${controlsWidth(controls)}`;
    let measured = widths();
    const resize = new ResizeObserver(() => {
      const now = widths();
      if (now === measured && untrack(wrapped)) return;
      measured = now;
      cancelAnimationFrame(next);
      next = requestAnimationFrame(measure);
    });
    const watch = () => {
      for (const element of [box, field, ...controls.children]) resize.observe(element);
    };
    const added = new MutationObserver(watch);
    watch();
    added.observe(controls, { childList: true });
    return () => {
      cancelAnimationFrame(next);
      added.disconnect();
      resize.disconnect();
    };
  });

  const editQueued = (prompt: QueuedPrompt) => {
    controller.focus();
    refused = false;
    write("queue", () => controller.setValue([...(prompt.value ?? [prompt.text])]));
    if (!refused) merged.onEditQueued?.(prompt.id);
  };
  const takeBackLast = (event: KeyboardEvent) => {
    const last = merged.queue.at(-1);
    if (event.key !== "ArrowUp" || !merged.onEditQueued || !last || !blank()) return false;
    if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || event.isComposing)
      return false;
    event.preventDefault();
    editQueued(last);
    return true;
  };

  const [ownTools, setOwnTools] = createSignal<readonly string[]>();
  const activeTools = () => merged.activeTools ?? ownTools() ?? merged.defaultActiveTools ?? [];
  const [ownModel, setOwnModel] = createSignal<string>();
  const isOffered = (model: string | undefined) =>
    merged.models.some(({ value: offered }) => offered === model);
  const chosenModel = () => [merged.model ?? ownModel(), merged.models[0]?.value].find(isOffered);
  const toggleTool = (id: string, on: boolean, event?: Event) => {
    const others = activeTools().filter((each) => each !== id);
    const ids = on ? [...others, id] : others;
    const details = changeFrom("item-press", event);
    merged.onActiveToolsChange?.(ids, details);
    if (!details.canceled) setOwnTools(ids);
  };

  const sendTheOtherWay = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing || !hasCommandKey(event))
      return;
    const other = otherWay();
    if (!merged.streaming || !other || menu.isOpen()) return;
    if (event.target !== controller.editor.element) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) send(other);
  };
  createEffect(
    () => Boolean(merged.onSteer),
    (steering) => {
      if (!steering) return;
      form.addEventListener("keydown", sendTheOtherWay, true);
      return () => form.removeEventListener("keydown", sendTheOtherWay, true);
    },
  );

  const sendPastEmoji = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    if (menu.getMatch()?.trigger !== ":") return;
    const list = controller.editor.element?.getAttribute("aria-controls");
    if (list && document.getElementById(list)?.querySelector("[role=option]")) return;
    event.preventDefault();
    event.stopPropagation();
    const wanted = merged.streaming && hasCommandKey(event) ? otherWay() : undefined;
    menu.close();
    if (!event.repeat) send(wanted);
  };
  createEffect(
    () => Boolean(merged.emoji),
    (emoji) => {
      if (!emoji) return;
      form.addEventListener("keydown", sendPastEmoji, true);
      return () => form.removeEventListener("keydown", sendPastEmoji, true);
    },
  );

  const [dragging, setDragging] = createSignal(false);

  const label = (text: string) =>
    merged.completionLabel?.(text.trim()) ?? t("promptEditor.completion", { text: text.trim() });

  createEffect(
    () => [value(), merged.disabled] as const,
    ([next, disabled]) => {
      if (isPromptEmpty(next) && !isPromptEmpty(latest)) listening?.abort();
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
          box,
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
      data-layout={merged.layout}
      data-multiline={compact() && (wrapped() || cramped()) ? "" : undefined}
      data-dragging={dragging() ? "" : undefined}
      data-streaming={merged.streaming ? "" : undefined}
      onKeyDown={(event) => {
        if (event.target !== controller.editor.element) return;
        formatByKey(event);
        if (takeBackLast(event)) return;
        history.keydown(event);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        if (merged.streaming) merged.onStop?.();
        else if (canSend()) send();
        else controller.focus();
      }}
      onCompositionStart={() => improvement.end()}
      onDragOver={(event) => {
        if (!attachable() || !event.dataTransfer?.types.includes("Files")) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!(event.relatedTarget instanceof Node && form.contains(event.relatedTarget)))
          setDragging(false);
      }}
      onDrop={(event) => {
        setDragging(false);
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
          onEdit={merged.onEditQueued && editQueued}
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
              onFormat={(wanted) => void format(wanted)}
            />
          )}
        </Show>
        <Show when={improvement.stage()}>
          {(stage) => (
            <div class="culmen-prompt-editor__improvement" data-status={stage().status}>
              <span class="culmen-prompt-editor__improvement-text">{improvementText(stage())}</span>
              <Show when={beforeImproving(stage())}>
                {(before) => (
                  <Button
                    class="culmen-prompt-editor__undo-improve"
                    variant="ghost"
                    size="sm"
                    startIcon={undoIcon}
                    disabled={merged.disabled}
                    onClick={() => {
                      const earlier = before() as TokenInputValue;
                      controller.focus();
                      write("improve", () => controller.setValue(earlier));
                    }}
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
            showText={showPaste}
            onRemove={
              merged.onRemoveAttachment &&
              ((id, details) => {
                refocus = merged.attachments.length === 1;
                merged.onRemoveAttachment?.(id, details);
                if (details.canceled) refocus = false;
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
            if (quiet) return void (passed = next);
            if (details.reason === "paste" && attachable()) {
              const text = details.event?.clipboardData?.getData("text/plain") ?? "";
              if (pastePolicy(text, { maxPasteLength: merged.maxPasteLength }) === "attachment") {
                details.cancel();
                return attachPaste(text);
              }
            }
            if (details.reason === "paste" && pasteFormatted(details.event?.clipboardData))
              return details.cancel();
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
                aria-label={t(listNames[trigger() ?? "@"] ?? "promptEditor.mentions")}
              >
                {(state) => (
                  <For each={state.items as PromptOption[]} keyed={(entry) => entry.value}>
                    {(option) => (
                      <TriggerMenuItem
                        class="culmen-prompt-editor__option"
                        value={option().value}
                        label={option().label}
                      >
                        <Show when={trigger() === ":"}>
                          <span class="culmen-prompt-editor__option-emoji" aria-hidden="true">
                            {option().value}
                          </span>
                        </Show>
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
              onChange={(event) => {
                attach(event.currentTarget.files ?? []);
                event.currentTarget.value = "";
              }}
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
              onSelect={({ character }) => {
                const at = place();
                controller.focus();
                write("emoji", () => controller.insert(character, { at }));
              }}
            />
          </Show>
          <Show when={merged.improve}>
            <IconButton
              class="culmen-prompt-editor__improve"
              icon={improving() ? stopIcon : autoFixIcon}
              aria-label={t(improving() ? "promptEditor.stopImproving" : "promptEditor.improve")}
              aria-disabled={improving() || !isPromptEmpty(value()) ? undefined : "true"}
              disabled={merged.disabled}
              onClick={() => {
                if (improving()) improvement.end();
                else if (isPromptEmpty(value())) controller.focus();
                else void improvement.start();
              }}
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
            {merged.end}
            <Show when={merged.dictate || merged.transcribe}>
              <VoiceInput
                class="culmen-prompt-editor__voice"
                disabled={merged.disabled}
                onRecord={merged.dictate ? undefined : record}
                onListen={merged.dictate ? listen : undefined}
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
            <Show when={queueing() && otherWay()}>
              <ActionMenu
                class="culmen-prompt-editor__send-options"
                icon={chevronDownIcon}
                size="md"
                aria-label={t("promptEditor.whileStreaming")}
                disabled={merged.disabled}
                items={(["queue", "steer"] as const).map((wanted) => ({
                  id: wanted,
                  label: wayLabel(wanted),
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
                aria-label={wayLabel(way() ?? "queue")}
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
