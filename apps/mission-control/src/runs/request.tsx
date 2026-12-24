import "@culmen/css/approval-request.css";
import "@culmen/css/plan-review.css";
import "@culmen/css/question.css";
import {
  isRequestOpen,
  planReviewRow,
  type Answer,
  type ApprovalDecision,
  type ApprovalOption,
  type ApprovalRequest as ApprovalRequestData,
  type RunRequest,
  type RunState,
} from "@culmen/core/engines/runs";
import { ApprovalRequest } from "@culmen/solid/approval-request";
import { PlanReview } from "@culmen/solid/plan-review";
import { Question } from "@culmen/solid/question";
import { createMemo, Match, Switch, useContext } from "solid-js";
import { showTime } from "../fleet/format.ts";
import { FleetContext } from "../fleet/fleet.ts";

export const openRequest = (run: RunState, chosen: string | null): RunRequest | undefined => {
  const open = run.requests.filter((entry) => isRequestOpen(entry, Date.now()));
  return (open.find(({ request }) => request.id === chosen) ?? open[0])?.request;
};

const choicesOf = ({ options }: ApprovalRequestData) => {
  const find = (decision: ApprovalDecision, isLasting?: boolean) =>
    options?.find(
      (option) =>
        option.decision === decision &&
        (isLasting === undefined || Boolean(option.lasting) === isLasting),
    );
  const once = find("approve", false);
  return {
    approve: once ?? find("approve"),
    always: once && find("approve", true),
    revise: find("revise"),
    deny: find("deny"),
  };
};

export const isPlan = (request: RunRequest | undefined) =>
  request?.kind === "approval" && request.about?.type === "plan";

export function OpenRequest(props: { run: RunState; request: RunRequest; onAnswered: () => void }) {
  const fleet = useContext(FleetContext);
  const review = createMemo(() =>
    isPlan(props.request)
      ? planReviewRow(fleet.state(), props.run.id, Date.now(), showTime)
      : undefined,
  );
  const approval = () => {
    const open = props.request;
    return open.kind === "approval" && !isPlan(open) ? open : undefined;
  };
  const question = () => {
    const open = props.request;
    return open.kind === "question" ? open : undefined;
  };
  const answer = (given: Answer) => {
    if (fleet.answer(props.run.id, props.request.id, given)) props.onAnswered();
  };
  const decide = (decision: ApprovalDecision, option?: ApprovalOption) =>
    answer({ kind: "approval", decision, ...(option && { optionId: option.id }) });
  return (
    <Switch>
      <Match when={review()}>
        {(plan) => (
          <PlanReview
            title={plan().title}
            versions={plan().versions}
            comments={plan().comments}
            {...(plan().options && { options: plan().options! })}
            onAnswer={(given) => answer({ kind: "approval", ...given })}
            onAdd={(comment) => void fleet.comment(props.run.id, comment)}
            onResolve={(id) => void fleet.settle(props.run.id, id, "comment.resolved")}
            onReopen={(id) => void fleet.settle(props.run.id, id, "comment.reopened")}
          />
        )}
      </Match>
      <Match when={approval()}>
        {(open) => {
          const choices = createMemo(() => choicesOf(open()));
          const more = createMemo(() => {
            const { approve, always, revise, deny } = choices();
            return {
              ...(approve && { approveLabel: approve.label }),
              ...(deny && { denyLabel: deny.label }),
              ...(always && {
                alwaysAllowLabel: always.label,
                onAlwaysAllow: () => decide("approve", choices().always),
              }),
              ...(revise && {
                reviseLabel: revise.label,
                onRevise: () => decide("revise", choices().revise),
              }),
            };
          });
          return (
            <ApprovalRequest
              {...more()}
              title={`${open().title}?`}
              risk={open().effect === "consequential" ? "high" : "low"}
              onApprove={() => decide("approve", choices().approve)}
              onDeny={() => decide("deny", choices().deny)}
            >
              {open().detail}
            </ApprovalRequest>
          );
        }}
      </Match>
      <Match when={question()}>
        {(open) => (
          <Question
            prompt={open().title}
            options={open().options}
            multiple={open().multiple ?? false}
            allowOther={open().other ?? false}
            onAnswer={(given) => answer({ kind: "question", ...given })}
          />
        )}
      </Match>
    </Switch>
  );
}
