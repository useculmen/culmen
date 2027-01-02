import { toolCallGroupMessages } from "./messages/tool-call-group.ts";
import { toolCallMessages } from "./messages/tool-call.ts";
import { formatElapsed } from "./run-timeline.ts";
import { isToolCallSettled, type ToolCallStatus } from "./tool-call.ts";
import { translateGroup, type TranslateGroup } from "./translate.ts";

export interface GroupedToolCall {
  id: string;
  tool: string;
  status: ToolCallStatus;
}

export const toolCallOutcomes = ["waiting", "failed", "denied", "canceled"] as const;

export type ToolCallOutcome = (typeof toolCallOutcomes)[number];

export interface ToolCallGroupSummary {
  status: ToolCallStatus;
  label: string;
  activity: string | undefined;
  outcomes: readonly { status: ToolCallOutcome; label: string }[];
  problems: number;
  spoken: { problems: string; progress: string };
}

const mostPressing = [
  "waiting",
  "running",
  "preparing",
  "failed",
  "denied",
  "canceled",
  "done",
] as const satisfies readonly ToolCallStatus[];

export const groupedToolCallMessages = { ...toolCallMessages, ...toolCallGroupMessages };

export const summarizeToolCalls = (
  calls: readonly GroupedToolCall[],
  {
    duration,
    locale,
    t = translateGroup(groupedToolCallMessages, locale),
  }: {
    duration?: number | undefined;
    locale?: string | undefined;
    t?: TranslateGroup<typeof groupedToolCallMessages>;
  } = {},
): ToolCallGroupSummary => {
  const having = (status: ToolCallStatus) => calls.filter((call) => call.status === status);
  const list = (items: readonly string[]) =>
    new Intl.ListFormat(locale, { type: "unit", style: "short" }).format(items);
  const isSettled = calls.every(({ status }) => isToolCallSettled(status));
  const label = (unitDisplay: "narrow" | "long") =>
    list([
      t("toolCallGroup.steps", { count: calls.length }),
      ...(isSettled && duration !== undefined
        ? [formatElapsed(duration * 1000, locale, unitDisplay)]
        : []),
    ]);
  const running = having("running");
  const latest = running.at(-1);
  const preparing = having("preparing").at(-1);
  const activity = latest
    ? running.length === 1
      ? t("toolCallGroup.running", { tool: latest.tool })
      : t("toolCallGroup.runningMore", { tool: latest.tool, count: running.length - 1 })
    : preparing && t("toolCallGroup.preparing", { tool: preparing.tool });
  const outcomes = toolCallOutcomes.flatMap((status) => {
    const count = having(status).length;
    return count === 0 ? [] : [{ status, label: t(`toolCallGroup.${status}`, { count }) }];
  });
  const canceled = outcomes.flatMap((outcome) =>
    outcome.status === "canceled" ? [outcome.label] : [],
  );
  const problems = calls.filter(({ status }) => status === "failed" || status === "denied");
  const [first] = problems;
  return {
    status: mostPressing.find((status) => having(status).length > 0) ?? "done",
    label: label("narrow"),
    activity,
    outcomes,
    problems: problems.length,
    spoken: {
      problems:
        first && problems.length === 1
          ? `${first.tool}: ${t(`toolCall.${first.status}`)}`
          : list(
              outcomes
                .filter(({ status }) => status === "failed" || status === "denied")
                .map((outcome) => outcome.label),
            ),
      progress: isSettled
        ? list([label("long"), ...canceled])
        : activity
          ? list([label("long"), activity])
          : "",
    },
  };
};
