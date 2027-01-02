import { isComposingKey } from "../../composing.ts";
import { submitForm, submitOnModEnter } from "../../form-inputs.ts";
import { hasCommandKey } from "../../prompt-keys.ts";
import { insertOf, listCompletions, matchCompletions, wordBefore } from "./completions.ts";
import type {
  CodeCompletion,
  CodeCompletions,
  CodeCompletionSource,
  CodeProblem,
} from "./contract.ts";
import { indentOf, lineBreakAt, replaceText, shiftLines } from "./edit.ts";
import { problemRange } from "./lines.ts";
import type { CodeRun } from "./runs.ts";
import { lineAt, offsetOf, placeList, showCaret } from "./place.ts";

export interface CodeSessionOptions {
  runs: readonly CodeRun[];
  completions: CodeCompletions | undefined;
  complete: CodeCompletionSource | undefined;
  singleLine: boolean;
  tabIndents: boolean;
}

export interface CodeSuggestions {
  items: readonly CodeCompletion[];
  active: number;
  start: number;
}

export type CodeSession = ReturnType<typeof createCodeSession>;

const leavesWord = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "PageUp",
  "PageDown",
]);

const joinLines = (text: string) => text.trim().replaceAll(/\s*[\r\n]\s*/g, " ");

const watchWrites = (control: HTMLTextAreaElement, written: () => void) => {
  const own = Object.getOwnPropertyDescriptor(control, "value");
  const { get, set } =
    own ?? Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!;
  Object.defineProperty(control, "value", {
    configurable: true,
    enumerable: true,
    get: () => get!.call(control) as string,
    set(text: string) {
      const before = control.value;
      set!.call(control, text);
      if (control.value !== before) written();
    },
  });
  return () => {
    if (own) Object.defineProperty(control, "value", own);
    else Reflect.deleteProperty(control, "value");
  };
};

const isTyping = (event: Event) => {
  const { inputType } = event as Partial<InputEvent>;
  return inputType === "insertText" || inputType === "insertCompositionText";
};

