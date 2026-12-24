import {
  createEffect,
  createMemo,
  createSignal,
  For,
  omit,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  announce,
  commentsMessages,
  emptyReply,
  failReply,
  isPromptEmpty,
  isReplyWaiting,
  readableText,
  sendReply,
  settleReplies,
  stackBeside,
  type ChangeDetails,
  type CommentPlaces,
  type CommentThread,
  type NewCommentThread,
  type PromptValue,
  type ReplyDraft,
} from "@culmen/core";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";
import { SegmentedControl } from "../segmented-control/segmented-control.tsx";
import { CommentField, focusField } from "./comment-field.tsx";
import { Thread, type CommentHandlers, type CommentLook } from "./thread.tsx";

export type CommentsView = "open" | "resolved";

export type CommentsCurrentReason = "item-press" | "escape-key" | "add-press";

export interface CommentsProps
  extends
    CommentHandlers,
    CommentLook,
    Omit<JSX.HTMLAttributes<HTMLElement>, "children" | keyof CommentHandlers> {
  threads: readonly CommentThread[];
  places?: CommentPlaces | undefined;
  newThread?: NewCommentThread | null | undefined;
  current?: string | null;
  defaultCurrent?: string | null;
  onCurrentChange?: (current: string | null, details: ChangeDetails<CommentsCurrentReason>) => void;
  view?: CommentsView;
  defaultView?: CommentsView;
  onViewChange?: (view: CommentsView, details: ChangeDetails) => void;
  onAdd?: (
    comment: { threadId: string; body: string },
    details: ChangeDetails<"add-press">,
  ) => void | Promise<void>;
  onDiscard?: (threadId: string, details: ChangeDetails<"remove-press" | "escape-key">) => void;
}

interface Card {
  id: string;
  thread?: CommentThread;
  about?: string | undefined;
}

const holds = (node: Node | null | undefined, offset: number) =>
  node?.isConnected && offset <= (node instanceof Text ? node.length : node.childNodes.length);

const readCaret = () => {
  const { anchorNode, anchorOffset = 0, focusNode, focusOffset = 0 } = getSelection() ?? {};
  return () => {
    if (holds(anchorNode, anchorOffset) && holds(focusNode, focusOffset))
      getSelection()!.setBaseAndExtent(anchorNode!, anchorOffset, focusNode!, focusOffset);
  };
};

const interactive = "a, button, input, select, textarea, summary, label, [contenteditable]";
const gap = 12;

