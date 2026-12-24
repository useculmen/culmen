import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  omit,
  Show,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  announceTitle,
  changeProblems,
  changeReviewMessages,
  createChangeFocus,
  whenFocusLeaves,
  type ChangeDecision,
  type ChangeDetails,
} from "@culmen/core";
import {
  changeNote,
  isWaiting,
  showChangeValue,
  type ChangeText,
  type StagedChange,
  type StagedChanges,
} from "@culmen/core/engines/operate";
import { Button } from "../button/button.tsx";
import { callHandler, changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";
import { createStoreSignal } from "../store-signal/store-signal.ts";

interface ReviewProps extends Omit<JSX.HTMLAttributes<HTMLElement>, "children" | "title"> {
  title?: string | undefined;
  format?: ChangeText | undefined;
}

interface GivenChanges {
  changes: readonly StagedChange[];
  onKeep: (ids: readonly string[], details: ChangeDetails) => void;
  onUndo: (ids: readonly string[], details: ChangeDetails) => void;
  staged?: undefined;
}

interface FollowedChanges {
  staged: StagedChanges;
  changes?: undefined;
  onKeep?: undefined;
  onUndo?: undefined;
}

export type ChangeReviewProps = ReviewProps & (GivenChanges | FollowedChanges);

export function ChangeReview(props: ChangeReviewProps) {
  const rest = omit(props, "staged");
  return (
    <Show
      when={props.staged}
      keyed
      fallback={<Review {...(props as ReviewProps & GivenChanges)} />}
    >
      {(staged) => <StagedReview {...rest} staged={staged} />}
    </Show>
  );
}

function StagedReview(props: ReviewProps & { staged: StagedChanges }) {
  const staged = untrack(() => props.staged);
  const rest = omit(props, "staged", "format", "onFocusIn", "onFocusOut", "ref");
  const waiting = createStoreSignal(staged.subscribe, () =>
    staged.changes().filter((change) => change.by.kind === "agent" && isWaiting(change)),
  );
  const [isInUse, setInUse] = createSignal(false);
  const isShown = createMemo(() => waiting().length > 0 || isInUse());
  let root: HTMLElement | undefined;
  createEffect(isShown, (shown, before) => {
    if (shown && before === false) announceTitle(root!);
  });
  createEffect(waiting, () =>
    queueMicrotask(() => {
      if (untrack(isInUse) && document.activeElement === document.body) root?.focus();
    }),
  );
  return (
    <Show when={isShown()}>
      <Review
        {...rest}
        ref={[props.ref, (element) => (root = element)]}
        changes={waiting()}
        format={(value, change) => props.format?.(value, change) ?? staged.text(value, change)}
        onKeep={(ids) => void staged.keep(ids)}
        onUndo={(ids) => void staged.undo(ids)}
        onFocusIn={(event) => {
          callHandler(props.onFocusIn, event);
          setInUse(true);
        }}
        onFocusOut={(event) => {
          callHandler(props.onFocusOut, event);
          whenFocusLeaves(event.currentTarget, event.target, () => setInUse(false));
        }}
      />
    </Show>
  );
}

function Review(props: ReviewProps & GivenChanges) {
  const { t } = useMessages(changeReviewMessages);
  const waitingSpeaker = createSpeaker();
  const problemSpeaker = createSpeaker();
  const rest = omit(props, "changes", "staged", "title", "format", "onKeep", "onUndo", "class");
  const titleId = createUniqueId();
  let root!: HTMLElement;
  const focus = createChangeFocus();
  const shown = createMemo(() => props.changes.filter(({ by }) => by.kind === "agent"));
  const waiting = createMemo(() => shown().filter(isWaiting));
  const show = (value: unknown, change: StagedChange) =>
    props.format?.(value, change) ?? showChangeValue(value, t);

  const noteOf = (change: StagedChange) => changeNote(change, t, show);

  const decide = (decision: ChangeDecision, ids: readonly string[], event: Event) => {
    focus.decide(decision, ids, waiting());
    const callback = decision === "keep" ? props.onKeep : props.onUndo;
    callback(ids, changeFrom("press", event));
  };

  createEffect(
    () => ({
      waiting: waiting().map(({ id, saving }) => ({ id, saving })),
      order: shown().map(({ id }) => id),
    }),
    (now) => focus.follow(root, now.order, now.waiting),
  );

  const buttons = (
    ids: () => readonly string[],
    label?: () => string,
    noteId?: () => string | undefined,
  ) => (
    <For each={["undo", "keep"] as const}>
      {(decision) => {
        const text = () =>
          t(label ? `changeReview.${decision}` : (`changeReview.${decision}All` as const));
        return (
          <Button
            size="sm"
            variant={decision === "keep" ? "outline" : "ghost"}
            aria-label={label && t("changeReview.action", { action: text(), label: label() })}
            aria-describedby={noteId?.()}
            loading={shown().some(({ id, saving }) => saving && ids().includes(id))}
            onClick={(event) => decide(decision, ids(), event)}
          >
            {text()}
          </Button>
        );
      }}
    </For>
  );

  return (
    <section
      {...rest}
      ref={[props.ref, (element) => (root = element)]}
      class={["culmen-change-review", props.class]}
      tabindex="-1"
      aria-labelledby={titleId}
    >
      <div class="culmen-change-review__header">
        <p class="culmen-change-review__title" id={titleId} role="status" ref={waitingSpeaker}>
          {props.title ??
            (waiting().length > 0
              ? t("changeReview.waiting", { count: waiting().length })
              : t("changeReview.done"))}
        </p>
        <Show when={waiting().length > 1}>
          <div class="culmen-change-review__all">
            {buttons(() => waiting().map(({ id }) => id))}
          </div>
        </Show>
      </div>
      <p class="culmen-change-review__problems" role="status" ref={problemSpeaker}>
        {changeProblems(waiting(), t, noteOf)}
      </p>
      <Show when={shown().length > 0}>
        <ul class="culmen-change-review__changes">
          <For each={shown()} keyed={({ id }) => id}>
            {(change) => (
              <li
                class="culmen-change-review__change"
                data-status={change().status}
                data-problem={isWaiting(change()) && change().problem ? "" : undefined}
              >
                <p class="culmen-change-review__label">
                  {change().label}
                  <Show when={change().by.name}>
                    {(name) => <span class="culmen-change-review__by">{name()}</span>}
                  </Show>
                </p>
                <p class="culmen-change-review__values">
                  <del class="culmen-change-review__before">{show(change().before, change())}</del>
                  <ins class="culmen-change-review__after">{show(change().after, change())}</ins>
                </p>
                <Show when={noteOf(change())}>
                  {(note) => (
                    <p class="culmen-change-review__note" id={`${titleId}-${change().id}`}>
                      {note()}
                    </p>
                  )}
                </Show>
                <Show when={isWaiting(change())}>
                  <div class="culmen-change-review__actions">
                    {buttons(
                      () => [change().id],
                      () => change().label,
                      () => (change().problem ? `${titleId}-${change().id}` : undefined),
                    )}
                  </div>
                </Show>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </section>
  );
}
