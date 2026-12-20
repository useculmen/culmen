import { promptToText, type PromptValue } from "./prompt.ts";

export interface InlineCompletionRequest {
  text: string;
  value: PromptValue;
}

export type InlineCompletionProvider = (
  request: InlineCompletionRequest,
  signal: AbortSignal,
) => Promise<string | undefined>;

export interface InlineCompletionOptions {
  delay?: number;
}

export interface InlineCompletion {
  update: (value: PromptValue, allowed: boolean) => void;
  current: () => string;
  subscribe: (listener: (completion: string) => void) => () => void;
  accept: () => string;
  acceptWord: () => string;
  dismiss: () => void;
  dispose: () => void;
}

const nextWord = (text: string): string => {
  if (typeof Intl.Segmenter !== "function") return /^\s*\S*/.exec(text)![0];
  for (const { segment, index, isWordLike } of new Intl.Segmenter(undefined, {
    granularity: "word",
  }).segment(text))
    if (isWordLike) return text.slice(0, index + segment.length);
  return text;
};

export function createInlineCompletion(
  provider: InlineCompletionProvider,
  { delay = 250 }: InlineCompletionOptions = {},
): InlineCompletion {
  const listeners = new Set<(completion: string) => void>();
  let completion = "";
  let base = "";
  let latest = "";
  let quiet: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let request: AbortController | undefined;

  const show = (next: string) => {
    if (next === completion) return;
    completion = next;
    for (const listener of listeners) listener(next);
  };

  const stop = () => {
    clearTimeout(timer);
    request?.abort();
    request = undefined;
  };

  const ask = (value: PromptValue, text: string) => {
    const controller = new AbortController();
    request = controller;
    new Promise<string | undefined>((resolve) =>
      resolve(provider({ text, value }, controller.signal)),
    ).then(
      (result) => {
        if (controller.signal.aborted || text !== latest || !result?.trim()) return;
        base = text;
        show(result);
      },
      () => {},
    );
  };

  return {
    update(value, allowed) {
      const text = promptToText(value);
      const typed = text.slice(base.length);
      latest = text;
      if (text !== quiet) quiet = undefined;
      stop();
      if (
        allowed &&
        text.startsWith(base) &&
        completion.length > typed.length &&
        completion.startsWith(typed)
      ) {
        base = text;
        return show(completion.slice(typed.length));
      }
      show("");
      if (allowed && quiet === undefined && text.trim() !== "")
        timer = setTimeout(ask, delay, value, text);
    },
    current: () => completion,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    accept() {
      const accepted = completion;
      quiet = base + accepted;
      show("");
      return accepted;
    },
    acceptWord() {
      const word = nextWord(completion);
      if (word === completion) quiet = base + word;
      base += word;
      show(completion.slice(word.length));
      return word;
    },
    dismiss() {
      stop();
      quiet = latest;
      show("");
    },
    dispose() {
      stop();
      listeners.clear();
      completion = "";
    },
  };
}
