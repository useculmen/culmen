import type { columnsMessages } from "../../messages/columns.ts";
import type { TranslateGroup } from "../../translate.ts";
import { fitWidth, type ArrangedColumn, type ColumnAction, type ColumnChoice } from "./arrange.ts";

export type ColumnTranslate = TranslateGroup<typeof columnsMessages>;

export const columnActionLabels = {
  "move-before": "columns.moveBefore",
  "move-after": "columns.moveAfter",
  narrower: "columns.narrower",
  wider: "columns.wider",
  "reset-width": "columns.resetWidth",
} as const satisfies Record<ColumnAction, keyof typeof columnsMessages>;

export interface ColumnMenuChoice extends ColumnChoice {
  label: (typeof columnActionLabels)[ColumnAction];
}

const mirrored: Partial<Record<ColumnAction, ColumnAction>> = {
  "move-before": "move-after",
  "move-after": "move-before",
};

export const columnMenuChoices = (
  choices: readonly ColumnChoice[],
  rtl: boolean,
): ColumnMenuChoice[] => {
  const labeled = choices.map((choice) => ({
    ...choice,
    label: columnActionLabels[rtl ? (mirrored[choice.id] ?? choice.id) : choice.id],
  }));
  const [first, second, ...others] = labeled;
  const swaps = rtl && first?.id === "move-before" && second;
  return swaps ? [second, first, ...others] : labeled;
};

interface NamedColumn extends ArrangedColumn {
  header: string;
}

export const columnMovedText = (
  shown: readonly NamedColumn[],
  key: string,
  t: ColumnTranslate,
): string => {
  const at = shown.findIndex((column) => column.key === key);
  return t("columns.moved", {
    column: shown[at]?.header ?? "",
    position: at + 1,
    total: shown.length,
  });
};

export const columnResizedText = (
  column: NamedColumn,
  narrower: boolean,
  to: number | null,
  t: ColumnTranslate,
): string => {
  const name = { column: column.header };
  if (to === null) return t("columns.widthReset", name);
  if (narrower)
    return t(to <= fitWidth(column, 0) ? "columns.narrowest" : "columns.madeNarrower", name);
  return t(
    to >= fitWidth(column, Number.MAX_SAFE_INTEGER) ? "columns.widest" : "columns.madeWider",
    name,
  );
};