export function Comments(props: CommentsProps) {
  const { t } = useMessages(commentsMessages);
  const rest = omit(
    props,
    "threads",
    "places",
    "newThread",
    "current",
    "defaultCurrent",
    "onCurrentChange",
    "view",
    "defaultView",
    "onViewChange",
    "mentions",
    "mention",
    "onAdd",
    "onDiscard",
    "onEdit",
    "onDelete",
    "onReact",
    "onResolve",
    "onReopen",
    "class",
    "children",
  );
  const [ownCurrent, setOwnCurrent] = createSignal<string | null>(
    untrack(() => props.defaultCurrent ?? null),
  );
  const [ownView, setOwnView] = createSignal<CommentsView>(
    untrack(() => props.defaultView ?? "open"),
  );
  const [drafts, setDrafts] = createSignal<Readonly<Record<string, ReplyDraft>>>({});
  const [isPlaced, setPlaced] = createSignal(false);
  const [moves, setMoves] = createSignal(0);
  const elements = new Map<string, HTMLLIElement>();
  const lastPlaces = new Map<string, number>();
  let root!: HTMLElement;
  let list!: HTMLOListElement;
  let focused: { id: string; element: Element } | undefined;
  let isBeside = false;

  const startOf = (places: CommentPlaces) => places.startOf?.() ?? root.getBoundingClientRect().top;
  const view = () => props.view ?? ownView();
  const current = () => (props.current === undefined ? ownCurrent() : props.current);
  const commentsOf = (id: string) =>
    props.threads.find((thread) => thread.id === id)?.comments ?? [];
  const draftOf = (id: string) => settleReplies(drafts()[id] ?? emptyReply, commentsOf(id));
  const writing = createMemo(() => {
    const next = props.newThread;
    return next && !props.threads.some(({ id }) => id === next.id) ? next : undefined;
  });
  const shown = () => writing()?.id ?? current();
  const count = (resolved: boolean) =>
    props.threads.filter((thread) => Boolean(thread.resolved) === resolved).length;

  const inOrder = (all: readonly Card[]): readonly Card[] => {
    const places = props.places;
    if (!places) return all;
    const start = startOf(places);
    const placed = all.map((card) => {
      const box = places.boxOf(card.id);
      return { card, top: box ? box.top - start : (lastPlaces.get(card.id) ?? Infinity) };
    });
    return placed.toSorted((a, b) => (a.top === b.top ? 0 : a.top - b.top)).map(({ card }) => card);
  };

  const listed = createMemo((): Card[] => {
    const isResolved = view() === "resolved";
    const threads: Card[] = props.threads
      .filter((thread) => Boolean(thread.resolved) === isResolved)
      .map((thread) => ({ id: thread.id, thread }));
    const next = isResolved ? undefined : writing();
    return next ? [...threads, { id: next.id, about: next.about }] : threads;
  });

  const cards = createMemo(() => {
    moves();
    return isPlaced() ? inOrder(listed()) : listed();
  });

  const place = (isAnimated: boolean) => {
    const places = props.places;
    const ids = cards().map(({ id }) => id);
    const boxes = ids.map((id) => places?.boxOf(id) ?? null);
    const panel = root.getBoundingClientRect();
    const known = boxes.filter((box) => box !== null);
    if (!places) isBeside = false;
    else if (known.length > 0)
      isBeside = known.some(
        ({ left, right }) => right <= panel.left + 1 || left >= panel.right - 1,
      );
    list.toggleAttribute("data-beside", isBeside);
    list.toggleAttribute("data-animated", isAnimated && isBeside);
    if (!places || !isBeside) {
      list.style.removeProperty("block-size");
      for (const element of elements.values()) element.style.removeProperty("inset-block-start");
      return;
    }
    const top = list.getBoundingClientRect().top;
    const from = startOf(places);
    const start = Math.min(0, from - panel.top);
    list.toggleAttribute("data-clipped", start < 0);
    let before = start;
    const stack = ids.map((id, index) => {
      const box = boxes[index];
      if (box) lastPlaces.set(id, box.top - from);
      before = lastPlaces.has(id) ? lastPlaces.get(id)! + from - top : before;
      return { place: before, height: elements.get(id)?.offsetHeight ?? 0 };
    });
    const tops = stackBeside(stack, ids.indexOf(untrack(shown) ?? ""), gap, start);
    ids.forEach((id, index) => {
      const element = elements.get(id);
      if (element) element.style.insetBlockStart = `${tops[index]}px`;
    });
    const end = Math.max(0, ...stack.map(({ height }, index) => tops[index]! + height));
    list.style.blockSize = `${end}px`;
  };

  let frame = 0;
  let isMoved = false;
  let opened: string | undefined;
  const placeSoon = (moved: boolean) => {
    isMoved ||= moved;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      untrack(() => {
        place(!isMoved);
        const order = inOrder(listed());
        if (isMoved && order.some(({ id }, index) => id !== cards()[index]?.id))
          setMoves((last) => last + 1);
      });
      isMoved = false;
      if (opened !== undefined && !isBeside)
        elements.get(opened)?.scrollIntoView({ block: "nearest" });
      opened = undefined;
    });
  };

  onSettled(() => {
    setPlaced(true);
    return () => cancelAnimationFrame(frame);
  });

  createEffect(
    () => props.places,
    (places) => places?.watch(() => placeSoon(true)),
  );

  createEffect(
    () => ({
      ids: cards().map(({ id }) => id),
      shown: shown(),
      places: props.places,
      restoreCaret: isPlaced() ? readCaret() : undefined,
    }),
    ({ ids, shown: opening, restoreCaret }, before) => {
      if (before && opening !== null && opening !== before.shown) opened = opening;
      placeSoon(false);
      const sizes = new ResizeObserver(() => placeSoon(false));
      sizes.observe(root);
      for (const id of ids) {
        const element = elements.get(id);
        if (element) sizes.observe(element);
      }
      queueMicrotask(() => {
        if (!focused) return;
        const { id, element } = focused;
        const isLost = document.activeElement === document.body;
        if (element.isConnected) {
          if (isLost) (element as HTMLElement).focus({ preventScroll: true });
          const hasMoved = ids.some((other, index) => other !== before?.ids[index]);
          if (hasMoved && document.activeElement === element) restoreCaret?.();
          return;
        }
        if (!isLost) return;
        const from = before?.ids.indexOf(id) ?? -1;
        const next = [id, ...(before?.ids.slice(from + 1) ?? []), ...ids.toReversed()].find(
          (other) => ids.includes(other),
        );
        const target = next && elements.get(next)?.querySelector<HTMLElement>("button");
        (target || list).focus({ preventScroll: true });
      });
      return () => sizes.disconnect();
    },
  );

  createEffect(
    () =>
      new Map(
        props.threads.map(({ id, comments }) => [
          id,
          comments.map((comment) => ({
            id: comment.id,
            body: comment.body,
            saving: Boolean(comment.saving),
            mine: Boolean(comment.mine),
          })),
        ]),
      ),
    (threads) => {
      setDrafts((all) => {
        const next = Object.entries(all).map(([id, draft]) => {
          const comments = threads.get(id) ?? [];
          return [id, settleReplies(draft, comments)] as const;
        });
        return next.every(([id, draft]) => draft === all[id]) ? all : Object.fromEntries(next);
      });
    },
  );

  createEffect(
    () => {
      const thread = props.threads.find(({ id }) => id === current());
      return (
        thread && {
          id: thread.id,
          comments: thread.comments.map(({ id, author, mine }) => ({ id, author, mine })),
        }
      );
    },
    (thread, before) => {
      if (!thread || thread.id !== before?.id) return;
      const seen = new Set(before.comments.map(({ id }) => id));
      for (const { id, author, mine } of thread.comments) {
        if (mine || seen.has(id)) continue;
        const body = elements
          .get(thread.id)
          ?.querySelector(`[data-comment="${CSS.escape(id)}"] .culmen-comments__body`);
        if (body)
          announce(t("comments.said", { author, text: readableText(body) }), {
            priority: "next",
            topic: `comment:${id}`,
            from: body,
          });
      }
    },
  );

  createEffect(
    () => Object.keys(drafts()).filter((id) => draftOf(id).hasFailed),
    (failed, before) => {
      const id = failed.find((one) => !before?.includes(one));
      if (id === undefined) return;
      announce(t("comments.failed"), { level: "quiet", topic: `reply:${id}`, from: root });
    },
  );

  createEffect(
    () => writing()?.id,
    (id) => {
      if (id === undefined) return;
      setOwnView("open");
      const timer = setTimeout(() => focusField(elements.get(id)));
      return () => clearTimeout(timer);
    },
  );

  const show = (next: string | null, reason: CommentsCurrentReason, event?: Event) => {
    if (next === current()) return true;
    const details = changeFrom(reason, event);
    props.onCurrentChange?.(next, details);
    if (!details.canceled) setOwnCurrent(next);
    return !details.canceled;
  };

  const open = (id: string, event: Event) => {
    if (show(id, "item-press", event) && isBeside) props.places?.reveal?.(id);
  };

  const write = (id: string, value: PromptValue) =>
    setDrafts((all) => ({ ...all, [id]: { value, sent: all[id]?.sent ?? [] } }));

  const send = (id: string, body: string, event: Event | undefined) => {
    const draft = draftOf(id);
    if (isReplyWaiting(draft)) return;
    const details = changeFrom("add-press", event);
    const comments = commentsOf(id);
    const saving = props.onAdd?.({ threadId: id, body }, details);
    if (details.canceled) return;
    const waiting = sendReply(draft, comments);
    setDrafts((all) => ({ ...all, [id]: waiting }));
    if (saving instanceof Promise)
      saving.catch(() =>
        setDrafts((all) =>
          all[id] ? { ...all, [id]: failReply(all[id], waiting.sent.at(-1)!) } : all,
        ),
      );
    show(id, "add-press", event);
  };

  const discard = (id: string, reason: "remove-press" | "escape-key", event: Event) => {
    const details = changeFrom(reason, event);
    props.onDiscard?.(id, details);
    if (details.canceled) return;
    setDrafts((all) => Object.fromEntries(Object.entries(all).filter(([other]) => other !== id)));
  };

  const composer = (card: Card) => (
    <CommentField
      label={t("comments.write")}
      placeholder={t(props.mentions ? "comments.writeHint" : "comments.write")}
      submitLabel={t("comments.add")}
      value={draftOf(card.id).value}
      mentions={props.mentions}
      isSaving={isReplyWaiting(draftOf(card.id))}
      hasFailed={draftOf(card.id).hasFailed}
      onWrite={(value) => write(card.id, value)}
      onSend={(body, event) => send(card.id, body, event)}
      onEscape={(event) => {
        if (isPromptEmpty(draftOf(card.id).value)) discard(card.id, "escape-key", event);
      }}
    >
      <Button
        variant="ghost"
        size="sm"
        onClick={(event) => discard(card.id, "remove-press", event)}
      >
        {t("comments.discard")}
      </Button>
    </CommentField>
  );

  return (
    <section
      {...rest}
      ref={root}
      class={["culmen-comments", props.class]}
      aria-label={props["aria-label"] ?? t("comments.label")}
    >
      <SegmentedControl
        class="culmen-comments__view"
        size="sm"
        label={t("comments.show")}
        labelHidden
        items={[
          { value: "open", label: t("comments.open", { count: count(false) }) },
          { value: "resolved", label: t("comments.resolved", { count: count(true) }) },
        ]}
        value={view()}
        onValueChange={(value, details) => {
          props.onViewChange?.(value as CommentsView, details);
          if (!details.canceled) setOwnView(value as CommentsView);
        }}
      />
      <Show when={cards().length === 0}>
        <p class="culmen-comments__empty">
          {t(view() === "open" ? "comments.empty" : "comments.emptyResolved")}
        </p>
      </Show>
      <ol
        class="culmen-comments__list"
        ref={list}
        tabindex="-1"
        onFocusOut={({ target }) => {
          queueMicrotask(() => {
            if (target.isConnected && !list.contains(document.activeElement)) focused = undefined;
          });
        }}
      >
        <For each={cards()} keyed={({ id }) => id}>
          {(card) => (
            <li
              class="culmen-comments__item"
              ref={(element) => elements.set(card().id, element)}
              data-current={card().id === shown() ? "" : undefined}
              onClick={(event) => {
                const { target } = event;
                if (target instanceof Element && target.closest(interactive)) return;
                if (card().thread && getSelection()?.isCollapsed !== false) open(card().id, event);
              }}
              onFocusIn={({ target, currentTarget }) => {
                focused = { id: card().id, element: target };
                const { top } = currentTarget.getBoundingClientRect();
                if (isBeside && top < root.getBoundingClientRect().top)
                  props.places?.reveal?.(card().id);
              }}
            >
              <Show
                when={card().thread}
                fallback={
                  <div class="culmen-comments__thread">
                    <p class="culmen-comments__about">{card().about ?? t("comments.everything")}</p>
                    {composer(card())}
                  </div>
                }
              >
                {(thread) => (
                  <Thread
                    thread={thread()}
                    isOpen={card().id === shown()}
                    canReply={props.onAdd !== undefined}
                    draft={draftOf(card().id)}
                    handlers={props}
                    look={props}
                    onToggle={(event) => {
                      if (card().id === shown()) show(null, "item-press", event);
                      else open(card().id, event);
                    }}
                    onClose={(event) => show(null, "escape-key", event)}
                    onWrite={(value) => write(card().id, value)}
                    onSend={(body, event) => send(card().id, body, event)}
                  />
                )}
              </Show>
            </li>
          )}
        </For>
      </ol>
    </section>
  );
}
