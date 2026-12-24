import { followEdit, spaceDictation, wordsAfter, type Dictation } from "../../dictation.ts";
import type { PromptRange } from "../../prompt-format.ts";
import { placeOf } from "../../prompt-place.ts";
import { flatPrompt, promptLength, slicePrompt, type PromptValue } from "../../prompt.ts";
import type { TokenInputController } from "@ui-sdk/core/token-input";

export interface LiveTextOptions {
  controller: TokenInputController;
  form: HTMLFormElement;
  read: () => PromptValue;
  place: () => PromptRange;
  insert: (content: string, at: PromptRange) => boolean;
  tell: (value: PromptValue) => boolean;
  restore: (content: PromptValue, at: PromptRange) => boolean;
  remember: (range: PromptRange) => void;
  quietly: (edit: () => void) => PromptValue | undefined;
  isRemoved: () => boolean;
  flush: () => void;
  stop: AbortController;
}

export interface LiveText {
  follow: (
    dictate: (signal: AbortSignal) => AsyncIterable<string>,
    signal: AbortSignal,
  ) => Promise<void>;
}

const moveCaret = (caret: number, from: PromptRange, to: PromptRange) => {
  if (caret < from.start || (caret === from.start && from.end > from.start)) return caret;
  if (caret >= from.end) return caret + to.end - from.end;
  return Math.min(caret, to.end);
};

export const createLiveText = ({
  controller,
  form,
  read,
  place,
  insert,
  tell,
  restore,
  remember,
  quietly,
  isRemoved,
  flush,
  stop,
}: LiveTextOptions): LiveText => {
  const { editor } = controller;
  let dictation: Dictation = { range: place(), kept: 0 };
  let heard = "";
  let known = flatPrompt(read());
  let content = "";
  let replaced: PromptValue = [];
  let origin: { range: PromptRange; text: string } | undefined;
  let untouched = true;
  let writing = false;
  let emptied = false;
  let unsettled = false;

  const track = () => {
    const now = flatPrompt(read());
    if (now === known) return;
    dictation = followEdit(dictation, heard, known, now);
    if (dictation.range.start === dictation.range.end) {
      content = "";
      emptied = false;
    }
    known = now;
    origin = undefined;
    untouched = false;
  };

  const select = ({ start, end }: PromptRange) => {
    const field = editor.element;
    if (!field) return;
    flush();
    getSelection()?.setBaseAndExtent(...placeOf(field, start), ...placeOf(field, end));
  };

  const accept = (accepted: boolean) => {
    if (!accepted) unsettled = true;
    return accepted;
  };

  const reveal = () => {
    const field = editor.element;
    const caret = field && editor.rectAt(dictation.range.end);
    if (!caret) return;
    const below = caret.y + caret.height - field.getBoundingClientRect().bottom;
    field.scrollTop += Math.max(0, below);
  };

  const moveSelection = (caret: PromptRange | null, from: PromptRange, to: PromptRange) => {
    if (caret)
      select({ start: moveCaret(caret.start, from, to), end: moveCaret(caret.end, from, to) });
    else remember({ start: to.end, end: to.end });
    if (!caret || moveCaret(caret.end, from, to) === to.end) reveal();
  };

  const takeBack = () => {
    if (!origin) return undefined;
    const before = quietly(() => controller.undo());
    if (before && flatPrompt(before) === origin.text) return before;
    if (before) quietly(() => controller.redo());
    origin = undefined;
    untouched = false;
    return undefined;
  };

  const putBack = () => {
    quietly(() => controller.redo());
  };

  const undoAll = () => {
    const before = takeBack();
    if (!before) return false;
    if (accept(tell(before))) return true;
    putBack();
    return false;
  };

  const replace = (next: string) => {
    const from = dictation.range;
    const to = { start: from.start, end: from.start + next.length };
    const caret = editor.selection();
    const base = origin ?? { range: from, text: known };
    const original = base.text.slice(base.range.start, base.range.end) === next;
    const undone = original && origin !== undefined && undoAll();
    if (original && origin && !undone) return;
    if (undone || (original && known.slice(from.start, from.end) === next)) {
      origin = undefined;
    } else {
      const again = takeBack();
      if (!accept(insert(next, again ? base.range : from))) return void (again && putBack());
      origin = again ? base : { range: from, text: known };
    }
    content = next;
    known = flatPrompt(read());
    dictation = { ...dictation, range: to };
    moveSelection(caret, from, to);
  };

  const clear = () => {
    if (content === "" && !emptied) return;
    const caret = editor.selection();
    const { range } = dictation;
    const single = untouched && !emptied && origin !== undefined;
    const undone = single && undoAll();
    if (!undone && ((single && origin) || !accept(restore(replaced, range)))) return;
    const back = { start: range.start, end: range.start + promptLength(replaced) };
    dictation = { ...dictation, range: back };
    known = flatPrompt(read());
    content = "";
    emptied = false;
    origin = undefined;
    moveSelection(caret, range, back);
    if (!caret) remember(back);
  };

  const hear = (text: string) => {
    track();
    const fresh = wordsAfter(text, dictation.kept);
    if (fresh === "") {
      clear();
    } else {
      const { range } = dictation;
      if (content === "" && !emptied) replaced = slicePrompt(read(), range.start, range.end);
      if (known.slice(range.start, range.end).includes("\uFFFC")) {
        if (!accept(insert("", range))) return;
        emptied = true;
        known = flatPrompt(read());
        dictation = { ...dictation, range: { start: range.start, end: range.start } };
      }
      const next = spaceDictation(fresh, known, dictation.range);
      if (next !== content) replace(next);
    }
    heard = text;
  };

  const show = (text: string) => {
    writing = true;
    hear(text);
    writing = false;
  };

  const composed = () =>
    new Promise<void>((resolve) => {
      const done = () => setTimeout(resolve);
      form.addEventListener("compositionend", done, { once: true, signal: stop.signal });
      stop.signal.addEventListener("abort", done, { once: true });
    });

  const collect = async (texts: AsyncIterable<string>) => {
    for await (const text of texts) {
      while (editor.composing() && !stop.signal.aborted) await composed();
      if (stop.signal.aborted) return;
      const caret = editor.selection();
      show(text);
      if (!unsettled) continue;
      unsettled = false;
      await new Promise((resolve) => setTimeout(resolve));
      if (caret && !stop.signal.aborted) select(caret);
    }
  };

  const settle = () => {
    if (!form.contains(document.activeElement) || document.activeElement === editor.element) return;
    track();
    controller.focus();
    select({ start: dictation.range.end, end: dictation.range.end });
  };

  return {
    follow: async (dictate, signal) => {
      const { promise: stopped, resolve } = Promise.withResolvers<void>();
      stop.signal.addEventListener("abort", () => resolve());
      const discard = () => stop.abort();
      signal.addEventListener("abort", discard);
      const unwatch = editor.subscribe(() => {
        if (!writing) track();
      });
      try {
        await Promise.race([collect(dictate(stop.signal)), stopped]);
        if (isRemoved()) return;
        if (signal.aborted) {
          track();
          writing = true;
          clear();
        } else if (!stop.signal.aborted) settle();
      } finally {
        unwatch();
        signal.removeEventListener("abort", discard);
      }
    },
  };
};
