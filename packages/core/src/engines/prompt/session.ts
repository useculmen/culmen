import { isComposingKey } from "../../composing.ts";
import { createInputHistory } from "@ui-sdk/core";
import {
  fromText,
  type TokenInputController,
  type TokenInputValue,
  type TokenInputValueChangeDetails,
} from "@ui-sdk/core/token-input";
import type { TriggerMenuController } from "@ui-sdk/core/trigger-menu";
import {
  checkAttachments,
  pastePolicy,
  type Attachment,
  type AttachmentLimits,
  type AttachmentRejection,
} from "../../attachments.ts";
import { createChange, type ChangeDetails } from "../../change.ts";
import { changeFrom } from "../../controls.ts";
import { spaceDictation } from "../../dictation.ts";
import type { Emoji } from "../../emoji-picker.ts";
import { letterOf } from "../../letter-key.ts";
import type { promptEditorMessages } from "../../messages/prompt-editor.ts";
import type { promptInputMessages } from "../../messages/prompt-input.ts";
import type { PromptFormat, PromptRange } from "../../prompt-format.ts";
import { hasCommandKey } from "../../prompt-keys.ts";
import { selectPlaces } from "../../prompt-place.ts";
import {
  canSubmitPrompt,
  flatPrompt,
  isPromptEmpty,
  promptBlanks,
  promptLength,
  promptToText,
  slicePrompt,
  type PromptChoices,
  type PromptValue,
  type QueuedPrompt,
} from "../../prompt.ts";
import type { TranslateGroup } from "../../translate.ts";
import type { BlankCount } from "../prompt-templates/index.ts";
import { createImprovement, improvementMessages, type ImprovementStage } from "./improvement.ts";
import type { FillTemplate } from "./list.ts";
import type { PromptEditorChangeReason, PromptSessionOptions } from "./types.ts";

type Translate = TranslateGroup<typeof promptEditorMessages>;

export interface PromptSessionHost {
  controller: TokenInputController;
  menu: TriggerMenuController;
  options: () => PromptSessionOptions;
  value: () => PromptValue;
  form: () => HTMLFormElement;
  chosen: () => {
    tools: readonly string[];
    model: string | undefined;
    effort: string | undefined;
  };
  t: Translate;
  keep: (value: PromptValue) => void;
  clear?: (sent: PromptValue) => void;
  onSpoken: (text: string) => void;
  onRejected: (rejected: readonly AttachmentRejection<File>[] | undefined) => void;
  onCompletion: (text: string) => void;
  onStage: (stage: ImprovementStage | undefined) => void;
  onDragging: (isDragging: boolean) => void;
  draw: <T>(edit: () => T) => T;
  flush: () => void;
}

const loadTemplates = () => import("../prompt-templates/index.ts");

const longerThanARow = 80;

const keyFormats: Readonly<Record<string, PromptFormat>> = { b: "bold", i: "italic", e: "code" };

const formatted =
  /<(?:b|strong|i|em|s|del|strike|code|pre|a|ul|ol|blockquote|h[1-6]|table)[\s>]|font-weight:\s*(?:bold|[6-9]00)|font-style:\s*italic|line-through/i;

export const isPromptBlank = (value: PromptValue): boolean =>
  value.every((segment) => segment === "");

export const startsWrapped = (value: PromptValue): boolean =>
  promptLength(value) > longerThanARow ||
  value.some((segment) => typeof segment === "string" && segment.includes("\n"));

export const promptLimits = ({
  accept,
  maxFiles,
  maxFileSize,
}: Pick<PromptSessionOptions, "accept" | "maxFiles" | "maxFileSize">): AttachmentLimits => ({
  accept,
  maxFileSize,
  maxFiles,
});

type SendingOptions = Pick<
  PromptSessionOptions,
  "attachments" | "disabled" | "onQueue" | "onSteer" | "streaming" | "whileStreaming"
>;

export const promptWay = ({
  onQueue,
  onSteer,
  whileStreaming,
}: Pick<SendingOptions, "onQueue" | "onSteer" | "whileStreaming">):
  | "queue"
  | "steer"
  | undefined => {
  if (onQueue && onSteer) return whileStreaming;
  return onQueue ? "queue" : onSteer ? "steer" : undefined;
};

export const otherPromptWay = (
  options: Pick<SendingOptions, "onQueue" | "onSteer" | "whileStreaming">,
): "queue" | "steer" | undefined =>
  options.onQueue && options.onSteer
    ? promptWay(options) === "queue"
      ? "steer"
      : "queue"
    : undefined;

