import type { SpeechPriority } from "../../announce.ts";
import type { GridFilter } from "../../filter.ts";
import type { GridColumn } from "../grid/view.ts";
import type { ColumnFormat } from "./cell.ts";
import type { ImportField } from "./fields.ts";
import type { MatchedBy } from "./match.ts";
import { optionsOf } from "../form/values.ts";
import { importRowKeys, type ImportRow } from "./row-source.ts";
import {
  refusedRows,
  type ImportColumn,
  type ImportProblem,
  type ImportResult,
  type ImportState,
  type ImportStep,
} from "./session.ts";
import { importLimits, inMegabytes, type ImportLimits } from "./table.ts";
import type { ImportTranslate, importTexts } from "./texts.ts";

type Text = keyof typeof importTexts;

export const importStepTexts = {
  file: "dataImport.stepFile",
  match: "dataImport.stepMatch",
  fix: "dataImport.stepFix",
  result: "dataImport.stepResult",
} as const satisfies Record<ImportStep, Text>;

export const importSeparators = [
  { value: ",", text: "dataImport.comma" },
  { value: ";", text: "dataImport.semicolon" },
  { value: "\t", text: "dataImport.tab" },
  { value: "|", text: "dataImport.pipe" },
] as const satisfies readonly { value: string; text: Text }[];

export const dateOrders = [
  { value: "dmy", text: "dataImport.dayFirst" },
  { value: "mdy", text: "dataImport.monthFirst" },
] as const satisfies readonly { value: ColumnFormat["dateOrder"]; text: Text }[];

export const decimalMarks = [
  { value: ".", text: "dataImport.decimalPoint" },
  { value: ",", text: "dataImport.decimalComma" },
] as const satisfies readonly { value: ColumnFormat["decimal"]; text: Text }[];

export const importRemedies: Partial<
  Record<NonNullable<ImportState["reading"]["code"]>, "encoding" | "separator" | "header" | "retry">
> = {
  encoding: "encoding",
  binary: "encoding",
  brokenQuote: "separator",
  noRows: "header",
  unreadable: "retry",
};

export const onlyProblems: readonly GridFilter[] = [
  { key: importRowKeys.problem, operator: "not-empty", values: [] },
];

export const importFileTypes = [
  ".xlsx",
  ".csv",
  ".tsv",
  ".tab",
  ".txt",
  "text/csv",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
] as const;

export const describeFile = (
  fields: readonly ImportField[],
  limits: ImportLimits | undefined,
  t: ImportTranslate,
  locale: string | undefined,
): string => {
  const { maxRows, maxFileSize } = { ...importLimits, ...limits };
  const needed = fields.flatMap(({ required, label }) => (required ? [label] : []));
  return [
    ...(needed.length > 0
      ? [
          t("dataImport.needs", {
            fields: new Intl.ListFormat(locale, { type: "conjunction" }).format(needed),
          }),
        ]
      : []),
    t("dataImport.limits", { rows: maxRows, size: inMegabytes(maxFileSize, locale, Math.floor) }),
  ].join(" ");
};

export const importRowColumns = (
  columns: readonly Pick<ImportColumn, "field">[],
  fields: readonly ImportField[],
  t: ImportTranslate,
  { isWide, hasProblems }: { isWide: boolean; hasProblems: boolean },
): readonly GridColumn<ImportRow>[] => [
  {
    key: importRowKeys.number,
    header: t("dataImport.row"),
    type: "number",
    pin: "start",
    minWidth: 4,
    value: ({ number }) => number,
  },
  ...(hasProblems
    ? [
        {
          key: importRowKeys.problem,
          header: t("dataImport.problems"),
          minWidth: isWide ? 16 : 24,
          ...(isWide && { pin: "end" as const }),
          value: ({ problem }: ImportRow) => problem,
        },
      ]
    : []),
  ...columns.flatMap(({ field: name }): GridColumn<ImportRow>[] => {
    const field = fields.find((one) => one.name === name);
    if (!field) return [];
    return [
      {
        key: field.name,
        header: field.label,
        editable: true,
        value: ({ cells }) => cells[field.name] ?? "",
        ...(field.type === "choice" && { options: optionsOf(field).map(({ label }) => label) }),
      },
    ];
  }),
  {
    key: importRowKeys.skipped,
    header: t("dataImport.action"),
    minWidth: 8,
    editable: true,
    value: ({ isSkipped }) => String(isSkipped),
    options: [
      { value: "false", label: t("dataImport.willImport") },
      { value: "true", label: t("dataImport.willSkip") },
    ],
  },
];

const pinsFrom = 640;

export const watchWide = (element: HTMLElement, onChange: (isWide: boolean) => void) => {
  const observer = new ResizeObserver(() => onChange(element.clientWidth >= pinsFrom));
  observer.observe(element);
  return () => observer.disconnect();
};

const shownReplacements = 5;

export interface ImportReplacement {
  field: string;
  text: string;
  options: readonly string[] | undefined;
}

