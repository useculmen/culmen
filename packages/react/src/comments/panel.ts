import {
  announce,
  createCommentCards,
  createReplyDrafts,
  focusCommentField,
  isPromptEmpty,
  keepEqual,
  type commentsMessages,
  type CommentPlaces,
  type CommentThread,
  type NewCommentThread,
  type ReactionChange,
  type ChangeDetails,
  type TranslateGroup,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { flushSync } from "react-dom";
import type {
  CommentAddress,
  CommentsCurrentReason,
  CommentsProps,
  CommentsView,
} from "./types.ts";

export interface PanelView extends Pick<
  CommentsProps,
  | "mentions"
  | "onAdd"
  | "onCurrentChange"
  | "onDelete"
  | "onDiscard"
  | "onEdit"
  | "onReact"
  | "onReopen"
  | "onResolve"
  | "onViewChange"
> {
  threads: readonly CommentThread[];
  newThread: NewCommentThread | undefined;
  places: CommentPlaces | undefined;
  current: string | null;
  shown: string | null;
  given: readonly string[];
  ids: readonly string[];
  keepCurrent: (current: string | null) => void;
  keepView: (view: CommentsView) => void;
  t: TranslateGroup<typeof commentsMessages>;
}

const none: readonly string[] = [];

export function createPanel(first: PanelView) {
  const listeners = new Set<() => void>();
  let view = first;
  let order = none;
  let root: HTMLElement | undefined;
  let focusedNew: string | undefined;

  const setOrder = (next: readonly string[]) => {
    const kept = keepEqual(order, next);
    if (kept === order) return;
    order = kept;
    for (const listener of listeners) listener();
  };

  const cards = createCommentCards(
    (next) => flushSync(() => setOrder(next)),
    () => [...view.threads, view.newThread],
  );

  const drafts = createReplyDrafts((id) => {
    if (root?.isConnected)
      announce(view.t("comments.failed"), { level: "quiet", topic: `reply:${id}`, from: root });
  });

  const show = (next: string | null, reason: CommentsCurrentReason, event?: Event) => {
    if (next === view.current) return true;
    const details = changeFrom(reason, event);
    view.onCurrentChange?.(next, details);
    if (!details.canceled) view.keepCurrent(next);
    return !details.canceled;
  };

  const open = (id: string, event: Event) => {
    if (show(id, "item-press", event)) cards.reveal(id);
  };

  const discard = (id: string, reason: "remove-press" | "escape-key", event: Event) => {
    const details = changeFrom(reason, event);
    view.onDiscard?.(id, details);
    if (!details.canceled) drafts.discard(id);
  };

  return {
    drafts,
    attach: cards.attach,
    enter: cards.enter,
    leave: cards.leave,
    watch: cards.watch,
    order: () => order,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    start: (section: HTMLElement, list: HTMLElement) => {
      root = section;
      return cards.start(section, list);
    },
    update: (next: PanelView) => {
      view = next;
      drafts.settle(next.threads);
      setOrder(cards.inOrder(next.given, next.places));
      cards.follow(next);
      cards.announceNew(
        next.threads.find(({ id }) => id === next.current),
        (author, text) => next.t("comments.said", { author, text }),
      );
    },
    focusNew: (id: string | undefined) => {
      if (id === undefined) focusedNew = undefined;
      if (id === focusedNew) return undefined;
      const timer = setTimeout(() => {
        focusedNew = id;
        focusCommentField(cards.find(id!));
      });
      return () => clearTimeout(timer);
    },
    findMentions: (query: string, signal: AbortSignal) =>
      typeof view.mentions === "function"
        ? view.mentions(query, signal)
        : Promise.resolve(view.mentions ?? []),
    changeView: (next: string, details: ChangeDetails) => {
      view.onViewChange?.(next as CommentsView, details);
      if (!details.canceled) view.keepView(next as CommentsView);
    },
    open,
    toggle: (id: string, event: Event) => {
      if (id === view.shown) show(null, "item-press", event);
      else open(id, event);
    },
    close: (event: Event) => show(null, "escape-key", event),
    send: (id: string, body: string, event: Event | undefined) => {
      const isSent = drafts.send(id, () => {
        const details = changeFrom("add-press", event);
        const saving = view.onAdd?.({ threadId: id, body }, details);
        return details.canceled ? false : saving;
      });
      if (isSent) show(id, "add-press", event);
    },
    discard,
    discardEmpty: (id: string, event: Event) => {
      if (isPromptEmpty(drafts.get(id).value)) discard(id, "escape-key", event);
    },
    settle: (id: string, isResolved: boolean, event: Event) => {
      if (isResolved) view.onReopen?.(id, changeFrom("reopen-press", event));
      else view.onResolve?.(id, changeFrom("resolve-press", event));
    },
    edit: (comment: CommentAddress & { body: string }, event: Event | undefined) => {
      const details = changeFrom("edit-press", event);
      view.onEdit?.(comment, details);
      return !details.canceled;
    },
    remove: (comment: CommentAddress, event: Event) =>
      view.onDelete?.(comment, changeFrom("remove-press", event)),
    react: (change: CommentAddress & ReactionChange, details: ChangeDetails) =>
      view.onReact?.(change, details),
  };
}

export type Panel = ReturnType<typeof createPanel>;
