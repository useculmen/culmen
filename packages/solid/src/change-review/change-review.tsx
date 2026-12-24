import { createEffect, createMemo, createUniqueId, For, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { changeReviewMessages, type ChangeDetails } from "@culmen/core";
import {
  changeNote,
  isWaiting,
  showChangeValue,
  type StagedChange,
} from "@culmen/core/engines/operate";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";

type Decision = "undo" | "keep";

export interface ChangeReviewProps extends Omit<
  JSX.HTMLAttributes<HTMLElement>,
  "children" | "title"
> {
  changes: readonly StagedChange[];
  title?: string | undefined;
  format?: (value: unknown, change: StagedChange) => string;
  onKeep: (ids: readonly string[], details: ChangeDetails) => void;
  onUndo: (ids: readonly string[], details: ChangeDetails) => void;
}

export function ChangeReview(props: ChangeReviewProps) {
  const { t } = useMessages(changeReviewMessages);
  const waitingSpeaker = createSpeaker();
  const problemSpeaker = createSpeaker();
  const rest = omit(props, "changes", "title", "format", "onKeep", "onUndo", "class");
  const titleId = createUniqueId();
  let root!: HTMLElement;
  let decided: { ids: readonly string[]; next: string[]; decision: Decision } | undefined;
  const shown = createMemo(() => props.changes.filter(({ by }) => by.kind === "agent"));
  const waiting = createMemo(() => shown().filter(isWaiting));
  const show = (value: unknown, change: StagedChange) =>
    props.format?.(value, change) ?? showChangeValue(value, t);

  const noteOf = (change: StagedChange) => changeNote(change, t, show);

  const problems = () =>
    waiting()
      .filter(({ problem, saving }) => problem && !saving)
      .map((change) =>
        t("changeReview.problem", {
          label: change.label,
          problem: (noteOf(change) ?? "").replace(/[.!?。]$/, ""),
        }),
      )
      .join(" ");

  const decide = (decision: Decision, ids: readonly string[], event: Event) => {
    const left = waiting().map(({ id }) => id);
    const at = left.indexOf(ids[0]!);
    const next = [...left.slice(at), ...left.slice(0, at).toReversed()].filter(
      (id) => !ids.includes(id),
    );
    decided = { ids, next, decision };
    const callback = decision === "keep" ? props.onKeep : props.onUndo;
    callback(ids, changeFrom("press", event));
  };

  createEffect(
    () => ({
      left: waiting().map(({ id, saving }) => ({ id, saving })),
      ids: shown().map(({ id }) => id),
    }),
    ({ left, ids: all }) => {
      if (!decided) return;
      const { ids, next, decision } = decided;
      const own = left.filter(({ id }) => ids.includes(id));
      if (own.some(({ saving }) => saving)) return;
      decided = undefined;
      if (document.activeElement !== document.body) return;
      const target = own[0]?.id ?? next.find((id) => left.some((change) => change.id === id));
      const rows = root.querySelectorAll("li");
      const actions = rows[all.indexOf(target ?? "")]?.querySelector(
        ".culmen-change-review__actions",
      );
      const button = decision === "undo" ? actions?.firstElementChild : actions?.lastElementChild;
      ((button as HTMLElement | null | undefined) ?? root).focus();
    },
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
      ref={root}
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
        {problems()}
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
