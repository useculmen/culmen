import type { Edges } from "./annotations.ts";
import { isPromptEmpty, promptToText, type PromptValue } from "./prompt.ts";
import type { Reaction } from "./reactions.ts";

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
  about?: string;
}

export interface CommentPlaces {
  boxOf: (threadId: string) => Edges | null;
  watch: (moved: () => void) => () => void;
  reveal?: (threadId: string) => void;
  startOf?: () => number;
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

export const stackBeside = (
  cards: readonly { place: number; height: number }[],
  current: number,
  gap: number,
  start = 0,
): number[] => {
  const fixed = Math.max(0, current);
  const wanted = cards.map(({ place }) => Math.max(place, start));
  for (let index = fixed - 1; index >= 0; index -= 1)
    wanted[index] = Math.min(wanted[index]!, wanted[index + 1]! - gap - cards[index]!.height);
  let free = start;
  return cards.map(({ height }, index) => {
    const top = Math.max(wanted[index]!, free);
    free = top + height + gap;
    return top;
  });
};

const isElsewhere = ({ target }: MutationRecord) =>
  !(target instanceof Element ? target : target.parentElement)?.closest(".culmen-comments");

export const createElementPlaces = (
  root: () => Element | undefined,
  find: (threadId: string) => Element | null | undefined,
): CommentPlaces => ({
  boxOf: (threadId) => {
    const element = find(threadId);
    return element?.checkVisibility() ? element.getBoundingClientRect() : null;
  },
  reveal: (threadId) => find(threadId)?.scrollIntoView({ block: "nearest", inline: "nearest" }),
  watch: (moved) => {
    const element = root();
    if (!element) return () => {};
    const sizes = new ResizeObserver(moved);
    sizes.observe(element);
    const changes = new MutationObserver((records) => {
      if (records.some(isElsewhere)) moved();
    });
    changes.observe(element, {
      attributeFilter: ["class", "style"],
      characterData: true,
      childList: true,
      subtree: true,
    });
    const page = element.ownerDocument;
    page.addEventListener("scroll", moved, { capture: true, passive: true });
    return () => {
      sizes.disconnect();
      changes.disconnect();
      page.removeEventListener("scroll", moved, { capture: true });
    };
  },
});
