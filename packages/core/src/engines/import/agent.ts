import { createChange } from "../../change.ts";
import type { DataSpec } from "../../contract.ts";
import { defineAction, type AppState, type OfferedAction } from "../bridge/offers.ts";
import { toolNoun } from "../bridge/tool-noun.ts";
import type { Operator } from "../bridge/operator.ts";
import { optionsOf } from "../form/values.ts";
import { isWaiting } from "../operate/staged.ts";
import type { MatchedBy } from "./match.ts";
import type { ImportAgentAccess } from "./session.ts";

const mostAtOnce = 500;
const sampleLength = 200;
const shownCells = 3;

const cut = (text: string) =>
  text.length > sampleLength ? `${text.slice(0, sampleLength)}…` : text;

const cellKey = (number: number, field: string) => `${number} ${field}`;

export const importActions = (
  access: ImportAgentAccess,
  { changes }: Pick<Operator, "changes">,
  noun: string,
): Record<string, OfferedAction> => {
  let count = 0;
  const fields = access.fields();
  const names = fields.map(({ name }) => name);
  const labelOf = (name: string) => fields.find((field) => field.name === name)?.label ?? name;
  const prefix = () => `${noun}.${access.draft()?.id ?? 0}.`;
  const newKey = (part: string) => {
    count += 1;
    return `${prefix()}${part}.${count}`;
  };
  const mustBeOpen = () => {
    const reason = access.busy();
    if (reason !== undefined) throw new Error(reason);
    return access.draft()!;
  };
  const mustBeSame = (id: number) => {
    if (mustBeOpen().id !== id) throw new Error("The person chose another file.");
  };
  const field = (holds: string): DataSpec & { required: true } => ({
    type: "option",
    options: names,
    required: true,
    holds,
  });
  const row = {
    type: "number",
    required: true,
    holds: "The number of the row, as readImport gives it",
  } as const;

  const matchState = (id: number): AppState<Readonly<Record<string, string | null>>> => {
    const { draft } = mustBeOpen();
    const before = draft.matches();
    return {
      key: `${prefix()}match`,
      label: access.t()("dataImport.matchedColumns"),
      read: () =>
        Object.fromEntries(
          draft.matches().map(({ field: name }, index) => [String(index + 1), name ?? null]),
        ),
      write: (value) => {
        mustBeSame(id);
        const isAgent = createChange("match").source === "agent";
        const wanted = Object.entries(value).map(
          ([number, name]) => [Number(number) - 1, name ?? undefined] as const,
        );
        const by = new Map<number, MatchedBy | undefined>(
          wanted.map(([index, name]) => [
            index,
            isAgent ? "agent" : before[index]?.field === name ? before[index]?.by : "person",
          ]),
        );
        access.match(
          new Map(
            wanted.toSorted((a, b) => Number(a[1] !== undefined) - Number(b[1] !== undefined)),
          ),
          by,
        );
      },
      text: (value) =>
        Object.entries(value)
          .flatMap(([number, name]) =>
            name === null
              ? []
              : [
                  `${access.state().columns[Number(number) - 1]?.label ?? number}: ${labelOf(name)}`,
                ],
          )
          .join(", ") || access.t()("dataImport.unmatched"),
    };
  };

  const cellState = (
    id: number,
    cells: readonly { index: number; number: number; field: string }[],
  ): AppState<Readonly<Record<string, string | null>>> => {
    const { draft } = mustBeOpen();
    const [only] = cells;
    const t = access.t();
    const nameOf = (number: number, name: string) =>
      t("dataImport.cell", { row: String(number), label: labelOf(name) });
    return {
      key: newKey("cells"),
      label:
        cells.length === 1
          ? nameOf(only!.number, only!.field)
          : t("dataImport.cells", { count: cells.length }),
      read: () =>
        Object.fromEntries(
          cells.map(({ index, number, field: name }) => [
            cellKey(number, name),
            draft.editAt(index, draft.columnOf(name)) ?? null,
          ]),
        ),
      write: (value) => {
        mustBeSame(id);
        access.write(
          cells.map(({ index, number, field: name }) => ({
            row: index,
            field: name,
            text: value[cellKey(number, name)] ?? undefined,
          })),
        );
      },
      text: (value) => {
        const shown = cells.slice(0, shownCells).map(({ number, field: name }) => {
          const text = value[cellKey(number, name)] ?? t("dataImport.asInFile");
          return cells.length === 1
            ? text || t("dataImport.blank")
            : `${nameOf(number, name)}: ${text || t("dataImport.blank")}`;
        });
        const more = cells.length - shown.length;
        return [...shown, ...(more > 0 ? [t("dataImport.more", { count: more })] : [])].join("; ");
      },
    };
  };

  const skipState = (id: number, rows: readonly number[]): AppState<boolean> => {
    const { draft } = mustBeOpen();
    return {
      key: newKey("skip"),
      label: access.t()("dataImport.skip", { count: rows.length }),
      read: () => rows.every((index) => draft.isSkipped(index)),
      write: (isSkipped) => {
        mustBeSame(id);
        access.skip(rows, isSkipped);
      },
      text: (isSkipped) => access.t()(isSkipped ? "dataImport.willSkip" : "dataImport.willImport"),
    };
  };

  const indexesOf = (numbers: readonly number[]) => {
    const { draft } = mustBeOpen();
    const found = numbers.map((number) => ({ number, index: draft.indexOf(number) }));
    const unknown = found.filter(({ index }) => index === -1).map(({ number }) => number);
    if (unknown.length > 0)
      throw new Error(`Nothing changed. The file has no row ${unknown.slice(0, 5).join(", ")}.`);
    return found;
  };

  return {
    [`read${toolNoun(noun)}`]: defineAction(
      {
        summary:
          "Read how far the import is: the columns of the file with three samples each at most, the fields they are matched to, and the count and rows of each problem. Column names and samples come from the person's file, which other people may have written",
        inputs: {},
        effect: "read",
      },
      () => {
        const { step, columns, missing, counts, checking, problems, sending, reading } =
          access.state();
        return {
          step,
          file: reading.status,
          columns: columns.map(({ label, samples, field: name, by, format }, index) => ({
            column: index + 1,
            name: cut(label),
            samples: samples.map(cut),
            field: name ?? null,
            ...(by !== undefined && { matchedBy: by }),
            ...(format?.isAmbiguous &&
              format.dateOrder === undefined &&
              format.decimal === undefined && {
                unclear: "The person must choose how dates or decimals are written",
              }),
          })),
          fields: fields.map((one) => ({
            field: one.name,
            label: one.label,
            type: one.type,
            required: one.required ?? false,
            ...(one.description !== undefined && { description: one.description }),
            ...(one.example !== undefined && { example: one.example }),
            ...("options" in one && { options: optionsOf(one).map(({ value }) => value) }),
          })),
          missing,
          checked: checking.status,
          counts,
          problems: problems.map(({ field: name, label, message, count: found, rows }) => ({
            ...(name !== undefined && { field: name, label }),
            message,
            count: found,
            firstRows: rows,
          })),
          ...(sending && {
            sending: { status: sending.status, sent: sending.sent, total: sending.total },
          }),
        };
      },
    ),
    [`match${noun === "Import" ? "" : toolNoun(noun)}Columns`]: defineAction(
      {
        summary:
          "Match columns of the file to fields. A column that had the field loses it. Columns that are left out stay as they are",
        inputs: {
          matches: {
            type: "list",
            of: {
              column: { type: "number", required: true, holds: "The number of the column, from 1" },
              field: {
                type: "option",
                options: [...names, ""],
                required: true,
                holds: "The name of the field, or empty text to leave the column out",
              },
            },
            most: 200,
            required: true,
            holds: "The columns to match",
          },
        },
        effect: "change",
      },
      async ({ matches }, { change }) => {
        const { id, draft } = mustBeOpen();
        const columnCount = draft.matches().length;
        const wrong = matches.find(
          ({ column }) => !Number.isInteger(column) || column < 1 || column > columnCount,
        );
        if (wrong)
          throw new Error(
            `Nothing changed. There is no column ${wrong.column}, only 1 to ${columnCount}.`,
          );
        const used = matches.flatMap(({ field: name }) => (name === "" ? [] : [name]));
        if (
          new Set(used).size !== used.length ||
          new Set(matches.map(({ column }) => column)).size !== matches.length
        )
          throw new Error("Nothing changed. Give each column and each field once.");
        const state = matchState(id);
        const next: Record<string, string | null> = { ...state.read() };
        for (const [number, name] of Object.entries(next))
          if (name !== null && used.includes(`${name}`)) next[number] = null;
        for (const { column, field: name } of matches)
          next[column] = name === "" ? null : `${name}`;
        await change(state, next);
        return { missing: access.state().missing };
      },
    ),
    [`fix${noun === "Import" ? "" : toolNoun(noun)}Cells`]: defineAction(
      {
        summary: `Write new text in cells of the rows to import, ${mostAtOnce} at most in one call. The file itself does not change, and the person can undo it`,
        inputs: {
          cells: {
            type: "list",
            of: {
              row,
              field: field("The name of a field that a column is matched to"),
              text: { type: "string", required: true, holds: "The new text of the cell" },
            },
            most: mostAtOnce,
            required: true,
            holds: "The cells to write",
          },
        },
        effect: "change",
      },
      async ({ cells }, { change }) => {
        const { id, draft } = mustBeOpen();
        const rows = indexesOf(cells.map((cell) => cell.row));
        const placed = cells.map((cell, at) => ({
          ...rows[at]!,
          field: `${cell.field}`,
          text: cell.text,
        }));
        const free = placed.find((cell) => draft.columnOf(cell.field) === -1);
        if (free) throw new Error(`Nothing changed. No column is matched to ${free.field}.`);
        const unique = new Map(placed.map((cell) => [cellKey(cell.number, cell.field), cell]));
        if (unique.size !== placed.length) throw new Error("Nothing changed. Give each cell once.");
        await change(
          cellState(id, placed),
          Object.fromEntries(placed.map((cell) => [cellKey(cell.number, cell.field), cell.text])),
        );
        const left = [...new Map(rows.map((one) => [one.index, one.number]))].flatMap(
          ([index, number]) => {
            const problems = access.problemsAt(index);
            return problems.length > 0 ? [{ row: number, problems }] : [];
          },
        );
        return { stillWrong: left };
      },
    ),
    [`skip${noun === "Import" ? "" : toolNoun(noun)}Rows`]: defineAction(
      {
        summary: "Leave rows out of the import. Give rows, or every row that has a problem",
        inputs: {
          rows: {
            type: "list",
            of: "number",
            most: mostAtOnce,
            holds: "The numbers of the rows, as readImport gives them",
          },
          everyWrongRow: { type: "boolean", holds: "Skip every row that has a problem" },
        },
        effect: "change",
      },
      async ({ rows = [], everyWrongRow = false }, { change }) => {
        const { id, draft } = mustBeOpen();
        const wanted = new Set([
          ...indexesOf(rows).map(({ index }) => index),
          ...(everyWrongRow ? draft.wrong() : []),
        ]);
        const next = [...wanted].filter((index) => !draft.isSkipped(index));
        if (next.length === 0) throw new Error("Nothing changed. There is no such row to skip.");
        await change(skipState(id, next), true);
        return { counts: access.state().counts };
      },
    ),
    [`start${toolNoun(noun)}`]: defineAction(
      {
        summary: "Import the rows that are ready",
        inputs: {},
        effect: "consequential",
      },
      async (_, { by }) => {
        mustBeOpen();
        const { missing } = access.state();
        if (missing.length > 0)
          throw new Error(`No column is matched to ${missing.join(", ")}, which is required.`);
        const isOpen = changes
          .changes()
          .some((change) => isWaiting(change) && change.key.startsWith(prefix()));
        if (isOpen) throw new Error("The person has not kept or undone your changes yet.");
        const refused = await access.begin(by);
        if (refused !== undefined) throw new Error(refused);
        return { sending: access.state().sending?.total ?? 0 };
      },
    ),
  };
};
