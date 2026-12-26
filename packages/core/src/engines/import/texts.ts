import { dataImportMessages } from "../../messages/data-import.ts";
import type { TranslateGroup } from "../../translate.ts";
import {
  describeProblem,
  formTexts,
  type FieldProblem,
  type FormTranslate,
} from "../form/values.ts";

export const importTexts = { ...formTexts, ...dataImportMessages } as const;

export type ImportTranslate = TranslateGroup<typeof importTexts>;

type ImportText = Extract<keyof typeof dataImportMessages, `dataImport.problem.${string}`>;

export type CellProblem = FieldProblem | { message: ImportText; row?: number };

export const roundedProblem = "dataImport.problem.rounded" satisfies ImportText;

export const describeCellProblem = (problem: CellProblem, t: ImportTranslate): string =>
  problem.message.startsWith("dataImport.")
    ? t(problem.message as "dataImport.problem.sameAs", {
        row: ("row" in problem ? problem.row : undefined) ?? 0,
      })
    : describeProblem(problem as FieldProblem, t as FormTranslate);
