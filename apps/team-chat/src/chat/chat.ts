import { isSameDay, type Attachment, type Reaction, type ReactionChange } from "@culmen/core";
import type { UrlCodec } from "@culmen/core/url-state";

export interface Person {
  id: string;
  name: string;
  presence: "online" | "away" | "busy" | "offline";
  isAgent?: boolean;
}

export interface Place {
  id: string;
  kind: "channel" | "person";
  name: string;
  topic?: string;
  people: readonly string[];
}

export interface Request {
  title: string;
  action: string;
  answer?: { allowed: boolean; by: string };
  sending?: { allowed: boolean; failed: boolean };
}

export interface Entry {
  id: string;
  author: string;
  time: number;
  text: string;
  edited?: boolean;
  link?: { href: string; title: string; description: string };
  files?: readonly Attachment[];
  reactions?: readonly Reaction[];
  replies?: readonly Entry[];
  request?: Request;
  status?: "sending" | "failed" | undefined;
}

export interface Spot {
  place: string;
  thread?: string | undefined;
}

export interface Where extends Spot {
  message?: string | undefined;
}

export interface Found {
  where: Where;
  entry: Entry;
}

export interface Activity extends Found {
  id: string;
  kind: "mention" | "reply";
  unread: boolean;
}

const encode = (part = "") => encodeURIComponent(part).replaceAll(".", "%2E");

const decode = (part: string | undefined) => {
  try {
    return part ? decodeURIComponent(part) : undefined;
  } catch {
    return undefined;
  }
};

export const whereInUrl: UrlCodec<Where> = {
  parse: (raw) => {
    const [place, thread, message] = (raw ?? "").split(".").map(decode);
    return { place: place ?? "launch", thread, message };
  },
  serialize: ({ place, thread, message }) =>
    [place, thread, message].map(encode).join(".").replace(/\.+$/, ""),
};

const mentioned = /\[@([^\]]+)\]\(mention:[^)]*\)/g;

export const withNames = (text: string) => text.replaceAll(mentioned, "@$1");

export const plain = (text: string) => withNames(text).replaceAll(/\*\*|`/g, "");

export const continues = (entry: Entry, before: Entry | undefined) =>
  before !== undefined &&
  before.author === entry.author &&
  !before.replies?.length &&
  !before.request &&
  isSameDay(before.time, entry.time) &&
  entry.time - before.time < 5 * 60_000;

export const withReaction = (
  entry: Entry,
  { emoji, label, reacted }: ReactionChange,
  by?: string,
): Entry => {
  const all = entry.reactions ?? [];
  const known = all.find((reaction) => reaction.emoji === emoji);
  const { by: names, mine = false } = known ?? { by: [] };
  const next: Reaction = {
    emoji,
    ...known,
    ...(label && { label }),
    by: by ? [...names.filter((name) => name !== by), ...(reacted ? [by] : [])] : names,
    mine: by ? mine : reacted,
  };
  const changed = known
    ? all.map((reaction) => (reaction === known ? next : reaction))
    : [...all, next];
  return { ...entry, reactions: changed.filter((each) => each.by.length > 0 || each.mine) };
};

export const changeAt = (
  entries: readonly Entry[],
  thread: string | undefined,
  id: string,
  change: (entry: Entry) => Entry,
): readonly Entry[] =>
  entries.map((entry) => {
    if (thread === undefined) return entry.id === id ? change(entry) : entry;
    if (entry.id !== thread) return entry;
    return { ...entry, replies: changeAt(entry.replies ?? [], undefined, id, change) };
  });

const withEntry = (entries: readonly Entry[], added: Entry) =>
  entries.some(({ id }) => id === added.id)
    ? entries.map((entry) => (entry.id === added.id ? withNews(entry, added) : entry))
    : [...entries, added];

export const addAt = (
  entries: readonly Entry[],
  thread: string | undefined,
  added: Entry,
): readonly Entry[] =>
  thread === undefined
    ? withEntry(entries, added)
    : changeAt(entries, undefined, thread, (entry) => ({
        ...entry,
        replies: withEntry(entry.replies ?? [], added),
      }));

const unsent = (entries: readonly Entry[] = [], known: readonly Entry[] = []) =>
  entries.filter(({ id, status }) => status && !known.some((entry) => entry.id === id));

export const withNews = (before: Entry, next: Entry): Entry => {
  const waiting = unsent(before.replies, next.replies);
  return waiting.length > 0 ? { ...next, replies: [...(next.replies ?? []), ...waiting] } : next;
};