export const promptWayMessages = {
  queue: "promptInput.addToQueue",
  steer: "promptEditor.steer",
} as const satisfies Record<
  "queue" | "steer",
  keyof typeof promptInputMessages | keyof typeof promptEditorMessages
>;

export const offeredChoice = (
  offered: readonly { value: string }[],
  wanted: string | undefined,
): string | undefined =>
  [wanted, offered[0]?.value].find((choice) => offered.some(({ value }) => value === choice));

export const canSendPrompt = (options: SendingOptions, empty: boolean): boolean =>
  canSubmitPrompt({
    empty,
    attachments: options.attachments,
    streaming: options.streaming && promptWay(options) === undefined,
    disabled: options.disabled,
  });

export function createPromptSession({
  controller,
  menu,
  options,
  value,
  form,
  chosen,
  t,
  keep,
  clear,
  onSpoken,
  onRejected,
  onCompletion,
  onStage,
  onDragging,
  draw,
  flush,
}: PromptSessionHost) {
  let latest: PromptValue = [];
  let isLocked = false;
  let isRefused = false;
  let isQuiet = false;
  let isRemoved = false;
  let refocuses = false;
  let passed: PromptValue | undefined;
  let selected: PromptRange | undefined;
  let moved: PromptRange | undefined;
  let cause: PromptEditorChangeReason | undefined;
  let recalled: PromptValue | undefined;
  let completion = "";
  let blanks: BlankCount | undefined;
  let layer: { sync: () => void } | undefined;
  let listening: AbortController | undefined;
  let toMarkdown: ((html: string) => string) | undefined;
  const pastes = new Map<string, { text: string; size: number }>();

  const isAttachable = () => options().onAttach !== undefined && !options().disabled;

  const canSend = () => canSendPrompt(options(), isPromptEmpty(value()));

  const report = (next: PromptValue, details: ChangeDetails<PromptEditorChangeReason>) => {
    options().onValueChange?.(next, details);
    isRefused = details.canceled;
    if (!details.canceled) keep(next);
    return !details.canceled;
  };

  const write = (reason: PromptEditorChangeReason, edit: () => void) => {
    cause = reason;
    draw(edit);
    cause = undefined;
  };

  const setValue = (reason: PromptEditorChangeReason, next: PromptValue) => {
    isRefused = false;
    write(reason, () => controller.setValue(next as TokenInputValue));
    return !isRefused;
  };

  const place = () => {
    const length = promptLength(latest);
    const end = { start: length, end: length };
    const range = moved ?? controller.editor.selection() ?? selected ?? end;
    return { start: Math.min(range.start, length), end: Math.min(range.end, length) };
  };

  const insert = (
    reason: PromptEditorChangeReason,
    content: string | TokenInputValue,
    at: PromptRange,
  ) => {
    isRefused = false;
    write(reason, () => controller.insert(content, { at }));
    if (isRefused) return false;
    const end = at.start + promptLength(typeof content === "string" ? [content] : content);
    selected = { start: end, end };
    return true;
  };

  const attach = (added: Iterable<File>) => {
    const { attachments, onAttach, onReject } = options();
    const checked = checkAttachments([...added], attachments.length, promptLimits(options()));
    if (checked.accepted.length > 0) onAttach?.(checked.accepted);
    onRejected(checked.rejected.length > 0 ? checked.rejected : undefined);
    if (checked.rejected.length > 0) onReject?.(checked.rejected);
    return checked.accepted.length > 0;
  };

  const attachPaste = (text: string) => {
    const isTaken = (name: string) =>
      pastes.has(name) || options().attachments.some((attachment) => attachment.name === name);
    let name = t("promptEditor.pastedFile");
    for (let number = 2; isTaken(name); number += 1)
      name = t("promptEditor.nextPastedFile", { number });
    const file = new File([text], name, { type: "text/plain" });
    pastes.set(name, { text, size: file.size });
    if (!attach([file])) return void pastes.delete(name);
    onSpoken("");
    flush();
    onSpoken(t("promptEditor.pastedAsFile", { name }));
  };

  const pasteFormatted = (pasted: DataTransfer | null | undefined) => {
    const html = pasted?.getData("text/html") ?? "";
    if (!options().formatting || !toMarkdown || !formatted.test(html)) return false;
    if (pasted!.getData("text/plain").includes("[@")) return false;
    const markdown = toMarkdown(html);
    if (markdown === "") return false;
    const at = place();
    queueMicrotask(() => insert("paste", markdown, at));
    return true;
  };

  const quietly = (edit: () => void) => {
    isQuiet = true;
    passed = undefined;
    edit();
    isQuiet = false;
    return passed;
  };

  const restoreCaret = () => {
    const field = controller.editor.element;
    if (!moved || !field || document.activeElement !== field) return;
    flush();
    if (moved && !field.matches(":active")) selectPlaces(field, moved);
    moved = undefined;
  };

  const followCaret = (next: PromptValue) => {
    const before = flatPrompt(latest);
    const after = flatPrompt(next);
    if (after === before) return;
    const isFocused = controller.editor.selection() !== null;
    const isMoved = after.endsWith(before) && (isFocused || !isPromptEmpty(latest));
    const { start, end } = place();
    const added = after.length - before.length;
    moved = isMoved ? { start: start + added, end: end + added } : undefined;
    if (moved) queueMicrotask(restoreCaret);
  };

  const fillTemplate: FillTemplate = ({ label, text }, details) => {
    const before = promptToText(latest);
    isRefused = false;
    draw(() => details.insert(text));
    if (isRefused) return;
    if (promptBlanks([text]).length === 0)
      return onSpoken(t("promptEditor.completionInserted", { text: label }));
    const filled = flatPrompt(latest);
    void loadTemplates().then(
      ({ countBlanks, selectBlank }) => {
        if (isRemoved || flatPrompt(latest) !== filled) return;
        flush();
        selectBlank(controller, latest, details.match.start);
        blanks = countBlanks(
          latest,
          (next) => isPromptBlank(next) || promptToText(next) === before,
          (count) =>
            onSpoken(
              count === undefined
                ? ""
                : count === 0
                  ? t("promptEditor.noBlanksLeft")
                  : t("promptEditor.blanksLeft", { count }),
            ),
        );
      },
      () => {},
    );
  };

  const follow = (next: PromptValue, locked: boolean) => {
    if (next !== latest) followCaret(next);
    if (isPromptEmpty(next) && !isPromptEmpty(latest)) listening?.abort();
    latest = next;
    isLocked = locked;
    blanks?.follow(next);
    layer?.sync();
  };

  const improvement = createImprovement({
    value,
    improver: () => options().improve,
    write: (next) => {
      if (options().disabled) return false;
      const isWritten = setValue("improve", next);
      const end = promptLength(next);
      if (isWritten) selected = { start: end, end };
      return isWritten;
    },
    onStage,
    onStatus: (status) => onSpoken(status ? t(improvementMessages[status]) : ""),
  });

  const history = createInputHistory<PromptValue>({
    entries: () => options().history,
    read: () => latest,
    write: (entry) => write("history", () => controller.setValue(entry as TokenInputValue)),
    atEdge: (direction) => {
      const range = controller.editor.selection();
      if (!range || range.start !== range.end || completion) return false;
      const length = promptLength(latest);
      return (
        latest === recalled || Math.min(range.end, length) === (direction === "up" ? 0 : length)
      );
    },
  });

  const choices = (): PromptChoices => {
    const { attachments, tools } = options();
    const { tools: active, model, effort } = chosen();
    return {
      attachments,
      tools: active.filter((id) => tools.some((tool) => tool.id === id)),
      ...(model === undefined ? {} : { model }),
      ...(effort === undefined ? {} : { effort }),
    };
  };

  const send = (wanted = promptWay(options())) => {
    if (!canSend()) return;
    const current = value();
    const { streaming, onSubmit, onSteer, onQueue } = options();
    const submit = !streaming ? onSubmit : wanted === "steer" ? onSteer : onQueue;
    submit?.(current, promptToText(current), choices());
    improvement.end();
    listening?.abort();
    onRejected(undefined);
    history.reset();
    pastes.clear();
    if (report([], changeFrom("submit"))) clear?.(current);
  };

  const format = async (wanted: PromptFormat) => {
    const { applyFormat } = await import("../prompt-format/index.ts");
    applyFormat(controller, latest, place(), wanted, (edit) => {
      const isDone = draw(edit);
      if (isDone) flush();
      return isDone;
    });
  };

  const formatByKey = (event: KeyboardEvent) => {
    if (!options().formatting || options().disabled || event.shiftKey || event.altKey) return;
    if (isComposingKey(event) || !hasCommandKey(event)) return;
    const wanted = keyFormats[letterOf(event)];
    if (!wanted) return;
    event.preventDefault();
    void format(wanted);
  };

  const editQueued = (prompt: QueuedPrompt) => {
    controller.focus();
    if (setValue("queue", [...(prompt.value ?? [prompt.text])]))
      options().onEditQueued?.(prompt.id);
  };

  const takeBackLast = (event: KeyboardEvent) => {
    const last = options().queue.at(-1);
    if (event.key !== "ArrowUp" || !options().onEditQueued || !last || !isPromptBlank(value()))
      return false;
    if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || isComposingKey(event))
      return false;
    event.preventDefault();
    editQueued(last);
    return true;
  };

  const sendByCommandKey = (event: KeyboardEvent) => {
    if (options().submitShortcut === "mod+enter" || event.defaultPrevented) return;
    if (event.key !== "Enter" || event.shiftKey || event.altKey) return;
    if (isComposingKey(event) || !hasCommandKey(event)) return;
    event.preventDefault();
    if (!event.repeat) send(otherPromptWay(options()));
  };

  const sendPastEmoji = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    if (isComposingKey(event)) return;
    if (menu.getMatch()?.trigger !== ":") return;
    const list = controller.editor.element?.getAttribute("aria-controls");
    if (list && document.getElementById(list)?.querySelector("[role=option]")) return;
    const { submitShortcut } = options();
    const isCommand = hasCommandKey(event);
    event.preventDefault();
    event.stopPropagation();
    const wanted = submitShortcut === "enter" && isCommand ? otherPromptWay(options()) : undefined;
    menu.close();
    if (submitShortcut === "mod+enter" && !isCommand)
      write("input-change", () => controller.insert("\n"));
    else if (!event.repeat) send(wanted);
  };

  const label = (text: string) =>
    options().completionLabel?.(text.trim()) ?? t("promptEditor.completion", { text: text.trim() });

  return {
    place,
    send,
    format,
    editQueued,
    canSend,
    improvement,
    completionLabel: label,
    current: () => latest,
    focus: () => controller.focus(),
    dispose: () => {
      isRemoved = true;
      moved = undefined;
      improvement.dispose();
    },
    revive: () => {
      isRemoved = false;
    },
    follow,
    empty: () => {
      latest = [];
      quietly(() => controller.setValue([]));
      follow([], isLocked);
    },
    removeAttachment: (id: string, details: ChangeDetails<"remove-press">) => {
      refocuses = options().attachments.length === 1;
      options().onRemoveAttachment?.(id, details);
      if (details.canceled) refocuses = false;
    },
    countAttachments: (count: number) => {
      const wanted = refocuses;
      refocuses = false;
      if (count === 0 && wanted) controller.focus();
    },
    onChange: (next: TokenInputValue, details: TokenInputValueChangeDetails) => {
      if (isQuiet) return void (passed = next);
      if (details.reason === "paste" && isAttachable()) {
        const text = pastedFrom(details)?.getData("text/plain") ?? "";
        if (pastePolicy(text, { maxPasteLength: options().maxPasteLength }) === "attachment") {
          details.cancel();
          return attachPaste(text);
        }
      }
      if (details.reason === "paste" && pasteFormatted(pastedFrom(details)))
        return details.cancel();
      onRejected(undefined);
      const { source, event } = details;
      const change = cause ? changeFrom(cause) : createChange(details.reason, { source, event });
      if (!report(next, change)) return details.cancel();
      latest = next;
      moved = undefined;
      blanks?.follow(next);
      if (cause === "history") recalled = next;
    },
    onEnter: (event: Event | undefined) => {
      if (!(event instanceof KeyboardEvent && event.repeat)) send();
    },
    onSubmit: (event: Event) => {
      event.preventDefault();
      if (options().streaming) options().onStop?.();
      else if (canSend()) send();
      else controller.focus();
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (event.target !== controller.editor.element) return;
      formatByKey(event);
      sendByCommandKey(event);
      if (takeBackLast(event)) return;
      history.keydown(event);
    },
    onKeyDownCapture: (event: KeyboardEvent) => {
      if (options().emoji) sendPastEmoji(event);
    },
    onDragOver: (event: DragEvent) => {
      if (!isAttachable() || !event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      onDragging(true);
    },
    onDragLeave: (event: DragEvent) => {
      if (!(event.relatedTarget instanceof Node && form().contains(event.relatedTarget)))
        onDragging(false);
    },
    onDrop: (event: DragEvent) => {
      onDragging(false);
      if (!isAttachable()) return;
      event.preventDefault();
      attach(event.dataTransfer?.files ?? []);
    },
    onPaste: (event: ClipboardEvent) => {
      const pasted = [...(event.clipboardData?.files ?? [])];
      if (isAttachable() && pasted.length > 0) attach(pasted);
    },
    attachFrom: (picker: HTMLInputElement) => {
      attach(picker.files ?? []);
      picker.value = "";
    },
    suggest: (suggestion: string) => {
      controller.focus();
      write("suggestion", () => controller.setValue([suggestion]));
    },
    insertEmoji: ({ character }: Emoji) => {
      const at = place();
      controller.focus();
      write("emoji", () => controller.insert(character, { at }));
    },
    undoImprovement: (before: PromptValue) => {
      controller.focus();
      write("improve", () => controller.setValue(before as TokenInputValue));
    },
    improve: (isImproving: boolean) => {
      if (isImproving) improvement.end();
      else if (isPromptEmpty(value())) controller.focus();
      else void improvement.start();
    },
    showPaste: ({ id, name, size }: Attachment) => {
      const paste = pastes.get(name);
      if (!paste || paste.size !== size || !options().onRemoveAttachment) return undefined;
      return (event: MouseEvent) => {
        const at = place();
        controller.focus();
        if (!insert("paste", fromText(paste.text), at)) return;
        const details = changeFrom("remove-press", event);
        options().onRemoveAttachment?.(id, details);
        if (!details.canceled) pastes.delete(name);
      };
    },
    fillTemplate,
    loadTemplates: () => void loadTemplates().catch(() => {}),
    loadPaste: () =>
      void import("../paste/index.ts").then(
        (engine) => (toMarkdown = engine.htmlToMarkdown),
        () => {},
      ),
    watchSelection: () =>
      controller.editor.subscribe(() => {
        const range = controller.editor.selection();
        if (range && moved) queueMicrotask(restoreCaret);
        else selected = range ?? selected;
      }),
    record: async (sound: Blob, duration: number) => {
      const text = (await options().transcribe!(sound, duration)).trim();
      if (text === "") return;
      const at = place();
      if (form().contains(document.activeElement)) controller.focus();
      insert("dictation", spaceDictation(text, flatPrompt(latest), at), at);
    },
    listen: async (sound: AsyncIterable<Blob>, signal: AbortSignal) => {
      const dictate = options().dictate!;
      const stop = (listening = new AbortController());
      improvement.end();
      const { createLiveText } = await import("../prompt-dictation/index.ts");
      if (signal.aborted || stop.signal.aborted || isRemoved) return;
      const live = createLiveText({
        controller,
        form: form(),
        read: () => latest,
        place,
        insert: (content, at) => insert("dictation", content, at),
        tell: (next) => {
          if (!draw(() => report(next, changeFrom("dictation")))) return false;
          latest = next;
          return true;
        },
        restore: (content, at) =>
          setValue("dictation", [
            ...slicePrompt(latest, 0, at.start),
            ...content,
            ...slicePrompt(latest, at.end, promptLength(latest)),
          ]),
        remember: (range) => (selected = range),
        quietly,
        isRemoved: () => isRemoved,
        flush,
        stop,
      });
      await live.follow((ended) => dictate(sound, ended), signal);
    },
    watchCompletion: (delay: number | undefined) => {
      const root = form();
      const editor = root.querySelector<HTMLElement>(".culmen-prompt-editor__field");
      const box = root.querySelector<HTMLElement>(".culmen-prompt-editor__box");
      if (!editor || !box) return undefined;
      let attached: { sync: () => void; dispose: () => void } | undefined;
      let showing = "";
      let isActive = true;
      void import("../prompt-completion/index.ts").then(({ attachInlineCompletion }) => {
        if (!isActive) return;
        layer = attached = attachInlineCompletion({
          box,
          editor,
          controller,
          menu,
          complete: (request, signal) => options().complete!(request, signal),
          delay,
          value: () => latest,
          disabled: () => isLocked,
          onChange: (text) => {
            if (!text || !showing) onSpoken(text ? label(text) : "");
            showing = text;
            completion = text;
            onCompletion(text);
          },
          onAccept: (text) => {
            write("completion", () => controller.insert(text, { at: "end" }));
            onSpoken(t("promptEditor.completionInserted", { text: text.trim() }));
          },
        });
      });
      return () => {
        isActive = false;
        attached?.dispose();
        layer = undefined;
        completion = "";
        onCompletion("");
        onSpoken("");
      };
    },
  };
}

const pastedFrom = ({ event }: TokenInputValueChangeDetails) =>
  event instanceof ClipboardEvent ? event.clipboardData : undefined;

export type PromptSession = ReturnType<typeof createPromptSession>;
