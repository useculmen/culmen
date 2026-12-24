"use client";

import {
  announceTitle,
  changeProblems,
  changeReviewMessages,
  createChangeFocus,
  whenFocusLeaves,
  type ChangeDecision,
} from "@culmen/core";
import {
  changeNote,
  isWaiting,
  showChangeValue,
  type StagedChange,
  type StagedChanges,
} from "@culmen/core/engines/operate";
import { changeFrom } from "@culmen/core/controls";
import {
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { useSpeaker } from "../speak.ts";
import { useKept } from "../use-kept.ts";
import type { ChangeReviewProps, GivenChanges, ReviewProps } from "./types.ts";

const decisions = ["undo", "keep"] as const;

const speech = () => ({});

interface RowProps {
  id: string;
  status: StagedChange["status"];
  label: string;
  by: string | undefined;
  before: string;
  after: string;
  note: string | undefined;
  noteId: string;
  hasProblem: boolean;
  isOpen: boolean;
  isSaving: boolean;
  onDecide: (decision: ChangeDecision, ids: readonly string[], event: MouseEvent) => void;
}

const Row = memo(function Row({
  id,
  status,
  label,
  by,
  before,
  after,
  note,
  noteId,
  hasProblem,
  isOpen,
  isSaving,
  onDecide,
}: RowProps) {
  const { t } = useMessages(changeReviewMessages);
  return (
    <li
      className="culmen-change-review__change"
      data-status={status}
      data-problem={isOpen && hasProblem ? "" : undefined}
    >
      <p className="culmen-change-review__label">
        {label}
        {by && <span className="culmen-change-review__by">{by}</span>}
      </p>
      <p className="culmen-change-review__values">
        <del className="culmen-change-review__before">{before}</del>
        <ins className="culmen-change-review__after">{after}</ins>
      </p>
      {note && (
        <p className="culmen-change-review__note" id={noteId}>
          {note}
        </p>
      )}
      {isOpen && (
        <div className="culmen-change-review__actions">
          {decisions.map((decision) => {
            const action = t(`changeReview.${decision}`);
            return (
              <Button
                key={decision}
                size="sm"
                variant={decision === "keep" ? "outline" : "ghost"}
                aria-label={t("changeReview.action", { action, label })}
                aria-describedby={hasProblem ? noteId : undefined}
                loading={isSaving}
                onClick={(event) => onDecide(decision, [id], event)}
              >
                {action}
              </Button>
            );
          })}
        </div>
      )}
    </li>
  );
});

const waitingIn = (staged: StagedChanges) =>
  staged.changes().filter((change) => change.by.kind === "agent" && isWaiting(change));

function StagedReview({
  staged,
  format,
  onFocus,
  onBlur,
  ref,
  ...rest
}: ReviewProps & { staged: StagedChanges }) {
  const [waiting, setWaiting] = useState(() => waitingIn(staged));
  const [isInUse, setInUse] = useState(false);
  useEffect(() => {
    const follow = () => setWaiting(waitingIn(staged));
    follow();
    return staged.subscribe(follow);
  }, [staged]);
  const isShown = waiting.length > 0 || isInUse;
  const root = useRef<HTMLElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const wasShown = useRef(isShown);
  useEffect(() => {
    if (isShown && !wasShown.current) announceTitle(root.current!);
    wasShown.current = isShown;
  }, [isShown]);
  useEffect(() => {
    if (isInUse && document.activeElement === document.body) root.current?.focus();
  });
  if (!isShown) return null;
  return (
    <Review
      {...rest}
      ref={attach}
      changes={waiting}
      format={(value, change) => format?.(value, change) ?? staged.text(value, change)}
      onKeep={(ids) => void staged.keep(ids)}
      onUndo={(ids) => void staged.undo(ids)}
      onFocus={(event) => {
        onFocus?.(event);
        setInUse(true);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        whenFocusLeaves(event.currentTarget, event.target, () => setInUse(false));
      }}
    />
  );
}

export function ChangeReview({ staged, ...rest }: ChangeReviewProps) {
  return staged ? (
    <StagedReview {...rest} staged={staged} />
  ) : (
    <Review {...(rest as ReviewProps & GivenChanges)} />
  );
}

function Review({
  changes,
  title,
  format,
  onKeep,
  onUndo,
  className,
  ref,
  ...rest
}: ReviewProps & GivenChanges) {
  const { t } = useMessages(changeReviewMessages);
  const titleId = useId();
  const waitingLine = useSpeaker<HTMLParagraphElement>(speech);
  const problemLine = useSpeaker<HTMLParagraphElement>(speech);
  const root = useRef<HTMLElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const [focus] = useState(createChangeFocus);
  const shown = useMemo(() => changes.filter(({ by }) => by.kind === "agent"), [changes]);
  const waiting = useMemo(() => shown.filter(isWaiting), [shown]);
  const keptShown = useKept(shown);
  const show = (value: unknown, change: StagedChange) =>
    format?.(value, change) ?? showChangeValue(value, t);
  const noteOf = (change: StagedChange) => changeNote(change, t, show);

  const latest = useRef({ waiting, onKeep, onUndo });
  useLayoutEffect(() => {
    latest.current = { waiting, onKeep, onUndo };
  });
  const decide = useCallback(
    (decision: ChangeDecision, ids: readonly string[], event: MouseEvent) => {
      focus.decide(decision, ids, latest.current.waiting);
      const callback = decision === "keep" ? latest.current.onKeep : latest.current.onUndo;
      callback(ids, changeFrom("press", event.nativeEvent));
    },
    [focus],
  );

  useLayoutEffect(() => {
    focus.follow(
      root.current!,
      keptShown.map(({ id }) => id),
      keptShown.filter(isWaiting),
    );
  }, [focus, keptShown]);

  return (
    <section
      {...rest}
      ref={attach}
      className={classes("culmen-change-review", className)}
      tabIndex={-1}
      aria-labelledby={titleId}
    >
      <div className="culmen-change-review__header">
        <p className="culmen-change-review__title" id={titleId} role="status" ref={waitingLine}>
          {title ??
            (waiting.length > 0
              ? t("changeReview.waiting", { count: waiting.length })
              : t("changeReview.done"))}
        </p>
        {waiting.length > 1 && (
          <div className="culmen-change-review__all">
            {decisions.map((decision) => (
              <Button
                key={decision}
                size="sm"
                variant={decision === "keep" ? "outline" : "ghost"}
                loading={waiting.some(({ saving }) => saving)}
                onClick={(event) =>
                  decide(
                    decision,
                    waiting.map(({ id }) => id),
                    event,
                  )
                }
              >
                {t(`changeReview.${decision}All`)}
              </Button>
            ))}
          </div>
        )}
      </div>
      <p className="culmen-change-review__problems" role="status" ref={problemLine}>
        {changeProblems(waiting, t, noteOf)}
      </p>
      {shown.length > 0 && (
        <ul className="culmen-change-review__changes">
          {shown.map((change) => (
            <Row
              key={change.id}
              id={change.id}
              status={change.status}
              label={change.label}
              by={change.by.name}
              before={show(change.before, change)}
              after={show(change.after, change)}
              note={noteOf(change)}
              noteId={`${titleId}-${change.id}`}
              hasProblem={change.problem !== undefined}
              isOpen={isWaiting(change)}
              isSaving={change.saving}
              onDecide={decide}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
