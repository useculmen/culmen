import {
  keepEqual,
  promptToText,
  type AttachmentRejection,
  type ChangeDetails,
  type Model,
  type PromptEffort,
  type promptEditorMessages,
  type PromptValue,
  type TranslateGroup,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  createPromptList,
  createPromptSession,
  isPromptBlank,
  loadPromptEmoji,
  offeredChoice,
  startsWrapped,
  watchPromptRow,
  type ImprovementStage,
  type PromptListState,
  type PromptSendOption,
  type PromptSessionOptions,
} from "@culmen/core/engines/prompt";
import { createTokenInputController } from "@ui-sdk/react/token-input";
import { createTriggerMenuController } from "@ui-sdk/react/trigger-menu";
import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import type { PromptEditorProps } from "./types.ts";

type Translate = TranslateGroup<typeof promptEditorMessages>;

export type EditorOptions = PromptSessionOptions &
  Pick<
    PromptEditorProps,
    | "value"
    | "mentions"
    | "commands"
    | "templates"
    | "activeTools"
    | "defaultActiveTools"
    | "onActiveToolsChange"
    | "model"
    | "onModelChange"
    | "effort"
    | "onEffortChange"
    | "onQueueOrderChange"
    | "onRemoveQueued"
    | "onSendQueued"
  > & {
    models: readonly Model[];
    efforts: readonly PromptEffort[];
    sendOptions: readonly PromptSendOption[];
    t: Translate;
  };

export interface EditorState {
  draft: PromptValue;
  isHeld: boolean;
  completion: string;
  spoken: string;
  stage: ImprovementStage | undefined;
  rejected: { id: number; list: readonly AttachmentRejection<File>[] } | undefined;
  isDragging: boolean;
  isWrapped: boolean;
  isCramped: boolean;
  tools: readonly string[] | undefined;
  model: string | undefined;
  effort: string | undefined;
  list: PromptListState;
}

const hasToken = (value: PromptValue) => value.some((segment) => typeof segment !== "string");

