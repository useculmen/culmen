"use client";

import {
  keepEqual,
  planAnswer,
  planChoices,
  planReviewMessages,
  type AnnotationDrafts,
  type PlanChoice,
} from "@culmen/core";
import type { ApprovalDecision } from "@culmen/core/engines/runs";
import { changeFrom } from "@culmen/core/controls";
import {
  memo,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type RefObject,
} from "react";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import type { PlanTarget } from "./plan-step.tsx";
import type { PlanReviewProps } from "./types.ts";

const variants = {
  approve: "solid",
  revise: "outline",
  deny: "ghost",
} as const satisfies Record<ApprovalDecision, string>;

interface ChoicesProps {
  id: string;
  options: PlanReviewProps["options"];
  isSending: boolean;
  isBehind: boolean;
  isEmpty: boolean;
  open: number;
  drafts: AnnotationDrafts<PlanTarget>;
  onChoose: (choice: PlanChoice, event: MouseEvent) => void;
}

function ChoiceButtons({
  id,
  options,
  isSending,
  isBehind,
  isEmpty,
  open,
  drafts,
  onChoose,
}: ChoicesProps) {
  const { t } = useMessages(planReviewMessages);
  const countUnsent = () =>
    drafts.all().filter(({ body, sent }) => !sent && body.trim() !== "").length;
  const unsent = useSyncExternalStore(drafts.subscribe, countUnsent, countUnsent);
  const choices = planChoices(options);
  const canRevise = choices.some(({ decision }) => decision === "revise");
  return (
    <>
      {canRevise && open > 0 && (
        <p className="culmen-plan-review__count" id={`${id}-count`}>
          {t("planReview.comments", { count: open })}
        </p>
      )}
      {unsent > 0 && (
        <p className="culmen-plan-review__unsent">{t("planReview.unsent", { count: unsent })}</p>
      )}
      <div className="culmen-plan-review__choices">
        {choices.map((choice, index) => {
          const { decision, label, lasting } = choice;
          const isBlocked = isSending || (decision === "approve" && (isBehind || isEmpty));
          return (
            <Button
              key={index}
              className="culmen-plan-review__choice"
              variant={lasting ? "outline" : variants[decision]}
              size="sm"
              aria-disabled={isBlocked ? "true" : undefined}
              aria-describedby={
                decision === "approve" && isBehind
                  ? `${id}-newer`
                  : decision === "revise" && open > 0
                    ? `${id}-count`
                    : undefined
              }
              onClick={(event) => {
                if (!isBlocked) onChoose(choice, event);
              }}
            >
              {label ?? t(`planReview.${decision}`)}
              {lasting && (
                <>
                  {" "}
                  <span className="culmen-plan-review__lasting">{t("planReview.lasting")}</span>
                </>
              )}
            </Button>
          );
        })}
      </div>
    </>
  );
}

const Choices = memo(
  ChoiceButtons,
  ({ options: before, ...rest }, { options, ...next }) =>
    keepEqual(before, options) === before &&
    (Object.keys(next) as (keyof typeof next)[]).every((name) => rest[name] === next[name]),
);

interface PlanAnswerFormProps extends Omit<ChoicesProps, "open" | "isSending" | "onChoose"> {
  status: NonNullable<PlanReviewProps["status"]>;
  canRetry: boolean;
  version: number;
  ready: readonly string[];
  statusLine: RefObject<HTMLElement | null>;
  onAnswer: NonNullable<PlanReviewProps["onAnswer"]> | undefined;
}

export function PlanAnswerForm({
  status,
  canRetry,
  version,
  ready,
  statusLine,
  onAnswer,
  ...choices
}: PlanAnswerFormProps) {
  const { t } = useMessages(planReviewMessages);
  const root = useRef<HTMLDivElement>(null);
  const hadFocus = useRef(false);
  const [note, setNote] = useState("");
  const [needsNote, setNeedsNote] = useState(false);
  const [lastStatus, setLastStatus] = useState(status);
  if (status !== lastStatus) {
    setLastStatus(status);
    if (status === "answered") setNote("");
  }
  if (needsNote && (status === "answered" || ready.length > 0)) setNeedsNote(false);
  const asks =
    onAnswer !== undefined && !canRetry && ["open", "sending", "failed"].includes(status);

  const choose = (choice: PlanChoice, event: MouseEvent) => {
    const answer = planAnswer(version, choice, note, ready);
    if (!answer) {
      setNeedsNote(true);
      root.current!.querySelector("textarea")!.focus();
      return;
    }
    onAnswer?.(answer, changeFrom(`${choice.decision}-press`, event.nativeEvent));
  };
  const latestChoose = useRef(choose);
  useLayoutEffect(() => {
    latestChoose.current = choose;
  });
  const onChoose = useCallback(
    (choice: PlanChoice, event: MouseEvent) => latestChoose.current(choice, event),
    [],
  );

  useLayoutEffect(() => {
    if (asks || !hadFocus.current) return;
    hadFocus.current = false;
    queueMicrotask(() => {
      if (document.activeElement === document.body) statusLine.current?.focus();
    });
  }, [asks, statusLine]);

  if (!asks && !(onAnswer && note.trim() !== "")) return null;
  return (
    <div
      className="culmen-plan-review__answer"
      ref={root}
      onFocus={() => {
        hadFocus.current = true;
      }}
      onBlur={({ currentTarget, relatedTarget }) => {
        if (relatedTarget) hadFocus.current = currentTarget.contains(relatedTarget);
      }}
    >
      <TextArea
        label={t("planReview.note")}
        size="sm"
        rows={2}
        submitShortcut={null}
        value={note}
        invalid={needsNote}
        error={needsNote ? t("planReview.needsNote") : undefined}
        onValueChange={(value) => {
          setNote(value);
          setNeedsNote(false);
        }}
      />
      {asks && (
        <Choices
          {...choices}
          isSending={status === "sending"}
          open={ready.length}
          onChoose={onChoose}
        />
      )}
    </div>
  );
}