export const replacementsOf = (
  problem: ImportProblem,
  columns: readonly ImportColumn[],
  fields: readonly ImportField[],
): readonly ImportReplacement[] => {
  const field = fields.find(({ name }) => name === problem.field);
  const column = columns.find((one) => one.field === problem.field);
  if (!field || !column || field.unique) return [];
  const { isAmbiguous, dateOrder, decimal } =
    column.format ?? ({ isAmbiguous: false } as ColumnFormat);
  if (isAmbiguous && dateOrder === undefined && decimal === undefined) return [];
  const isChoice = field.type === "choice";
  return problem.values
    .filter(({ count }) => isChoice || count > 1)
    .slice(0, shownReplacements)
    .map(({ text }) => ({
      field: field.name,
      text,
      options: isChoice ? optionsOf(field).map(({ label }) => label) : undefined,
    }));
};

const matchTexts = {
  name: "dataImport.byName",
  alias: "dataImport.byAlias",
  values: "dataImport.byValues",
  saved: "dataImport.bySaved",
  person: "dataImport.byPerson",
  agent: "dataImport.byAgent",
} as const satisfies Record<MatchedBy, Text>;

const shownSample = 60;

export const describeSamples = (
  { samples }: Pick<ImportColumn, "samples">,
  t: ImportTranslate,
): string | undefined =>
  samples.length === 0
    ? undefined
    : t("dataImport.samples", {
        samples: samples
          .map((text) => (text.length > shownSample ? `${text.slice(0, shownSample)}…` : text))
          .join(", "),
      });

export const describeHidden = (
  { table, sheets }: Pick<ImportState, "table" | "sheets">,
  t: ImportTranslate,
): string | undefined => {
  const { hiddenRows = 0, hiddenColumns = 0 } = table ?? {};
  const found = [
    ...(hiddenRows > 0 ? [t("dataImport.hiddenRows", { count: hiddenRows })] : []),
    ...(hiddenColumns > 0 ? [t("dataImport.hiddenColumns", { count: hiddenColumns })] : []),
    ...(sheets && sheets.hidden > 0
      ? [t("dataImport.hiddenSheets", { count: sheets.hidden })]
      : []),
  ];
  return found.length > 0 ? found.join(" ") : undefined;
};

export const describeMatch = (
  { field, by }: Pick<ImportColumn, "field" | "by">,
  t: ImportTranslate,
): string | undefined => (by === undefined || field === undefined ? undefined : t(matchTexts[by]));

export const importedRows = (result: ImportResult): number => result.sent - refusedRows(result);

export const describeCounts = (
  { result, sending }: Pick<ImportState, "result" | "sending">,
  t: ImportTranslate,
): readonly string[] => {
  if (!result) {
    const unconfirmed = sending?.unconfirmed ?? 0;
    return sending?.status === "failed" && unconfirmed > 0
      ? [t("dataImport.unconfirmed", { count: unconfirmed })]
      : [];
  }
  const { updated, skipped, unsent, unconfirmed } = result;
  const refused = refusedRows(result);
  return [
    ...(updated > 0 ? [t("dataImport.updated", { count: updated })] : []),
    ...(refused > 0 ? [t("dataImport.refused", { count: refused })] : []),
    ...(skipped > 0 ? [t("dataImport.skipped", { count: skipped })] : []),
    ...(unsent > 0 ? [t("dataImport.unsent", { count: unsent })] : []),
    ...(unconfirmed > 0 ? [t("dataImport.unconfirmed", { count: unconfirmed })] : []),
  ];
};

const sentences = (texts: readonly (string | undefined)[]) =>
  texts
    .filter((text) => text !== undefined && text !== "")
    .map((text) => (/[.!?]$/u.test(text!) ? text! : `${text!}.`))
    .join(" ");

export const describeImport = (
  state: ImportState,
  t: ImportTranslate,
  isInList = false,
): { text: string; priority: SpeechPriority } | undefined => {
  const { step, reading, columns, table, checking, counts, sending, result } = state;
  if (sending) {
    if (sending.status === "running" || (isInList && sending.status !== "canceled"))
      return undefined;
    if (!result)
      return {
        text: sentences([t("dataImport.sendFailed"), ...describeCounts(state, t)]),
        priority: "now",
      };
    const isDone = result.status === "done";
    return {
      text: sentences([
        isDone ? undefined : t("dataImport.canceled"),
        t("dataImport.done", { count: importedRows(result) }),
        ...describeCounts(state, t),
      ]),
      priority: "next",
    };
  }
  if (reading.status === "failed" && reading.problem !== undefined)
    return { text: reading.problem, priority: "now" };
  if (step === "match" && table) {
    const read = t("dataImport.read", {
      count: table.rowCount,
      matched: columns.filter(({ field }) => field !== undefined).length,
      columns: columns.length,
    });
    const hidden = describeHidden(state, t);
    return { text: hidden === undefined ? read : sentences([read, hidden]), priority: "next" };
  }
  if (step === "fix" && checking.status === "done")
    return {
      text: sentences([
        counts.wrong > 0 ? t("dataImport.wrong", { count: counts.wrong }) : undefined,
        t("dataImport.ready", { count: counts.ready }),
      ]),
      priority: "next",
    };
  return undefined;
};

export const createImportSpeech = () => {
  let last: string | undefined;
  return (state: ImportState, t: ImportTranslate, isInList: boolean) => {
    if (state.reading.status === "running" || state.sending?.status === "running") last = undefined;
    const said = describeImport(state, t, isInList);
    if (!said || said.text === last) return undefined;
    last = said.text;
    return said;
  };
};
