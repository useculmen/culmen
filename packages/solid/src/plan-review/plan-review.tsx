import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  merge,
  omit,
  Show,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  comparePlans,
  countPlanChanges,
  planChoices,
  planReviewMessages,
  type ChangeDetails,
  type ComparedStep,
  type PlanAnswer,
  type PlanChoice,
  type PlanComment,
  type PlanStepChange,
  type PlanVersion,
  type SpecProps,
} from "@culmen/core";
import type { ApprovalDecision, ApprovalOption } from "@culmen/core/engines/runs";
import type spec from "@culmen/core/specs/plan-review";
import { createDrafts, type AddHandler } from "../annotations/drafts.ts";
import { Threads, type SettleHandler } from "../annotations/threads.tsx";
import { Button, type ButtonVariant } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { createSpeaker } from "../speaker.ts";

type PlanReviewSpecProps = SpecProps<typeof spec>;

export interface NewPlanComment {
  body: string;
  version: number;
  stepId?: string;
}

export type PlanAnswerReason = `${ApprovalDecision}-press`;

export interface PlanReviewProps
  extends
    PlanReviewSpecProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof PlanReviewSpecProps | "title" | "children"> {
  title: string;
  versions: readonly PlanVersion[];
  comments?: readonly PlanComment[];
  options?: readonly ApprovalOption[];
  decision?: ApprovalDecision;
  seen?: number;
  shown?: number;
  defaultShown?: number;
  onShownChange?: (version: number, details: ChangeDetails<"trigger-press">) => void;
  onAnswer?: (answer: PlanAnswer, details: ChangeDetails<PlanAnswerReason>) => void;
  onAdd?: AddHandler<NewPlanComment>;
  onResolve?: SettleHandler;
  onReopen?: SettleHandler;
  onRetry?: () => void;
}

interface About {
  stepId?: string;
  label?: string;
  version: number;
}

const variants = {
  approve: "solid",
  revise: "outline",
  deny: "ghost",
} as const satisfies Record<ApprovalDecision, ButtonVariant>;

const decided = {
  approve: "planReview.approved",
  revise: "planReview.revised",
  deny: "planReview.denied",
} as const satisfies Record<ApprovalDecision, string>;

const isSameStep = (target: object, { stepId }: About) =>
  ("stepId" in target ? target.stepId : undefined) === stepId;

