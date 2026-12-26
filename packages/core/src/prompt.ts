import type { Attachment } from "./attachments.ts";

export interface PromptOption {
  value: string;
  label: string;
  description?: string;
}

export interface PromptTemplate extends PromptOption {
  text: string;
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

const unescape = (text: string) => text.replace(/\\([\s\S])/g, "$1");

const closing = (text: string, from: number, close: string, open: string) => {
  for (let at = from; at < text.length; at += 1) {
    const char = text[at];
    if (char === "\\") at += 1;
    else if (char === close) return at;
    else if (char === open) return -1;
  }
  return -1;
};

const tokenType = /\(([^\s:()[\]\\]+):/y;

const readToken = (text: string, open: number) => {
  const labelEnd = closing(text, open + 2, "]", "[");
  if (labelEnd === -1) return null;
  tokenType.lastIndex = labelEnd + 1;
  const type = tokenType.exec(text)?.[1];
  if (type === undefined) return null;
  const from = tokenType.lastIndex;
  const end = closing(text, from, ")", "(");
  if (end === -1) return null;
  const label = unescape(text.slice(open + 2, labelEnd));
  return { token: { type, value: unescape(text.slice(from, end)), label }, end: end + 1 };
};

export const promptFromText = (text: string): PromptValue => {
  const parts: (string | PromptToken)[] = [];
  let plain = "";
  let at = 0;
  for (let open = text.indexOf("[@"); open !== -1; open = text.indexOf("[@", at)) {
    const before = text.slice(at, open);
    const slashes = trailingSlashes(before).length;
    const isEscaped = slashes % 2 === 1;
    const found = isEscaped ? null : readToken(text, open);
    const isRead = isEscaped || found !== null;
    plain += isRead ? before.slice(0, before.length - Math.ceil(slashes / 2)) : before;
    if (found) {
      if (plain !== "") parts.push(plain);
      parts.push(found.token);
      plain = "";
      at = found.end;
    } else {
      plain += "[@";
      at = open + 2;
    }
  }
  plain += text.slice(at);
  return plain === "" ? parts : [...parts, plain];
};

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

export interface PromptBlank {
  name: string;
  start: number;
  end: number;
}

export const promptBlanks = (value: PromptValue): PromptBlank[] =>
  [...flatPrompt(value).matchAll(/\{\{[^\S\n]*([^{}\s\uFFFC][^{}\n\uFFFC]*)\}\}/g)].map(
    ({ 0: text, 1: name, index }) => ({
      name: name!.trimEnd(),
      start: index,
      end: index + text.length,
    }),
  );

export const quotePrompt = (value: PromptValue, text: string): PromptValue => {
  const lines = text.trim().split(/\r\n?|\n/);
  const quote = `${lines.map((line) => (line === "" ? ">" : `> ${line}`)).join("\n")}\n\n`;
  if (isPromptEmpty(value)) return [quote];
  const [first, ...rest] = value;
  return typeof first === "string" ? [quote + first, ...rest] : [quote, ...value];
};

export interface PromptEffort {
  value: string;
  label: string;
  description?: string;
}

export interface PromptChoices {
  attachments: readonly Attachment[];
  tools: readonly string[];
  model?: string;
  effort?: string;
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
