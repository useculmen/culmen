import { sameValue } from "../same-value.ts";
import type { ChatMessage, MessagePart } from "../message-parts.ts";
import { isToolCallSettled } from "../tool-call.ts";

type Match = "same" | "grown" | undefined;

const pairsOf = <T>(
  known: readonly T[],
  replayed: readonly T[],
  match: (before: T, after: T, isLast: boolean) => Match,
): (readonly [number, number])[] => {
  const compare = (at: number, position: number) =>
    match(known[at]!, replayed[position]!, at === known.length - 1);
  const pairs: (readonly [number, number])[] = [];
  let start = 0;
  while (start < known.length && start < replayed.length && compare(start, start) === "same") {
    pairs.push([start, start]);
    start += 1;
  }
  let end = known.length;
  let replayedEnd = replayed.length;
  while (end > start && replayedEnd > start && compare(end - 1, replayedEnd - 1) === "same") {
    end -= 1;
    replayedEnd -= 1;
  }
  const width = replayedEnd - start + 1;
  const lengths = new Uint32Array((end - start + 1) * width);
  const cell = (at: number, position: number) => (at - start) * width + position - start;
  for (let at = end - 1; at >= start; at -= 1)
    for (let position = replayedEnd - 1; position >= start; position -= 1)
      lengths[cell(at, position)] =
        compare(at, position) === "same"
          ? lengths[cell(at + 1, position + 1)]! + 1
          : Math.max(lengths[cell(at + 1, position)]!, lengths[cell(at, position + 1)]!);
  let at = start;
  let position = start;
  while (at < end && position < replayedEnd) {
    if (compare(at, position) === "same") {
      pairs.push([at, position]);
      at += 1;
      position += 1;
    } else if (lengths[cell(at + 1, position)]! >= lengths[cell(at, position + 1)]!) at += 1;
    else position += 1;
  }
  for (let index = end; index < known.length; index += 1)
    pairs.push([index, index - end + replayedEnd]);
  const all: (readonly [number, number])[] = [];
  let next = 0;
  let nextReplayed = 0;
  for (const pair of [...pairs, [known.length, replayed.length] as const]) {
    for (; next < pair[0]; next += 1)
      for (let candidate = nextReplayed; candidate < pair[1]; candidate += 1)
        if (compare(next, candidate) === "grown") {
          all.push([next, candidate]);
          nextReplayed = candidate + 1;
          break;
        }
    all.push(pair);
    next = pair[0] + 1;
    nextReplayed = pair[1] + 1;
  }
  return all.slice(0, -1);
};

const joinInOrder = <T>(
  known: readonly T[],
  replayed: readonly T[],
  match: (before: T, after: T, isLast: boolean) => Match,
  join: (before: T, after: T) => T,
): readonly T[] | undefined => {
  const pairs = pairsOf(known, replayed, match);
  if (pairs.length === 0) return undefined;
  const joined: T[] = [];
  let at = 0;
  let position = 0;
  for (const [index, other] of pairs) {
    joined.push(...known.slice(at, index), ...replayed.slice(position, other));
    joined.push(join(known[index]!, replayed[other]!));
    at = index + 1;
    position = other + 1;
  }
  return [...joined, ...known.slice(at), ...replayed.slice(position)];
};

const hasGap = (before: string, after: string) => {
  if (before.length >= after.length) return false;
  let start = 0;
  while (start < before.length && before[start] === after[start]) start += 1;
  return start > 0 && start < before.length && after.endsWith(before.slice(start));
};

const matchPart = (before: MessagePart, after: MessagePart, isLast: boolean): Match => {
  if (before.type !== after.type) return undefined;
  if (before.id === after.id) return "same";
  if (before.type === "file" || after.type === "file")
    return sameValue({ ...before, id: "" }, { ...after, id: "" }) ? "same" : undefined;
  if (!("text" in before) || !("text" in after) || !before.text) return undefined;
  if (before.text === after.text) return "same";
  return hasGap(before.text, after.text) || (isLast && after.text.startsWith(before.text))
    ? "grown"
    : undefined;
};

const progress = ["preparing", "waiting", "running"];

const joinPart = (before: MessagePart, after: MessagePart): MessagePart => {
  if (before.type === "tool-call" && after.type === "tool-call") {
    const isLateResult = before.status === "canceled" && after.status === "done";
    if (isToolCallSettled(before.status) && !isLateResult) return before;
    const isBehind =
      !isToolCallSettled(after.status) &&
      progress.indexOf(after.status) < progress.indexOf(before.status);
    return {
      ...after,
      ...(isBehind ? { status: before.status } : {}),
      ...(before.approval ? { approval: before.approval } : {}),
    };
  }
  return "text" in before && "text" in after && before.text.length > after.text.length
    ? before
    : after;
};

const matchPartsOf = (before: ChatMessage, after: ChatMessage, isLast: boolean): Match => {
  let found: Match;
  for (const [index, part] of before.parts.entries())
    for (const other of after.parts) {
      const isOpen = isLast && before.from === "assistant" && index === before.parts.length - 1;
      const match = matchPart(part, other, isOpen);
      if (match === "same") return match;
      found ??= match;
    }
  return found;
};

const callsIn = ({ parts }: ChatMessage) =>
  parts.flatMap(({ type, id }) => (type === "tool-call" ? [id] : []));

const messageMatcher = (known: readonly ChatMessage[], replayed: readonly ChatMessage[]) => {
  const calls = new Map([...known, ...replayed].map((message) => [message, callsIn(message)]));
  const knownCalls = new Set(known.flatMap((message) => calls.get(message)!));
  return (before: ChatMessage, after: ChatMessage, isLast: boolean): Match => {
    if (before.from !== after.from) return undefined;
    if (before.id === after.id) return "same";
    const own = calls.get(before)!;
    const others = calls.get(after)!;
    if (own.some((id) => others.includes(id))) return "same";
    if (own.length > 0 || others.some((id) => knownCalls.has(id))) return undefined;
    return matchPartsOf(before, after, isLast);
  };
};

const joinMessage = (before: ChatMessage, after: ChatMessage): ChatMessage => ({
  ...before,
  parts: [...(joinInOrder(before.parts, after.parts, matchPart, joinPart) ?? after.parts)],
});

export const joinReplay = (
  known: readonly ChatMessage[],
  replayed: readonly ChatMessage[],
): readonly ChatMessage[] =>
  joinInOrder(known, replayed, messageMatcher(known, replayed), joinMessage) ??
  (replayed.length > known.length ? replayed : known);