export function createPromptEditor(first: EditorOptions, defaultValue: PromptValue) {
  const initial = first.value ?? defaultValue;
  const listeners = new Set<() => void>();
  let options = first;
  let form: HTMLFormElement | null = null;
  let followed: PromptValue | undefined;
  let isLocked = false;
  let rejections = 0;
  let state: EditorState = {
    draft: initial,
    isHeld: false,
    completion: "",
    spoken: "",
    stage: undefined,
    rejected: undefined,
    isDragging: false,
    isWrapped: startsWrapped(initial),
    isCramped: false,
    tools: undefined,
    model: undefined,
    effort: undefined,
    list: { entries: [], isLoading: false },
  };
  const set = (part: Partial<EditorState>) => {
    state = { ...state, ...part };
    for (const listener of listeners) listener();
  };
  const value = () => options.value ?? state.draft;
  const controller = createTokenInputController();
  const menu = createTriggerMenuController();
  const settle = (next: PromptValue) => {
    session.improvement.follow(next);
    if (state.isWrapped && isPromptBlank(next)) set({ isWrapped: false });
  };

  const session = createPromptSession({
    controller,
    menu,
    options: () => options,
    value,
    form: () => form!,
    chosen: () => ({
      tools: activeTools(),
      model: offeredChoice(options.models, options.model ?? state.model),
      effort: offeredChoice(options.efforts, options.effort ?? state.effort),
    }),
    t: (key, ...values) => options.t(key, ...values),
    keep: (draft) => {
      set({ draft });
      if (options.value === undefined) settle(draft);
    },
    clear: (sent) => {
      if (options.value !== undefined || state.isHeld) return;
      if (hasToken(sent)) set({ isHeld: true });
      else session.empty();
    },
    onSpoken: (spoken) => set({ spoken }),
    onRejected: (list) => {
      if (list || state.rejected) set({ rejected: list && { id: rejections++, list } });
    },
    onCompletion: (completion) => set({ completion }),
    onStage: (stage) => set({ stage }),
    onDragging: (isDragging) => {
      if (isDragging !== state.isDragging) set({ isDragging });
    },
    draw: flushSync,
    flush: () => flushSync(() => {}),
  });

  const list = createPromptList({
    menu,
    sources: () => ({
      mentions: options.mentions,
      commands: options.commands,
      templates: options.templates,
      templatesLabel: options.t("promptEditor.templates"),
    }),
    fill: session.fillTemplate,
    onChange: (next) => set({ list: next }),
  });

  const field = () => form!.querySelector<HTMLElement>(".culmen-prompt-editor__field")!;
  const activeTools = () => options.activeTools ?? state.tools ?? options.defaultActiveTools ?? [];
  const toggleTool = (id: string, on: boolean, event?: Event) => {
    const others = activeTools().filter((each) => each !== id);
    const tools = on ? [...others, id] : others;
    const details = changeFrom("item-press", event);
    options.onActiveToolsChange?.(tools, details);
    if (!details.canceled) set({ tools });
  };

  return {
    controller,
    menu,
    list,
    session,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    read: () => state,
    update: (next: EditorOptions) => {
      const { mentions, commands, templates } = options;
      options = next;
      if (mentions !== next.mentions || commands !== next.commands || templates !== next.templates)
        list.follow();
    },
    attach: (element: HTMLFormElement) => {
      form = element;
      return () => {
        form = null;
      };
    },
    start: () => {
      session.revive();
      const unwatch = session.watchSelection();
      return () => {
        unwatch();
        session.dispose();
        list.dispose();
        session.improvement.end();
      };
    },
    follow: (given: PromptValue | undefined, locked: boolean) => {
      const next = keepEqual(followed, given ?? state.draft);
      if (next === followed && locked === isLocked) return;
      followed = next;
      isLocked = locked;
      session.follow(next, locked);
      settle(next);
    },
    watchRow: () =>
      watchPromptRow({
        box: form!.querySelector<HTMLElement>(".culmen-prompt-editor__box")!,
        controls: form!.querySelector<HTMLElement>(".culmen-prompt-input__actions")!,
        field: field(),
        isBlank: () => isPromptBlank(value()),
        isWrapped: () => state.isWrapped,
        onCramped: (isCramped) => {
          if (isCramped !== state.isCramped) set({ isCramped });
        },
        onWrapped: () => {
          if (!state.isWrapped) set({ isWrapped: true });
        },
      }),
    loadEmoji: () => loadPromptEmoji(options.emoji),
    openPicker: () =>
      form!.querySelector<HTMLInputElement>(".culmen-prompt-input__picker")!.click(),
    queueNow: () => {
      session.send();
      session.focus();
    },
    sendNow: (way: "queue" | "steer") => {
      session.send(way);
      session.focus();
    },
    sendLater: (id: string) => {
      const option = options.sendOptions.find((each) => each.id === id);
      option?.onSelect(value(), promptToText(value()));
    },
    removeQueued: (id: string, details: ChangeDetails<"remove-press">) => {
      options.onRemoveQueued?.(id, details);
      session.focus();
    },
    sendQueued: (id: string) => {
      options.onSendQueued?.(id);
      session.focus();
    },
    orderQueue: (order: string[], event: Event) => {
      const details = changeFrom("item-press", event);
      options.onQueueOrderChange?.(order, details);
      return !details.canceled;
    },
    toggleTool,
    turnOff: (id: string, event: Event) => {
      toggleTool(id, false, event);
      session.focus();
    },
    chooseModel: (model: string | null, details: ChangeDetails) => {
      if (model === null) return details.cancel();
      options.onModelChange?.(model, details);
      if (!details.canceled) set({ model });
    },
    chooseEffort: (effort: string | null, details: ChangeDetails) => {
      if (effort === null) return details.cancel();
      options.onEffortChange?.(effort, details);
      if (!details.canceled) set({ effort });
    },
  };
}

export type PromptEditorCore = ReturnType<typeof createPromptEditor>;

export const useEditorState = <T>(editor: PromptEditorCore, select: (state: EditorState) => T): T =>
  useSyncExternalStore(
    editor.subscribe,
    () => select(editor.read()),
    () => select(editor.read()),
  );
