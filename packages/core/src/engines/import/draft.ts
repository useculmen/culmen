import { createPace, type Pace } from "./pace.ts";
import {
  createCellReader,
  createFormatGuess,
  formatKind,
  plainText,
  startsLikeFormula,
  type CellReading,
  type ColumnFormat,
} from "./cell.ts";
import type { ImportField } from "./fields.ts";
import { matchColumns, type ColumnMatch, type MatchedBy, type SavedMatch } from "./match.ts";
import type { ReadTable } from "./table.ts";
import { roundedProblem, type CellProblem, type ImportTranslate } from "./texts.ts";

export interface FoundInCheck {
  field?: string | undefined;
  message: string;
}

export type RowProblem = CellProblem | { text: string };

export interface ProblemGroup {
  field: string | undefined;
  problem: RowProblem;
  canKeep?: true;
  count: number;
  rows: readonly number[];
  values: readonly { text: string; count: number }[];
}

const sampleRowCount = 1000;
const sampleCount = 3;
const shownRows = 5;
const shownValues = 20;
const countedValues = 1000;

const wholeRow = "";

type ReadText = (text: string) => CellReading;

interface Reader {
  index: number;
  readText: ReadText;
  readNumber: ReadText;
}

const exact: ColumnFormat = { decimal: ".", isAmbiguous: false };

const untouched: ReadonlySet<number> = new Set();

interface OpenGroup extends Omit<ProblemGroup, "values"> {
  rows: number[];
  values: Map<string, number>;
}

const repeated: RowProblem = { message: "dataImport.problem.repeated" };

const isRounded = (problem: RowProblem | undefined) =>
  problem !== undefined && "message" in problem && problem.message === roundedProblem;

const problemKeys = new WeakMap<RowProblem, string>();

const keyOf = (problem: RowProblem) => {
  const known =
    problemKeys.get(problem) ??
    JSON.stringify([
      "message" in problem ? problem.message : "",
      "text" in problem ? problem.text : "",
      "limit" in problem ? problem.limit : "",
    ]);
  problemKeys.set(problem, known);
  return known;
};

const samplesIn = (rows: ReadTable["rows"], index: number) => {
  const found = new Set<string>();
  for (const row of rows) {
    const text = (row[index] ?? "").trim();
    if (text !== "") found.add(text);
    if (found.size === sampleCount) break;
  }
  return [...found];
};

const guessKey = (index: number, field: ImportField) => {
  const kind = formatKind(field);
  return kind && `${kind === "date" ? field.type : kind}/${index}`;
};

