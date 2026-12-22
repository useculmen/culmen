import type { changeReviewMessages } from "../../messages/change-review.ts";
import type { TranslateGroup } from "../../translate.ts";
import type { StagedChange } from "./staged.ts";

type Translate = TranslateGroup<typeof changeReviewMessages>;

export const showChangeValue = (value: unknown, t: Translate): string => {
  if (value === null || value === undefined || value === "") return t("changeReview.empty");
  if (typeof value === "boolean") return t(value ? "changeReview.on" : "changeReview.off");
  if (Array.isArray(value))
    return value.length > 0
      ? value.map((item) => showChangeValue(item, t)).join(", ")
      : t("changeReview.empty");
  if (value instanceof Date) return String(value.toJSON());
  return typeof value === "object" ? JSON.stringify(value) : String(value);
};

export const changeNote = (
  change: StagedChange,
  t: Translate,
  show: (value: unknown, change: StagedChange) => string,
): string | undefined => {
  const { status, covered, problem } = change;
  if (status === "undone") return t("changeReview.undone");
  if (covered) return t("changeReview.replaced");
  if (status === "kept") return t("changeReview.kept");
  if (problem?.status === "conflict")
    return t("changeReview.conflict", { value: show(problem.current, change) });
  return problem?.message;
};