export function createCodeSession(options: () => CodeSessionOptions) {
  const listeners = new Set<() => void>();
  let shown: CodeSuggestions | null = null;
  let area: HTMLTextAreaElement | undefined;
  let list: HTMLElement | undefined;
  let request: AbortController | undefined;
  let isWriting = false;
  let isLeaving = false;

  const show = (next: CodeSuggestions | null) => {
    if (next === shown) return;
    shown = next;
    for (const listener of listeners) listener();
  };

  const close = () => {
    request?.abort();
    request = undefined;
    show(null);
  };

  const showCaretSoon = () =>
    requestAnimationFrame(() => {
      if (area) showCaret(area, options().runs);
    });

  const write = (start: number, end: number, text: string) => {
    close();
    isWriting = true;
    try {
      return replaceText(area!, start, end, text);
    } finally {
      isWriting = false;
      showCaretSoon();
    }
  };

  const isInText = (cursor: number) => {
    const { line, column } = lineAt(area!.value, cursor);
    let left = column;
    const run = options().runs.findLast(({ first }) => first <= line);
    for (const { text, kind } of run?.lines[line - run.first]?.parts ?? []) {
      left -= text.length;
      if (left <= 0) return kind === "comment" || kind === "string";
    }
    return false;
  };

  const suggest = (items: readonly CodeCompletion[], word: string, start: number) => {
    const isWhole = items.length === 1 && insertOf(items[0]!) === word;
    if (items.length === 0 || isWhole) close();
    else show({ items, active: 0, start });
  };

  const ask = (isAsked: boolean) => {
    if (!area || area.readOnly || area.disabled) return;
    const { completions, complete } = options();
    const { value: text, selectionStart: cursor, selectionEnd } = area;
    const word = wordBefore(text, cursor);
    const isWanted = complete ? /\S$/.test(text.slice(0, cursor)) : word !== "";
    if (cursor !== selectionEnd) return close();
    if (!isAsked && (!isWanted || /^\p{N}/u.test(word) || isInText(cursor))) return close();
    const start = cursor - word.length;
    request?.abort();
    if (!complete) return suggest(matchCompletions(completions ?? [], word), word, start);
    if (shown?.start !== start) show(null);
    const asked = new AbortController();
    request = asked;
    const answer = (found: CodeCompletions) => {
      if (!asked.signal.aborted) suggest(listCompletions(found), word, start);
    };
    try {
      const found = complete({ text, cursor, word }, { signal: asked.signal });
      if (found instanceof Promise) found.then(answer, () => answer([]));
      else answer(found);
    } catch {
      answer([]);
    }
  };

  const choose = (completion: CodeCompletion) => {
    const { value, selectionStart: cursor } = area!;
    const start = cursor - wordBefore(value, cursor).length;
    const insert = insertOf(completion);
    const isCall = insert.endsWith("()");
    const text = isCall && value[cursor] === "(" ? insert.slice(0, -2) : insert;
    close();
    if (!write(start, cursor, text) || !isCall) return;
    const inside = start + insert.length - 1;
    if (area!.value.slice(start).startsWith(insert.slice(0, -1)))
      area!.setSelectionRange(inside, inside);
  };

  const move = (step: number) => {
    if (!shown) return;
    const { items, active, start } = shown;
    show({ items, start, active: (active + step + items.length) % items.length });
    requestAnimationFrame(() =>
      list?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" }),
    );
  };

  const pick = (event: KeyboardEvent) => {
    if (!shown || event.ctrlKey || event.metaKey || event.altKey) return false;
    const { items, active } = shown;
    const { value, selectionStart } = area!;
    if (event.key === "ArrowDown") move(1);
    else if (event.key === "ArrowUp") move(-1);
    else if (event.key === "Escape") close();
    else if ((event.key === "Enter" || event.key === "Tab") && !event.shiftKey) {
      if (insertOf(items[active]!) === wordBefore(value, selectionStart)) {
        close();
        return false;
      }
      choose(items[active]!);
    } else return false;
    return true;
  };

  const breakLine = () => {
    const { value, selectionStart, selectionEnd } = area!;
    const { before, after } = lineBreakAt(value, selectionStart, selectionEnd);
    if (before === "\n") return false;
    write(selectionStart, selectionEnd, before + after);
    if (after) {
      const cursor = area!.selectionStart - after.length;
      area!.setSelectionRange(cursor, cursor);
    }
    return true;
  };

  const shift = (isOut: boolean) => {
    const { value, selectionStart, selectionEnd } = area!;
    const { from, to, text, start, end } = shiftLines(value, selectionStart, selectionEnd, isOut);
    if (value.slice(from, to) === text) return;
    write(from, to, text);
    if (area!.value.slice(from, from + text.length) === text) area!.setSelectionRange(start, end);
  };

  const run = (event: KeyboardEvent): boolean => {
    const { singleLine, tabIndents } = options();
    const { key, shiftKey, altKey, ctrlKey, metaKey } = event;
    const wasLeaving = isLeaving;
    if (key !== "Shift") isLeaving = key === "Escape";
    if ((key === " " && ctrlKey) || (key === "ArrowDown" && altKey)) {
      ask(true);
      return true;
    }
    if (hasCommandKey(event) && !altKey && !singleLine && (key === "[" || key === "]")) {
      shift(key === "[");
      return true;
    }
    if (ctrlKey || metaKey || altKey) return false;
    if (key === "Escape") return tabIndents && !singleLine && !wasLeaving;
    if (key === "Enter" && singleLine) {
      if (!event.repeat) submitForm(area!.form);
      return true;
    }
    if (key === "Enter") return !shiftKey && breakLine();
    if (key !== "Tab" || !tabIndents || singleLine || wasLeaving) return false;
    const { value, selectionStart, selectionEnd } = area!;
    const isBlock = value.slice(selectionStart, selectionEnd).includes("\n");
    const isInIndent = /(?:^|\n)[\t ]*$/.test(value.slice(0, selectionStart));
    if (shiftKey || isBlock || isInIndent) shift(shiftKey);
    else write(selectionStart, selectionEnd, indentOf(value));
    return true;
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    read: () => shown,
    close,
    choose,
    attach(control: HTMLTextAreaElement, follow: () => void) {
      area = control;
      const stop = new AbortController();
      control.addEventListener(
        "beforeinput",
        (event) => {
          if (!options().singleLine || isWriting) return;
          if (event.inputType === "insertLineBreak") return event.preventDefault();
          if (!/[\r\n]/.test(event.data ?? "")) return;
          event.preventDefault();
          write(control.selectionStart, control.selectionEnd, joinLines(event.data!));
        },
        { signal: stop.signal },
      );
      control.addEventListener(
        "paste",
        (event) => {
          const text = event.clipboardData?.getData("text/plain") ?? "";
          if (!options().singleLine || !/[\r\n]/.test(text)) return;
          event.preventDefault();
          write(control.selectionStart, control.selectionEnd, joinLines(text));
        },
        { signal: stop.signal },
      );
      const unwatch = watchWrites(control, () =>
        queueMicrotask(() => {
          if (!area) return;
          close();
          follow();
        }),
      );
      return () => {
        stop.abort();
        unwatch();
        close();
        area = undefined;
      };
    },
    typed(event: Event) {
      if (isWriting) return;
      if (!shown && !isTyping(event)) return void request?.abort();
      queueMicrotask(() => ask(false));
    },
    press(event: KeyboardEvent) {
      if (event.defaultPrevented || isComposingKey(event)) return;
      if (!area || area.disabled) return;
      submitOnModEnter(event, area);
      if (event.defaultPrevented) close();
      else if (pick(event) || (!area.readOnly && run(event))) event.preventDefault();
      else if (leavesWord.has(event.key)) close();
    },
    mountList(element: HTMLElement) {
      list = element;
      const place = () => {
        if (!area || !list) return;
        const { value, selectionStart } = area;
        const start = selectionStart - wordBefore(value, selectionStart).length;
        if (!placeList(list, area, options().runs, start)) close();
      };
      const stop = new AbortController();
      const sizes = new ResizeObserver(place);
      element.showPopover();
      place();
      sizes.observe(element);
      const listening = { signal: stop.signal, capture: true, passive: true };
      document.addEventListener(
        "scroll",
        (event) => {
          if (event.target !== element) place();
        },
        listening,
      );
      window.addEventListener("resize", place, listening);
      window.visualViewport?.addEventListener("resize", place, listening);
      return () => {
        stop.abort();
        sizes.disconnect();
        list = undefined;
      };
    },
    goTo(problem: CodeProblem) {
      if (!area) return;
      const line = lineAt(area.value, offsetOf(area.value, problem.line, 0)).line;
      const text = area.value.split("\n")[line]!;
      const { start, end } = problemRange(text, problem);
      const from = offsetOf(area.value, line + 1, 0);
      area.focus({ preventScroll: true });
      area.setSelectionRange(from + start, from + end);
      area.closest(".culmen-code-field")!.scrollIntoView({ block: "nearest" });
      showCaret(area, options().runs);
    },
  };
}
