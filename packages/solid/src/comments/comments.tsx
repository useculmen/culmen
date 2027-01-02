import {
  createEffect,
  createMemo,
  createSignal,
  For,
  omit,
  onCleanup,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  announce,
  commentsMessages,
  createCommentCards,
  createReplyDrafts,
  emptyReply,
  focusCommentField,
  isPressOnCard,
  isPromptEmpty,
  isReplyWaiting,
  readCaret,
  settleReplies,
  type ChangeDetails,
  type CommentPlaces,
  type CommentThread,
  type NewCommentThread,
} from "@culmen/core";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";
import { SegmentedControl } from "../segmented-control/segmented-control.tsx";
import { CommentField } from "./comment-field.tsx";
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

const snapshotOf = (threads: readonly CommentThread[]): CommentThread[] =>
  threads.map((thread) => ({ ...thread, comments: thread.comments.map((one) => ({ ...one })) }));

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
    "submitShortcut",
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
  const [isPlaced, setPlaced] = createSignal(false);
  const [moves, setMoves] = createSignal(0);
  let root!: HTMLElement;
  let list!: HTMLOListElement;
  const cards = createCommentCards(
    () => setMoves((last) => last + 1),
    () => [...props.threads, props.newThread],
  );
  const drafts = createReplyDrafts((id) => {
    if (root.isConnected)
      announce(t("comments.failed"), { level: "quiet", topic: `reply:${id}`, from: root });
  });
  const [written, setWritten] = createSignal(drafts.all());
  drafts.subscribe(() => setWritten(drafts.all()));

  const view = () => props.view ?? ownView();
  const current = () => (props.current === undefined ? ownCurrent() : props.current);
  const commentsOf = (id: string) =>
    props.threads.find((thread) => thread.id === id)?.comments ?? [];
  const draftOf = (id: string) => settleReplies(written()[id] ?? emptyReply, commentsOf(id));
  const writing = createMemo(() => {
    const next = props.newThread;
    return next && !props.threads.some(({ id }) => id === next.id) ? next : undefined;
  });
  const shown = () => writing()?.id ?? current();
  const count = (resolved: boolean) =>
    props.threads.filter((thread) => Boolean(thread.resolved) === resolved).length;

  const listed = createMemo((): Card[] => {
    const isResolved = view() === "resolved";
    const threads: Card[] = props.threads
      .filter((thread) => Boolean(thread.resolved) === isResolved)
      .map((thread) => ({ id: thread.id, thread }));
    const next = isResolved ? undefined : writing();
    return next ? [...threads, { id: next.id, about: next.about }] : threads;
  });

  const shownCards = createMemo(() => {
    moves();
    const all = listed();
    if (!isPlaced()) return all;
    return cards
      .inOrder(
        all.map(({ id }) => id),
        props.places,
      )
      .map((id) => all.find((card) => card.id === id)!);
  });

  onSettled(() => {
    setPlaced(true);
    return cards.start(root, list);
  });

  createEffect(
    () => props.places,
    (places) => cards.watch(places),
  );

  createEffect(
    () => ({
      given: listed().map(({ id }) => id),
      ids: shownCards().map(({ id }) => id),
      shown: shown(),
      places: props.places,
      restoreCaret: isPlaced() ? readCaret() : undefined,
    }),
    cards.follow,
  );

  createEffect(() => snapshotOf(props.threads), drafts.settle);

  createEffect(
    () => snapshotOf(props.threads).find(({ id }) => id === current()),
    (thread) => cards.announceNew(thread, (author, text) => t("comments.said", { author, text })),
  );

  createEffect(
    () => writing()?.id,
    (id) => {
      if (id === undefined) return;
      setOwnView("open");
      const timer = setTimeout(() => focusCommentField(cards.find(id)));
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
    if (show(id, "item-press", event)) cards.reveal(id);
  };

  const send = (id: string, body: string, event: Event | undefined) => {
    const { onAdd } = props;
    const isSent = drafts.send(id, () => {
      const details = changeFrom("add-press", event);
      const saving = onAdd?.({ threadId: id, body }, details);
      return details.canceled ? false : saving;
    });
    if (isSent) show(id, "add-press", event);
  };

  const discard = (id: string, reason: "remove-press" | "escape-key", event: Event) => {
    const details = changeFrom(reason, event);
    props.onDiscard?.(id, details);
    if (details.canceled) return;
    drafts.discard(id);
  };

  const composer = (card: Card) => (
    <CommentField
      label={t("comments.write")}
      placeholder={t(props.mentions ? "comments.writeHint" : "comments.write")}
      submitLabel={t("comments.add")}
      value={draftOf(card.id).value}
      mentions={props.mentions}
      submitShortcut={props.submitShortcut}
      isSaving={isReplyWaiting(draftOf(card.id))}
      hasFailed={draftOf(card.id).hasFailed}
      onWrite={(value) => drafts.write(card.id, value)}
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
      <Show when={shownCards().length === 0}>
        <p class="culmen-comments__empty">
          {t(view() === "open" ? "comments.empty" : "comments.emptyResolved")}
        </p>
      </Show>
      <ol
        class="culmen-comments__list"
        ref={list}
        tabindex="-1"
        onFocusOut={({ target }) => cards.leave(target)}
      >
        <For each={shownCards()} keyed={({ id }) => id}>
          {(card) => {
            let detach: (() => void) | undefined;
            onCleanup(() => detach?.());
            return (
              <li
                class="culmen-comments__item"
                ref={(element) => {
                  detach = cards.attach(card().id, element);
                }}
                data-current={card().id === shown() ? "" : undefined}
                onClick={(event) => {
                  if (card().thread && isPressOnCard(event)) open(card().id, event);
                }}
                onFocusIn={({ target }) => cards.enter(card().id, target)}
              >
                <Show
                  when={card().thread}
                  fallback={
                    <div class="culmen-comments__thread">
                      <p class="culmen-comments__about">
                        {card().about ?? t("comments.everything")}
                      </p>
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
                      onWrite={(value) => drafts.write(card().id, value)}
                      onSend={(body, event) => send(card().id, body, event)}
                    />
                  )}
                </Show>
              </li>
            );
          }}
        </For>
      </ol>
    </section>
  );
}
