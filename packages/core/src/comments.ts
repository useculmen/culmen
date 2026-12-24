import { isPromptEmpty, promptToText, type PromptValue } from "./prompt.ts";
import type { Reaction } from "./reactions.ts";

export * from "./comment-cards.ts";

export interface ThreadComment {
  id: string;
  author: string;
  body: string;
  agent?: boolean;
  avatar?: string;
  time?: string;
  edited?: boolean;
  mine?: boolean;
  saving?: boolean;
  reactions?: readonly Reaction[];
}

export interface CommentThread {
  id: string;
  target?: string;
  comments: readonly ThreadComment[];
  about?: string;
  note?: string;
  resolved?: boolean;
  outdated?: boolean;
  unread?: boolean;
  typing?: readonly string[];
}

export interface NewCommentThread {
  id: string;
  target?: string;
  about?: string;
}

export interface SentReply {
  value: PromptValue;
  seen: ReadonlySet<string>;
  shown?: string;
}

export interface ReplyDraft {
  value: PromptValue;
  sent: readonly SentReply[];
  hasFailed?: boolean;
}

export const emptyReply: ReplyDraft = { value: [], sent: [] };

const textOf = (value: PromptValue) => promptToText(value).trim();

const isSameText = (one: PromptValue, other: PromptValue) => textOf(one) === textOf(other);

export const isReplyWaiting = ({ value, sent }: ReplyDraft): boolean =>
  sent.some((reply) => reply.shown === undefined && isSameText(reply.value, value));

export const sendReply = (
  draft: ReplyDraft,
  comments: readonly Pick<ThreadComment, "id">[],
): ReplyDraft => ({
  value: draft.value,
  sent: [...draft.sent, { value: draft.value, seen: new Set(comments.map(({ id }) => id)) }],
});

const giveBack = (value: PromptValue, failed: PromptValue): PromptValue =>
  isPromptEmpty(value) || isSameText(value, failed) ? failed : [...failed, "\n\n", ...value];

export const settleReplies = (
  draft: ReplyDraft,
  comments: readonly Pick<ThreadComment, "id" | "body" | "saving" | "mine">[],
): ReplyDraft => {
  if (draft.sent.length === 0) return draft;
  const found = new Map<SentReply, (typeof comments)[number]>();
  const claimed = new Set<string>();
  const claim = (fits: (comment: (typeof comments)[number], reply: SentReply) => boolean) => {
    for (const reply of draft.sent) {
      if (found.has(reply)) continue;
      const comment = comments.find(
        (one) => !reply.seen.has(one.id) && !claimed.has(one.id) && fits(one, reply),
      );
      if (!comment) continue;
      found.set(reply, comment);
      claimed.add(comment.id);
    }
  };
  claim(({ id }, reply) => id === reply.shown);
  claim(({ body }, reply) => body.trim() === textOf(reply.value));
  claim(({ mine }) => mine === true);
  let { value, hasFailed } = draft;
  const sent = draft.sent.flatMap((reply): SentReply[] => {
    const comment = found.get(reply);
    if (!comment) {
      if (reply.shown === undefined) return [reply];
      value = giveBack(value, reply.value);
      hasFailed = true;
      return [];
    }
    if (reply.shown === undefined && isSameText(value, reply.value)) value = [];
    if (!comment.saving) return [];
    return [reply.shown === comment.id ? reply : { ...reply, shown: comment.id }];
  });
  if (value === draft.value && sent.length === draft.sent.length)
    if (sent.every((reply, index) => reply === draft.sent[index])) return draft;
  return { value, sent, ...(hasFailed && { hasFailed }) };
};

export const failReply = (draft: ReplyDraft, reply: SentReply): ReplyDraft =>
  draft.sent.includes(reply)
    ? {
        value: giveBack(draft.value, reply.value),
        sent: draft.sent.filter((other) => other !== reply),
        hasFailed: true,
      }
    : draft;

export interface ReplyDrafts {
  subscribe: (listener: () => void) => () => void;
  all: () => Readonly<Record<string, ReplyDraft>>;
  get: (id: string) => ReplyDraft;
  settle: (threads: readonly CommentThread[]) => void;
  write: (id: string, value: PromptValue) => void;
  send: (id: string, save: () => void | Promise<void> | false) => boolean;
  discard: (id: string) => void;
}

export function createReplyDrafts(onFail?: (id: string) => void): ReplyDrafts {
  const listeners = new Set<() => void>();
  let threads: readonly CommentThread[] = [];
  let drafts: Readonly<Record<string, ReplyDraft>> = {};

  const set = (next: Readonly<Record<string, ReplyDraft>>) => {
    const failed = Object.keys(next).find((id) => next[id]!.hasFailed && !drafts[id]?.hasFailed);
    drafts = next;
    for (const listener of listeners) listener();
    if (failed !== undefined) onFail?.(failed);
  };

  const commentsOf = (id: string) => threads.find((thread) => thread.id === id)?.comments ?? [];

  const get = (id: string) => drafts[id] ?? emptyReply;

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    all: () => drafts,
    get,
    settle(next) {
      threads = next;
      const settled = Object.entries(drafts).map(
        ([id, draft]) => [id, settleReplies(draft, commentsOf(id))] as const,
      );
      if (settled.some(([id, draft]) => draft !== drafts[id])) set(Object.fromEntries(settled));
    },
    write: (id, value) => set({ ...drafts, [id]: { value, sent: get(id).sent } }),
    send(id, save) {
      if (isReplyWaiting(get(id))) return false;
      const waiting = sendReply(get(id), commentsOf(id));
      const saving = save();
      if (saving === false) return false;
      set({ ...drafts, [id]: settleReplies(waiting, commentsOf(id)) });
      if (saving instanceof Promise)
        saving.catch(() => {
          const draft = drafts[id];
          const next = draft && failReply(draft, waiting.sent.at(-1)!);
          if (next && next !== draft) set({ ...drafts, [id]: next });
        });
      return true;
    },
    discard: (id) =>
      set(Object.fromEntries(Object.entries(drafts).filter(([other]) => other !== id))),
  };
}