export function PlanReview(props: PlanReviewProps) {
  const { t, locale } = useMessages(planReviewMessages);
  const statusSpeaker = createSpeaker();
  const newerSpeaker = createSpeaker();
  const merged = merge({ status: "open" } as const, props);
  const rest = omit(
    merged,
    "status",
    "title",
    "versions",
    "comments",
    "options",
    "decision",
    "seen",
    "shown",
    "defaultShown",
    "onShownChange",
    "onAnswer",
    "onAdd",
    "onResolve",
    "onReopen",
    "onRetry",
    "class",
  );
  const id = createUniqueId();
  const newest = createMemo(() =>
    props.versions.reduce((last, { version }) => Math.max(last, version), 0),
  );
  const [own, setOwn] = createSignal<number>((last) => last || (props.defaultShown ?? newest()));
  const [note, setNote] = createSignal("");
  const [needsNote, setNeedsNote] = createSignal(false);
  let summary!: HTMLParagraphElement;
  let status!: HTMLParagraphElement;
  let hadFocus = false;

  const shown = () => props.shown ?? own();
  const newer = () => newest() > shown();
  const stepsOf = (version: number | undefined) =>
    props.versions.find((other) => other.version === version)?.steps;

  const plan = createMemo<{
    version: number;
    steps: NonNullable<ReturnType<typeof stepsOf>>;
    before?: { version: number; steps: NonNullable<ReturnType<typeof stepsOf>> };
  }>((last) => {
    const version = shown();
    if (last && last.version === version) return { ...last, steps: stepsOf(version) ?? last.steps };
    const steps = stepsOf(version) ?? [];
    if (last && last.version > 0 && last.version < version)
      return { version, steps, before: { version: last.version, steps: last.steps } };
    return { version, steps };
  });
  const before = createMemo(() => {
    const passed = plan().before;
    if (passed) return passed;
    const steps = stepsOf(props.seen);
    return steps && props.seen !== undefined && props.seen < plan().version
      ? { version: props.seen, steps }
      : undefined;
  });
  const steps = createMemo(() => comparePlans(before()?.steps, plan().steps));
  const stepIds = createMemo(() => new Set(steps().map((step) => step.id)));
  const isWhole = ({ stepId }: { stepId?: string }) =>
    stepId === undefined || !stepIds().has(stepId);

  const comments = () => props.comments ?? [];
  const drafts = createDrafts<About>(
    comments,
    () => {
      const add = props.onAdd;
      return (
        add &&
        (({ body, version, stepId }, details) =>
          add({ body, version, ...(stepId !== undefined && { stepId }) }, details))
      );
    },
    isSameStep,
  );
  const ready = createMemo(() => comments().filter(({ resolved, saving }) => !resolved && !saving));
  const unsent = createMemo(
    () => drafts.drafts().filter(({ body, sent }) => !sent && body.trim() !== "").length,
  );

  const retry = () => (merged.status === "failed" ? props.onRetry : undefined);
  const asks = createMemo(
    () =>
      props.onAnswer !== undefined &&
      retry() === undefined &&
      ["open", "sending", "failed"].includes(merged.status),
  );
  const choices = createMemo(() => planChoices(props.options));
  const canRevise = () => choices().some(({ decision }) => decision === "revise");
  const isBlocked = (decision: ApprovalDecision) =>
    merged.status === "sending" || (decision === "approve" && (newer() || newest() === 0));

  createEffect(
    () => merged.status,
    (next) => {
      if (next === "answered") setNote("");
    },
  );
  createEffect(
    () => merged.status === "answered" || ready().length > 0,
    (isSettled) => {
      if (isSettled) setNeedsNote(false);
    },
  );
  createEffect(asks, (isAsking) => {
    if (isAsking || !hadFocus) return;
    hadFocus = false;
    queueMicrotask(() => {
      if (document.activeElement === document.body) status.focus();
    });
  });

  const show = (event: Event) => {
    const version = newest();
    const details = changeFrom("trigger-press", event);
    props.onShownChange?.(version, details);
    if (details.canceled) return;
    setOwn(version);
    summary.focus();
  };

  let answers: HTMLDivElement | undefined;
  const answer = ({ id: optionId, decision }: PlanChoice, event: Event) => {
    if (isBlocked(decision)) return;
    const written = note().trim();
    const sent = ready().map((comment) => comment.id);
    if (decision === "revise" && written === "" && sent.length === 0) {
      setNeedsNote(true);
      answers?.querySelector("textarea")?.focus();
      return;
    }
    props.onAnswer?.(
      {
        version: shown(),
        decision,
        ...(optionId !== undefined && { optionId }),
        ...(written !== "" && { note: written }),
        ...(decision === "revise" && sent.length > 0 && { comments: sent }),
      },
      changeFrom(`${decision}-press`, event),
    );
  };

  const changeText = (change: PlanStepChange, step: ComparedStep) =>
    change === "moved"
      ? t("planReview.moved", { place: step.before!.place })
      : t(`planReview.${change}`);

  const listed = (texts: readonly string[]) =>
    new Intl.ListFormat(locale(), { type: "unit", style: "short" }).format(texts);

  const changes = () => {
    const base = before();
    if (!base) return undefined;
    const counts = countPlanChanges(steps());
    return counts.length === 0
      ? t("planReview.same", { version: base.version })
      : t("planReview.since", {
          version: base.version,
          changes: listed(
            counts.map(([change, count]) => t(`planReview.${change}Count`, { count })),
          ),
        });
  };

  const stateText = () => {
    if (merged.status === "answered")
      return t(props.decision ? decided[props.decision] : "planReview.answered");
    if (merged.status === "failed")
      return t(props.decision ? `planReview.${props.decision}Failed` : "planReview.failed");
    return merged.status === "open" ? undefined : t(`planReview.${merged.status}`);
  };

  const commentButton = (name: () => string, about: () => About) => (
    <Show when={props.onAdd}>
      <Button
        class="culmen-plan-review__comment"
        variant="ghost"
        size="sm"
        aria-label={name()}
        onClick={(event) => drafts.open(about(), event.currentTarget)}
      >
        {t("planReview.comment")}
      </Button>
    </Show>
  );

  const threads = (isHere: (target: { stepId?: string }) => boolean) => (
    <Threads
      items={comments().filter(isHere)}
      drafts={drafts}
      isDraftHere={isHere}
      quoteOf={({ stepId, label }) =>
        stepId !== undefined && !stepIds().has(stepId) ? label : undefined
      }
      onResolve={props.onResolve}
      onReopen={props.onReopen}
    />
  );

  return (
    <section
      {...rest}
      class={["culmen-plan-review", merged.class]}
      aria-labelledby={`${id}-title`}
      data-status={merged.status}
    >
      <div class="culmen-plan-review__header">
        <p class="culmen-plan-review__title" id={`${id}-title`}>
          {merged.title}
        </p>
        <Show when={shown() > 0}>
          <span class="culmen-plan-review__version">
            {t("planReview.version", { version: shown() })}
          </span>
        </Show>
      </div>
      <p
        class="culmen-plan-review__status"
        role="status"
        tabindex="-1"
        ref={[(element) => (status = element), statusSpeaker]}
      >
        {stateText()}
      </p>
      <Show when={retry()}>
        {(onRetry) => (
          <Button
            class="culmen-plan-review__retry"
            variant="outline"
            size="sm"
            onClick={() => {
              status.focus();
              onRetry()();
            }}
          >
            {t("planReview.retry")}
          </Button>
        )}
      </Show>
      <div
        class="culmen-plan-review__newer"
        role="status"
        data-shown={newer() ? "" : undefined}
        ref={newerSpeaker}
      >
        <Show when={newer()}>
          <p class="culmen-plan-review__notice" id={`${id}-newer`}>
            {t("planReview.newer", { version: newest() })}
          </p>
          <Button class="culmen-plan-review__show" variant="outline" size="sm" onClick={show}>
            {t("planReview.show", { version: newest() })}
          </Button>
        </Show>
      </div>
      <p class="culmen-plan-review__summary" tabindex="-1" ref={summary}>
        {changes()}
      </p>
      <ol class="culmen-plan-review__steps">
        <For each={steps()} keyed={(step) => step.id}>
          {(step) => (
            <li
              class="culmen-plan-review__step"
              data-changes={step().changes.join(" ") || undefined}
            >
              <div class="culmen-plan-review__row">
                <span class="culmen-plan-review__place">{step().place}</span>
                <Show
                  when={step().place === undefined}
                  fallback={<span class="culmen-plan-review__label">{step().label}</span>}
                >
                  <del class="culmen-plan-review__label">{step().label}</del>
                </Show>
                <Show when={step().place}>
                  {(place) =>
                    commentButton(
                      () => t("planReview.commentOnStep", { place: place(), label: step().label }),
                      () => ({ stepId: step().id, label: step().label, version: shown() }),
                    )
                  }
                </Show>
              </div>
              <Show when={step().changes.length > 0}>
                <p class="culmen-plan-review__changes">
                  {listed(step().changes.map((change) => changeText(change, step())))}
                </p>
              </Show>
              <Show when={step().changes.includes("reworded")}>
                <p class="culmen-plan-review__before">
                  {t("planReview.before", { label: step().before!.label })}
                </p>
              </Show>
              {threads((target) => target.stepId === step().id)}
            </li>
          )}
        </For>
      </ol>
      <div class="culmen-plan-review__whole">
        <div class="culmen-plan-review__row">
          <span class="culmen-plan-review__label">{t("planReview.whole")}</span>
          {commentButton(
            () => t("planReview.commentOnPlan"),
            () => ({ version: shown() }),
          )}
        </div>
        {threads(isWhole)}
      </div>
      <Show when={asks() || (props.onAnswer && note().trim() !== "")}>
        <div
          class="culmen-plan-review__answer"
          ref={answers}
          onFocusIn={() => (hadFocus = true)}
          onFocusOut={({ relatedTarget }) => {
            if (relatedTarget) hadFocus = answers?.contains(relatedTarget as Node) ?? false;
          }}
        >
          <TextArea
            label={t("planReview.note")}
            size="sm"
            rows="2"
            value={note()}
            invalid={needsNote()}
            error={needsNote() ? t("planReview.needsNote") : undefined}
            onValueChange={(value) => {
              setNote(value);
              setNeedsNote(false);
            }}
          />
          <Show when={asks()}>
            <Show when={canRevise() && ready().length > 0}>
              <p class="culmen-plan-review__count" id={`${id}-count`}>
                {t("planReview.comments", { count: ready().length })}
              </p>
            </Show>
            <Show when={unsent() > 0}>
              <p class="culmen-plan-review__unsent">
                {t("planReview.unsent", { count: unsent() })}
              </p>
            </Show>
            <div class="culmen-plan-review__choices">
              <For each={choices()} keyed={false}>
                {(choice) => (
                  <Button
                    class="culmen-plan-review__choice"
                    variant={choice().lasting ? "outline" : variants[choice().decision]}
                    size="sm"
                    aria-disabled={isBlocked(choice().decision) ? "true" : undefined}
                    aria-describedby={
                      choice().decision === "approve" && newer()
                        ? `${id}-newer`
                        : choice().decision === "revise" && ready().length > 0
                          ? `${id}-count`
                          : undefined
                    }
                    onClick={(event) => answer(choice(), event)}
                  >
                    {choice().label ?? t(`planReview.${choice().decision}`)}
                    <Show when={choice().lasting}>
                      {" "}
                      <span class="culmen-plan-review__lasting">{t("planReview.lasting")}</span>
                    </Show>
                  </Button>
                )}
              </For>
            </div>
          </Show>
        </div>
      </Show>
    </section>
  );
}
