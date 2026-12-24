import type { Attachment } from "./attachments.ts";

export interface PromptOption {
  value: string;
  label: string;
  description?: string;
}

export interface PromptTrigger {
  char: "/" | "@";
  start: number;
  query: string;
}

export const findPromptTrigger = (text: string, caret: number): PromptTrigger | null => {
  const match = /(^|\s)([/@])([^\s/@]*)$/.exec(text.slice(0, caret));
  if (!match) return null;
  const char = match[2] as "/" | "@";
  const start = match.index + match[1]!.length;
  if (char === "/" && text.slice(0, start).trim() !== "") return null;
  return { char, start, query: match[3]! };
};

export const matchesPromptOption = (
  option: Pick<PromptOption, "value" | "label">,
  query: string,
): boolean => {
  const needle = query.toLowerCase();
  return (
    option.value.toLowerCase().startsWith(needle) ||
    option.label
      .toLowerCase()
      .split(/\s+/)
      .some((word) => word.startsWith(needle))
  );
};

export const filterPromptOptions = (
  options: readonly PromptOption[],
  query: string,
): PromptOption[] => options.filter((option) => matchesPromptOption(option, query));

export const insertPromptOption = (
  text: string,
  caret: number,
  trigger: PromptTrigger,
  value: string,
): { text: string; caret: number } => {
  const inserted = `${trigger.char}${value} `;
  const after = text.slice(caret).replace(/^\S*\s?/, "");
  return {
    text: text.slice(0, trigger.start) + inserted + after,
    caret: trigger.start + inserted.length,
  };
};

export interface PromptToken {
  type: string;
  value: string;
  label: string;
  status?: "pending" | "unresolved";
}

export type PromptValue = readonly (string | PromptToken)[];

const escapeIn = (text: string, special: RegExp) => text.replace(special, (char) => `\\${char}`);

const trailingSlashes = (text: string) => {
  let start = text.length;
  while (start > 0 && text[start - 1] === "\\") start -= 1;
  return text.slice(start);
};

const formatToken = (token: PromptToken) =>
  `[@${escapeIn(token.label, /[\\[\]]/g)}](${token.type}:${escapeIn(token.value, /[\\()]/g)})`;

const escapeText = (text: string, beforeToken: boolean) => {
  const parts = text.split("[@");
  const last = parts.pop()!;
  return (
    parts.map((part) => `${part}${trailingSlashes(part)}\\[@`).join("") +
    last +
    (beforeToken ? trailingSlashes(last) : "")
  );
};

export const promptToText = (value: PromptValue): string =>
  value
    .map((segment, index) =>
      typeof segment === "string"
        ? escapeText(segment, typeof value[index + 1] === "object")
        : formatToken(segment),
    )
    .join("");

export const flatPrompt = (value: PromptValue): string =>
  value.map((segment) => (typeof segment === "string" ? segment : "\uFFFC")).join("");

export const slicePrompt = (value: PromptValue, start: number, end: number): PromptValue => {
  const parts: PromptValue[number][] = [];
  let at = 0;
  for (const segment of value) {
    const length = typeof segment === "string" ? segment.length : 1;
    const from = Math.max(start - at, 0);
    const to = Math.min(end - at, length);
    if (from < to) parts.push(typeof segment === "string" ? segment.slice(from, to) : segment);
    at += length;
  }
  return parts;
};

export const promptLength = (value: PromptValue): number =>
  value.reduce((total, segment) => total + (typeof segment === "string" ? segment.length : 1), 0);

export const isPromptEmpty = (value: PromptValue): boolean =>
  value.every((segment) => typeof segment === "string" && segment.trim() === "");

export interface PromptChoices {
  attachments: readonly Attachment[];
  tools: readonly string[];
  model?: string;
}

export interface QueuedPrompt {
  id: string;
  text: string;
  value?: PromptValue;
}

export const moveQueued = (queue: readonly QueuedPrompt[], id: string, step: 1 | -1): string[] => {
  const order = queue.map((prompt) => prompt.id);
  const from = order.indexOf(id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= order.length) return order;
  return order.with(from, order[to]!).with(to, id);
};

export interface PromptSubmitState {
  empty: boolean;
  attachments: readonly Pick<Attachment, "status">[];
  streaming: boolean;
  disabled: boolean;
}

export const canSubmitPrompt = ({
  empty,
  attachments,
  streaming,
  disabled,
}: PromptSubmitState): boolean =>
  !streaming &&
  !disabled &&
  (!empty || attachments.length > 0) &&
  attachments.every((attachment) => (attachment.status ?? "ready") === "ready");