export function createDraft(
  table: ReadTable,
  given: readonly ImportField[],
  saved: SavedMatch,
  reader: () => { timeZone: string | undefined; t: ImportTranslate },
) {
  const { rows, numbers, header, hasHeader, columnCount, notes } = table;
  const sampleRows = rows.slice(0, sampleRowCount);
  const samples = Array.from({ length: columnCount }, (_, index) => samplesIn(sampleRows, index));
  let fields = given;
  let matches = matchColumns(
    header.slice(0, columnCount),
    [...sampleRows, Array.from({ length: columnCount }, () => "")],
    fields,
    saved,
  ).slice(0, columnCount);
  const edits = new Map<number, Map<number, string>>();
  const versions = new Map<number, number>();
  const skipped = new Set<number>();
  const guesses = new Map<string, ColumnFormat>();
  const chosen = new Map<number, Pick<ColumnFormat, "dateOrder" | "decimal">>();
  const inFile = new Map<number, ReadonlyMap<string, CellProblem>>();
  const inCheck = new Map<number, readonly FoundInCheck[]>();
  const formulas = new Map<number, number>();
  const keys = new Map<string, (string | undefined)[]>();
  const repeats = new Map<string, ReadonlyMap<number, number>>();
  const unsettled = new Set<string>();
  let touched = new Set<number>();
  let isChecked = new Uint8Array(rows.length);
  let firstUnchecked = 0;
  let wrong: readonly number[] = [];
  let revision = 0;
  let isRead = false;
  let groups: { revision: number; list: readonly ProblemGroup[] } | undefined;
  let readers: ReadonlyMap<string, Reader> = new Map();

  const fieldNamed = (name: string | undefined) => fields.find((field) => field.name === name);
  const columnOf = (field: string) => matches.findIndex((match) => match.field === field);
  const rawAt = (row: number, index: number) => rows[row]?.[index] ?? "";
  const textAt = (row: number, index: number) => edits.get(row)?.get(index) ?? rawAt(row, index);

  const formatOf = (index: number): ColumnFormat | undefined => {
    const field = fieldNamed(matches[index]?.field);
    const key = field && guessKey(index, field);
    const guess = key === undefined ? undefined : guesses.get(key);
    return guess && { ...guess, ...chosen.get(index) };
  };

  const makeReaders = () => {
    readers = new Map(
      matches.flatMap(({ field: name }, index) => {
        const field = fieldNamed(name);
        if (!field) return [];
        const readText = createCellReader(field, { format: formatOf(index), ...reader() });
        const readNumber =
          notes && formatKind(field) === "number"
            ? createCellReader(field, { format: exact, ...reader() })
            : readText;
        return [[field.name, { index, readText, readNumber }] as const];
      }),
    );
    keys.clear();
    repeats.clear();
    unsettled.clear();
    for (const field of fields)
      if (field.unique && readers.has(field.name)) keys.set(field.name, []);
  };

  const readAt = (row: number, { index, readText, readNumber }: Reader): CellReading => {
    const text = textAt(row, index);
    if (!notes || edits.get(row)?.has(index)) return readText(text);
    const problem = notes.problemAt(numbers[row]!, index);
    if (problem) return { problem };
    return (notes.isNumber(numbers[row]!, index) ? readNumber : readText)(text);
  };

  const readRow = (row: number) => {
    let found: Map<string, CellProblem> | undefined;
    let formulaCount = 0;
    const add = (name: string, problem: CellProblem) => (found ??= new Map()).set(name, problem);
    const cells = rows[row]!;
    if (hasHeader && cells.length > header.length)
      if (cells.some((cell, index) => index >= header.length && cell.trim() !== ""))
        add(wholeRow, { message: "dataImport.problem.extraCells" });
    for (const [name, column] of readers) {
      const text = textAt(row, column.index);
      const reading = readAt(row, column);
      if ("problem" in reading) add(name, reading.problem);
      const known = keys.get(name);
      const value = "value" in reading ? reading.value : undefined;
      if (known) {
        const key =
          value === undefined || typeof value === "string" ? value : JSON.stringify(value);
        if (known[row] !== key) unsettled.add(name);
        known[row] = key;
      }
      if (typeof value === "string" && startsLikeFormula(plainText(text))) formulaCount += 1;
    }
    if (found) inFile.set(row, found);
    else inFile.delete(row);
    if (formulaCount > 0) formulas.set(row, formulaCount);
    else formulas.delete(row);
  };

  function* findRepeats(name: string) {
    const known = keys.get(name) ?? [];
    const first = new Map<string, number>();
    const found = new Map<number, number>();
    for (let row = 0; row < known.length; row += 1) {
      const key = known[row];
      if (key !== undefined && !skipped.has(row)) {
        const same = first.get(key);
        if (same === undefined) first.set(key, row);
        else found.set(row, same);
      }
      yield;
    }
    const last = repeats.get(name);
    for (const [row, same] of found) if (last?.get(row) !== same) touched.add(row);
    for (const row of last?.keys() ?? []) if (!found.has(row)) touched.add(row);
    repeats.set(name, found);
    unsettled.delete(name);
  }

  const settleSlowly = async (pace: Pace) => {
    for (const name of keys.keys()) {
      const before = revision;
      for (const _ of findRepeats(name)) {
        if (pace.isDue()) await pace.rest();
        if (revision !== before) break;
      }
    }
  };

  const settle = () => {
    revision += 1;
    for (const name of unsettled) for (const _ of findRepeats(name));
    const all = new Set([...inFile.keys(), ...inCheck.keys()]);
    for (const found of repeats.values()) for (const row of found.keys()) all.add(row);
    wrong = [...all].filter((row) => !skipped.has(row)).toSorted((a, b) => a - b);
  };

  const settleTouched = (own: Iterable<number>): ReadonlySet<number> => {
    touched = new Set(own);
    settle();
    return touched;
  };

  const isRepeated = (row: number) => {
    for (const found of repeats.values()) if (found.has(row)) return true;
    return false;
  };

  const forget = (row: number) => {
    inCheck.delete(row);
    isChecked[row] = 0;
    firstUnchecked = Math.min(firstUnchecked, row);
  };

  const mustReadAgain = () => {
    isRead = false;
    revision += 1;
  };

  const problemsAt = (row: number): readonly (readonly [string, RowProblem])[] => [
    ...(inFile.get(row) ?? []),
    ...[...repeats].flatMap(([name, found]): (readonly [string, RowProblem])[] => {
      const same = found.get(row);
      return same === undefined
        ? []
        : [[name, { message: "dataImport.problem.sameAs", row: numbers[same]! }]];
    }),
    ...(inCheck.get(row) ?? []).map(
      ({ field = wholeRow, message }) => [field, { text: message }] as const,
    ),
  ];

  const indexOf = (number: number) => {
    let low = 0;
    let high = numbers.length - 1;
    while (low <= high) {
      const middle = (low + high) >> 1;
      const found = numbers[middle]!;
      if (found === number) return middle;
      if (found < number) low = middle + 1;
      else high = middle - 1;
    }
    return -1;
  };

  const writeCell = (row: number, index: number, text: string | undefined) => {
    const last = edits.get(row)?.get(index);
    const isAsRead = text === rawAt(row, index) && !notes?.problemAt(numbers[row]!, index);
    const next = isAsRead ? undefined : text;
    if (last === next) return false;
    const own = edits.get(row) ?? new Map<number, string>();
    if (next === undefined) own.delete(index);
    else own.set(index, next);
    if (own.size > 0) edits.set(row, own);
    else edits.delete(row);
    versions.set(row, (versions.get(row) ?? 0) + 1);
    if (readers.size > 0) readRow(row);
    forget(row);
    return true;
  };

  const inSlices = async (pace: Pace, each: (row: number) => void) => {
    for (let row = 0; row < rows.length; row += 1) {
      each(row);
      if (pace.isDue()) await pace.rest();
    }
  };

  const canKeep = (name: string, problem: RowProblem) => {
    const field = fieldNamed(name);
    return isRounded(problem) && field !== undefined && formatKind(field) !== "number";
  };

  return {
    table,
    samples,
    count: rows.length,
    matches: () => matches,
    wrong: (): readonly number[] => (isRead ? wrong : []),
    revision: () => revision,
    isRead: () => isRead,
    formatOf,
    indexOf,
    columnOf,
    problemsAt,
    isSkipped: (row: number) => skipped.has(row),
    isWrong: (row: number) =>
      !skipped.has(row) && (inFile.has(row) || inCheck.has(row) || isRepeated(row)),
    versionOf: (row: number) => versions.get(row) ?? 0,
    editAt: (row: number, index: number) => edits.get(row)?.get(index),
    text: (row: number, field: string) => {
      const index = columnOf(field);
      return index === -1 ? "" : textAt(row, index);
    },
    rounded: (name: string) => wrong.filter((row) => isRounded(inFile.get(row)?.get(name))),
    missing: () => fields.filter(({ required, name }) => required && columnOf(name) === -1),
    counts: () => {
      let formulaCount = 0;
      for (const [row, count] of formulas) if (!skipped.has(row)) formulaCount += count;
      return {
        rows: rows.length,
        ready: isRead ? rows.length - skipped.size - wrong.length : 0,
        wrong: isRead ? wrong.length : 0,
        skipped: skipped.size,
        formulas: formulaCount,
      };
    },
    ready: () => {
      const isWrong = new Set(wrong);
      return Array.from(rows.keys()).filter((row) => !skipped.has(row) && !isWrong.has(row));
    },
    valueReader: () => {
      const read = [...readers];
      return (row: number): Record<string, unknown> =>
        Object.fromEntries(
          read.flatMap(([name, column]) => {
            const reading = readAt(row, column);
            if ("problem" in reading) throw new Error("A row with a problem is never sent.");
            return reading.value === undefined ? [] : [[name, reading.value] as const];
          }),
        );
    },
    guessFormats: async (signal: AbortSignal) => {
      const wanted = matches.flatMap(({ field: name }, index) => {
        const field = fieldNamed(name);
        const key = field && guessKey(index, field);
        return key === undefined || guesses.has(key)
          ? []
          : [{ key, index, guess: createFormatGuess(field!) }];
      });
      if (wanted.length === 0) return false;
      await inSlices(createPace(signal), (row) => {
        for (const { index, guess } of wanted)
          if (!notes?.isNumber(numbers[row]!, index)) guess.add(rawAt(row, index));
      });
      for (const { key, guess } of wanted) guesses.set(key, guess.read());
      mustReadAgain();
      return true;
    },
    readRows: async (signal: AbortSignal, onProgress: (done: number) => void) => {
      if (isRead) return;
      makeReaders();
      inFile.clear();
      inCheck.clear();
      formulas.clear();
      isChecked = new Uint8Array(rows.length);
      firstUnchecked = 0;
      let done = 0;
      const pace = createPace(signal, () => onProgress(done));
      await inSlices(pace, (row) => {
        readRow(row);
        done += 1;
      });
      await settleSlowly(pace);
      isRead = true;
      settle();
    },
    takeUnchecked: (most: number) => {
      const taken: number[] = [];
      let row = firstUnchecked;
      let first = rows.length;
      for (; row < rows.length && taken.length < most; row += 1) {
        if (isChecked[row] === 1) continue;
        if (skipped.has(row) || inFile.has(row) || isRepeated(row)) first = Math.min(first, row);
        else taken.push(row);
      }
      firstUnchecked = Math.min(first, taken[0] ?? rows.length);
      return taken;
    },
    takeCheck: (checked: ReadonlyMap<number, readonly FoundInCheck[]>) => {
      for (const [row, found] of checked) {
        isChecked[row] = 1;
        if (found.length > 0) inCheck.set(row, found);
      }
      return settleTouched([...checked].flatMap(([row, found]) => (found.length > 0 ? row : [])));
    },
    match: (index: number, field: string | undefined, by: MatchedBy | undefined) => {
      matches = matches.map((match, at): ColumnMatch => {
        const { key, header: name } = match;
        if (at === index)
          return { key, header: name, ...(field !== undefined && { field }), ...(by && { by }) };
        return field !== undefined && match.field === field ? { key, header: name } : match;
      });
      mustReadAgain();
    },
    setFormat: (index: number, format: Pick<ColumnFormat, "dateOrder" | "decimal">) => {
      chosen.set(index, { ...chosen.get(index), ...format });
      mustReadAgain();
    },
    setFields: (next: readonly ImportField[]) => {
      fields = next;
      const names = new Set(fields.map(({ name }) => name));
      matches = matches.map((match) =>
        match.field === undefined || names.has(match.field)
          ? match
          : { key: match.key, header: match.header },
      );
      mustReadAgain();
    },
    write: (cells: readonly { row: number; index: number; text: string | undefined }[]) => {
      const written = cells.filter(({ row, index, text }) => writeCell(row, index, text));
      return written.length > 0 ? settleTouched(written.map(({ row }) => row)) : untouched;
    },
    readAgain: mustReadAgain,
    skip: (list: readonly number[], isSkipped: boolean) => {
      const changed = list.filter((row) => skipped.has(row) !== isSkipped);
      for (const row of changed) {
        if (isSkipped) skipped.add(row);
        else skipped.delete(row);
        versions.set(row, (versions.get(row) ?? 0) + 1);
        firstUnchecked = Math.min(firstUnchecked, row);
      }
      if (changed.length === 0) return untouched;
      for (const name of keys.keys()) unsettled.add(name);
      return settleTouched(changed);
    },
    problems: (): readonly ProblemGroup[] => {
      if (groups?.revision === revision) return groups.list;
      const found = new Map<string, Map<string, OpenGroup>>();
      const addTo = (row: number, name: string, problem: RowProblem) => {
        const groupsOf = found.get(name) ?? new Map<string, OpenGroup>();
        found.set(name, groupsOf);
        const key = keyOf(problem);
        const group = groupsOf.get(key) ?? {
          field: name === wholeRow ? undefined : name,
          problem,
          ...(canKeep(name, problem) && { canKeep: true }),
          count: 0,
          rows: [],
          values: new Map<string, number>(),
        };
        groupsOf.set(key, group);
        group.count += 1;
        if (group.rows.length < shownRows) group.rows.push(numbers[row]!);
        const index = readers.get(name)?.index;
        if (index === undefined) return;
        const text = textAt(row, index);
        const known = group.values.get(text);
        if (known !== undefined || group.values.size < countedValues)
          group.values.set(text, (known ?? 0) + 1);
      };
      for (const row of wrong) {
        for (const [name, problem] of inFile.get(row) ?? []) addTo(row, name, problem);
        for (const [name, list] of repeats) if (list.has(row)) addTo(row, name, repeated);
        for (const { field = wholeRow, message } of inCheck.get(row) ?? [])
          addTo(row, field, { text: message });
      }
      const list = [...found.values()]
        .flatMap((groupsOf) => [...groupsOf.values()])
        .toSorted((a, b) => b.count - a.count)
        .map(({ values, ...group }) => ({
          ...group,
          values: [...values]
            .toSorted((a, b) => b[1] - a[1])
            .slice(0, shownValues)
            .map(([text, count]) => ({ text, count })),
        }));
      groups = { revision, list };
      return list;
    },
  };
}

export type Draft = ReturnType<typeof createDraft>;
