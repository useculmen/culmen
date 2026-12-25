import type { ExportColumn, ExportTable, ExportValue, ExportWriter } from "./index.ts";
import { dayText, guardFormula, isUsable } from "./values.ts";

const needsQuotes = /[",;\t\r\n]|^ | $/;

const quoted = (text: string) =>
  needsQuotes.test(text) ? `"${text.replaceAll('"', '""')}"` : text;

const field = (value: ExportValue, { type }: ExportColumn) => {
  if (value === null || !isUsable(value)) return "";
  if (value instanceof Date) return type === "date" ? dayText(value) : value.toISOString();
  return typeof value === "string" ? quoted(guardFormula(value)) : String(value);
};

export const createCsvWriter = ({ columns }: ExportTable): ExportWriter => {
  const encoder = new TextEncoder();
  const line = (cells: readonly ExportValue[]) => {
    const fields = columns.map((column, at) => field(cells[at] ?? null, column));
    return `${fields.length === 1 && fields[0] === "" ? '""' : fields.join(",")}\r\n`;
  };
  const parts = [encoder.encode(`\uFEFF${line(columns.map(({ header }) => header))}`)];
  return {
    write: async (rows) => {
      const records = rows.filter(({ kind }) => kind === undefined);
      parts.push(encoder.encode(records.map(({ cells }) => line(cells)).join("")));
    },
    finish: async () => ({
      file: new Blob(parts, { type: "text/csv;charset=utf-8" }),
      cutCells: 0,
    }),
  };
};
