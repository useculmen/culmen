import { pickedDateFormat } from "../../date-format.ts";
import type { ganttMessages } from "../../messages/gantt.ts";
import type { TranslateGroup } from "../../translate.ts";
import type { DaySpan } from "./days.ts";
import { plainSpaces } from "./plain-spaces.ts";
import type { TaskBlock, TaskMoves, TaskPreview } from "./task-moves.ts";
import type { PlannedTask, TaskPlan } from "./task-plan.ts";
import type { GanttTask, TaskMoveRequest } from "./tasks.ts";

const labelOf = (plan: TaskPlan<GanttTask>, id: string) => plan.row(id)?.task.label ?? id;

export const createGanttText = (t: TranslateGroup<typeof ganttMessages>, locale?: string) => {
  const dates = pickedDateFormat(locale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  const names = (plan: TaskPlan<GanttTask>, ids: readonly string[]) => {
    const labels = ids.map((id) => labelOf(plan, id));
    return labels.length <= 3
      ? new Intl.ListFormat(locale).format(labels)
      : t("gantt.others", { names: labels.slice(0, 2).join(", "), count: labels.length - 2 });
  };
  const when = (span: DaySpan | undefined) =>
    span
      ? plainSpaces(dates.formatRange(span.start * 86_400_000, (span.end - 1) * 86_400_000))
      : t("gantt.noDates");
  const alsoMoves = (plan: TaskPlan<GanttTask>, others: readonly string[]) =>
    t("gantt.alsoMoves", { tasks: names(plan, others) });
  return {
    when,
    alsoMoves,
    blocked: (plan: TaskPlan<GanttTask>, { task, by }: TaskBlock) =>
      t("gantt.blocked", { task: labelOf(plan, task), tasks: names(plan, by) }),
    question: (plan: TaskPlan<GanttTask>, preview: TaskPreview<GanttTask>) =>
      t("gantt.question", {
        task: labelOf(plan, preview.task),
        when: when(preview.plan.row(preview.task)?.span),
        tasks: names(plan, preview.others),
      }),
    brief: (
      plan: TaskPlan<GanttTask>,
      { span }: PlannedTask<GanttTask>,
      waits: readonly string[],
    ) =>
      `${[when(span), waits.length > 0 && t("gantt.after", { tasks: names(plan, waits) })]
        .filter(Boolean)
        .join(", ")}, `,
    note: (
      plan: TaskPlan<GanttTask>,
      { span, startsBeforeEndOf: early, slack = 0, task: { progress } }: PlannedTask<GanttTask>,
      late: boolean,
    ) =>
      span
        ? [
            early.length > 0 && t("gantt.early", { tasks: names(plan, early) }),
            late && t("gantt.late"),
            progress !== undefined &&
              t("gantt.done", {
                percent: new Intl.NumberFormat(locale, { style: "percent" }).format(progress / 100),
              }),
            slack > 0 ? t("gantt.spare", { count: slack }) : t("gantt.critical"),
          ]
            .filter(Boolean)
            .join(", ")
        : t("gantt.noDates"),
    spoken: (
      type: "grab" | "move" | "drop" | "cancel",
      moves: TaskMoves<GanttTask>,
      task: string,
      request: TaskMoveRequest | undefined,
    ) => {
      const { plan } = moves;
      const preview = moves.preview(request);
      const text = t(`gantt.${type}`, {
        task: labelOf(plan, task),
        when: when((preview?.plan ?? plan).row(task)?.span),
      });
      return type === "move" && preview && preview.others.length > 0
        ? `${text} ${alsoMoves(plan, preview.others)}`
        : text;
    },
  };
};

export type GanttText = ReturnType<typeof createGanttText>;
