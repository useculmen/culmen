import { createChange, type ChangeDetails } from "../../change.ts";
import { keepEqual } from "../../keep-equal.ts";
import { createNewIds } from "../../new-ids.ts";
import { translateGroup } from "../../translate.ts";
import type { Operator } from "../bridge/operator.ts";
import type { FormValuesOf } from "../form/fields.ts";
import type { RowSource } from "../grid/source.ts";
import type { JobContext, JobList } from "../jobs/list.ts";
import type { Actor } from "../runs/events.ts";
import type { ColumnFormat, DateOrder, DecimalMark } from "./cell.ts";
import { createDraft, type Draft, type FoundInCheck } from "./draft.ts";
import type { ImportField } from "./fields.ts";
import { matchColumns, type MatchedBy, type SavedMatch } from "./match.ts";
import { createPace } from "./pace.ts";
import { readFileTable, type ImportSheets } from "./read-file.ts";
import { createRowSource, type ImportRow } from "./row-source.ts";
import {
  checkRowCount,
  describeReadProblem,
  givenTable,
  importLimits,
  ImportReadError,
  withHeader,
  type ImportEncoding,
  type ImportLimits,
  type ReadProblem,
  type ReadTable,
} from "./table.ts";
import { describeCellProblem, importTexts, type ImportTranslate } from "./texts.ts";

export type ImportStep = "file" | "match" | "fix" | "result";

export interface ImportContext {
  signal: AbortSignal;
  first: number;
  total: number;
}

export interface ImportAnswer {
  refused?: readonly { row: number; message: string }[] | undefined;
  updated?: number | undefined;
}

export interface ImportResult {
  status: "done" | "canceled";
  total: number;
  sent: number;
  updated: number;
  refused: readonly { row: number | undefined; message: string }[];
  skipped: number;
  unsent: number;
  unconfirmed: number;
}

export const refusedRows = ({ refused }: Pick<ImportResult, "refused">): number =>
  new Set(refused.flatMap(({ row }) => row ?? [])).size +
  refused.filter(({ row }) => row === undefined).length;

export interface CheckedRow {
  row: number;
  field?: string | undefined;
  message: string;
}

export interface ImportOptions<F extends readonly ImportField[] = readonly ImportField[]> {
  label: string;
  fields: F;
  onImport: (
    rows: readonly FormValuesOf<F>[],
    context: ImportContext,
  ) => void | ImportAnswer | Promise<void | ImportAnswer>;
  check?:
    | ((
        rows: readonly FormValuesOf<F>[],
        signal: AbortSignal,
      ) => readonly CheckedRow[] | Promise<readonly CheckedRow[]>)
    | undefined;
  onDone?: ((result: ImportResult) => void) | undefined;
  table?: Pick<ReadTable, "header" | "rows"> | undefined;
  limits?: ImportLimits | undefined;
  batch?: number | undefined;
  savedMatch?: SavedMatch | undefined;
  onMatchChange?: ((match: SavedMatch, details: ChangeDetails<"match">) => void) | undefined;
  step?: ImportStep | undefined;
  defaultStep?: ImportStep | undefined;
  onStepChange?: ((step: ImportStep, details: ChangeDetails<"step">) => void) | undefined;
  list?: JobList | undefined;
  timeZone?: string | undefined;
}

export interface ImportSessionOptions<
  F extends readonly ImportField[] = readonly ImportField[],
> extends ImportOptions<F> {
  disabled?: boolean | undefined;
  locale?: string | undefined;
  t?: ImportTranslate | undefined;
}

export interface ImportColumn {
  key: string;
  label: string;
  samples: readonly string[];
  field: string | undefined;
  by: MatchedBy | undefined;
  format: ColumnFormat | undefined;
}

export interface ImportProblem {
  field: string | undefined;
  label: string | undefined;
  message: string;
  canKeep?: true;
  count: number;
  rows: readonly number[];
  values: readonly { text: string; count: number }[];
}

export interface ImportState {
  step: ImportStep;
  attempt: number;
  alert: string | undefined;
  file: { name: string; size: number } | undefined;
  reading: {
    status: "idle" | "running" | "failed" | "done";
    done: number;
    total: number;
    problem: string | undefined;
    code: ReadProblem["code"] | "noRows" | undefined;
  };
  sheets: ImportSheets | undefined;
  table:
    | (Pick<ReadTable, "hasHeader" | "isHeaderGuess" | "encoding" | "separator"> & {
        isEncodingGuess: boolean;
        rowCount: number;
        hiddenRows: number;
        hiddenColumns: number;
      })
    | undefined;
  columns: readonly ImportColumn[];
  missing: readonly string[];
  checking: { status: "idle" | "running" | "failed" | "done"; done: number; total: number };
  counts: { rows: number; ready: number; wrong: number; skipped: number; formulas: number };
  problems: readonly ImportProblem[];
  sending:
    | {
        status: "running" | "failed" | "canceled" | "done";
        sent: number;
        total: number;
        unconfirmed: number;
        isCanceling: boolean;
      }
    | undefined;
  result: ImportResult | undefined;
}

export interface ImportAgentAccess {
  state: () => ImportState;
  t: () => ImportTranslate;
  fields: () => readonly ImportField[];
  draft: () => { id: number; draft: Draft } | undefined;
  busy: () => string | undefined;
  match: (
    matches: ReadonlyMap<number, string | undefined>,
    by: ReadonlyMap<number, MatchedBy | undefined>,
  ) => boolean;
  write: (cells: readonly { row: number; field: string; text: string | undefined }[]) => void;
  skip: (rows: readonly number[], isSkipped: boolean) => void;
  problemsAt: (row: number) => readonly string[];
  begin: (by: Actor) => Promise<string | undefined>;
}

interface Source {
  file: Blob;
  encoding?: ImportEncoding | undefined;
  separator?: string | undefined;
  hasHeader?: boolean | undefined;
  sheet?: number | undefined;
}

interface Sending {
  draft: Draft;
  queue: readonly number[];
  read: (row: number) => Record<string, unknown>;
  batch: number;
  sent: number;
  updated: number;
  refused: ImportResult["refused"][number][];
  unconfirmed: number;
  status: NonNullable<ImportState["sending"]>["status"];
  isCanceling: boolean;
  controller: AbortController;
  jobId: string;
  by: Actor | undefined;
  current?: Promise<void>;
}

const steps: readonly ImportStep[] = ["file", "match", "fix", "result"];

const newJobId = createNewIds();

const noReading = { status: "idle", done: 0, total: 0 } as const;

const noChecking = { status: "idle", done: 0, total: 0 } as const;

const noCounts = { rows: 0, ready: 0, wrong: 0, skipped: 0, formulas: 0 } as const;

const mostTold = 1000;

const nameOf = (file: Blob) => ("name" in file && typeof file.name === "string" ? file.name : "");

export function createImportSession<const F extends readonly ImportField[]>(
  options: () => ImportSessionOptions<F>,
) {
  const live = options as unknown as () => ImportSessionOptions;
  const listeners = new Set<() => void>();
  const rowListeners = new Set<(ids: readonly string[]) => void>();
  const remembered = new Map<string, string>();
  let fields: readonly ImportField[] = live().fields;
  let step: ImportStep = "file";
  let attempt = 0;
  let alert: "missing" | "wrong" | "nothing" | undefined;
  let source: Source | undefined;
  let read: { controller: AbortController } | undefined;
  let reading: Omit<ImportState["reading"], "problem" | "code"> & {
    problem?: ReadProblem | "noRows" | undefined;
  } = noReading;
  let sheets: ImportSheets | undefined;
  let table: ReadTable | undefined;
  let draft: { id: number; draft: Draft } | undefined;
  let draftCount = 0;
  let checking: ImportState["checking"] = noChecking;
  let checks: { controller: AbortController; promise: Promise<void> } | undefined;
  let sending: Sending | undefined;
  let isGone = false;
  let state: ImportState | undefined;
  let last: ImportState | undefined;
  let shownProblems:
    | { of: Draft; revision: number; t: unknown; list: readonly ImportProblem[] }
    | undefined;

  const translate = (): ImportTranslate => live().t ?? translateGroup(importTexts, live().locale);
  const readerKey = () => {
    const t = translate();
    return JSON.stringify([live().timeZone, t("form.yes"), t("form.no")]);
  };
  let lastReader = readerKey();
  const labelOf = (name: string | undefined) => fields.find((field) => field.name === name)?.label;
  const limits = () => ({ ...importLimits, ...live().limits });
  const batchSize = () => Math.max(1, Math.floor(live().batch ?? 500) || 1);

  const columnLabel = (index: number, t: ImportTranslate) => {
    const { key, header } = draft!.draft.matches()[index]!;
    return header === "" ? t("dataImport.column", { number: index + 1 }) : key;
  };

  const resultOf = (mine: Sending): ImportResult => ({
    status: mine.status === "canceled" ? "canceled" : "done",
    total: mine.draft.count,
    sent: mine.sent,
    updated: mine.updated,
    refused: [...mine.refused],
    skipped: mine.draft.counts().skipped,
    unsent: mine.queue.length - mine.sent - mine.unconfirmed,
    unconfirmed: mine.unconfirmed,
  });

  const problemsOf = (from: Draft, t: ImportTranslate) => {
    const revision = from.revision();
    const key = live().t ?? live().locale;
    if (
      shownProblems?.of === from &&
      shownProblems.revision === revision &&
      shownProblems.t === key
    )
      return shownProblems.list;
    const list = from.problems().map(({ field, problem, ...group }) => ({
      ...group,
      field,
      label: labelOf(field),
      message:
        "message" in problem ? describeCellProblem(problem, t) : (problem as { text: string }).text,
    }));
    shownProblems = { of: from, revision, t: key, list };
    return list;
  };

  const alertText = (missing: readonly string[], t: ImportTranslate) => {
    if (alert === "missing")
      return missing.length > 0
        ? t("dataImport.missing", {
            fields: new Intl.ListFormat(live().locale, { type: "conjunction" }).format(missing),
          })
        : undefined;
    if (alert === undefined) return undefined;
    return t(alert === "wrong" ? "dataImport.stillWrong" : "dataImport.nothingReady");
  };

  const build = (): ImportState => {
    const t = translate();
    const from = draft?.draft;
    const missing = from?.missing().map(({ label }) => label) ?? [];
    const { problem } = reading;
    return {
      step: sending ? "result" : step,
      attempt,
      alert: alertText(missing, t),
      file: source && { name: nameOf(source.file), size: source.file.size },
      reading: {
        ...reading,
        problem:
          problem === undefined
            ? undefined
            : problem === "noRows"
              ? t("dataImport.noRows")
              : describeReadProblem(problem, t, live().locale),
        code: typeof problem === "object" ? problem.code : problem,
      },
      sheets,
      table: table && {
        hasHeader: table.hasHeader,
        isHeaderGuess: table.isHeaderGuess,
        isEncodingGuess: table.isEncodingGuess ?? false,
        rowCount: table.rows.length,
        hiddenRows: table.hiddenRows ?? 0,
        hiddenColumns: table.hiddenColumns ?? 0,
        ...(table.encoding !== undefined && { encoding: table.encoding }),
        ...(table.separator !== undefined && { separator: table.separator }),
      },
      columns:
        from?.matches().map(({ key, field, by }, index) => ({
          key,
          label: columnLabel(index, t),
          samples: from.samples[index]!,
          field,
          by,
          format: from.formatOf(index),
        })) ?? [],
      missing,
      checking,
      counts: from?.counts() ?? noCounts,
      problems: from?.isRead() ? problemsOf(from, t) : [],
      sending: sending && {
        status: sending.status,
        sent: sending.sent,
        total: sending.queue.length,
        unconfirmed: sending.unconfirmed,
        isCanceling: sending.isCanceling,
      },
      result:
        sending && (sending.status === "done" || sending.status === "canceled")
          ? resultOf(sending)
          : undefined,
    };
  };

  const readState = (): ImportState => {
    if (state) return state;
    const { problems, ...rest } = build();
    const { problems: lastProblems, ...lastRest } = last ?? {};
    const kept = keepEqual(lastRest, rest);
    last = last && kept === lastRest && problems === lastProblems ? last : { ...kept, problems };
    state = last;
    return last;
  };

  const publish = () => {
    state = undefined;
    for (const listener of listeners) listener();
  };
  const tellRows = (ids: readonly string[] = []) => {
    for (const listener of rowListeners) listener(ids);
  };
  const tellTouched = (rows: ReadonlySet<number>) => {
    if (rows.size === 0) return;
    const { numbers } = draft!.draft.table;
    tellRows(rows.size > mostTold ? [] : Array.from(rows, (row) => String(numbers[row])));
  };

  const isOver = () => sending?.status === "done" || sending?.status === "canceled";
  const mayRead = () => !live().disabled && (!sending || isOver());
  const mayEdit = () =>
    !live().disabled && !sending && draft !== undefined && reading.status === "done";

  const moveTo = (next: ImportStep) => {
    if (next === step) return true;
    const details = createChange("step");
    live().onStepChange?.(next, details);
    const held = live().step;
    if (details.canceled || (held !== undefined && held !== next)) return false;
    step = next;
    return true;
  };

  const stopReading = () => {
    read?.controller.abort();
    read = undefined;
    if (reading.status === "running") reading = noReading;
  };
  const stopChecks = () => {
    checks?.controller.abort();
    checks = undefined;
    if (checking.status !== "idle") checking = noChecking;
  };

  const showChecking = (next: ImportState["checking"]) => {
    checking = next;
    publish();
  };

  const checkRows = async (mine: Draft, signal: AbortSignal) => {
    const total = mine.count;
    if (!mine.isRead()) {
      showChecking({ status: "running", done: 0, total });
      await mine.guessFormats(signal);
      await mine.readRows(signal, (done) => showChecking({ status: "running", done, total }));
      tellRows();
    }
    while (live().check) {
      const rows = mine.takeUnchecked(batchSize());
      if (rows.length === 0) break;
      showChecking({ status: "running", done: total, total });
      const versions = rows.map(mine.versionOf);
      const found = await live().check!(
        rows.map(mine.valueReader()) as readonly FormValuesOf<readonly ImportField[]>[],
        signal,
      );
      signal.throwIfAborted();
      const byRow = new Map<number, FoundInCheck[]>(rows.map((row) => [row, []]));
      for (const { row, field, message } of found) {
        const at = rows[row];
        if (at === undefined)
          throw new Error(`check() got ${rows.length} rows and named row ${row}, counted from 0.`);
        byRow.get(at)!.push({ field: labelOf(field) === undefined ? undefined : field, message });
      }
      for (const [index, row] of rows.entries())
        if (mine.versionOf(row) !== versions[index]) byRow.delete(row);
      tellTouched(mine.takeCheck(byRow));
    }
    showChecking({ status: "done", done: total, total });
  };

  const runChecks = (): Promise<void> => {
    if (checks) return checks.promise;
    if (!draft || sending || isGone) return Promise.resolve();
    const controller = new AbortController();
    const mine = { controller, promise: Promise.resolve() };
    checks = mine;
    mine.promise = checkRows(draft.draft, controller.signal)
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        checking = { ...checking, status: "failed" };
        globalThis.reportError?.(cause);
      })
      .then(() => {
        if (checks !== mine) return;
        checks = undefined;
        publish();
      });
    return mine.promise;
  };
  const checkAgain = () => {
    stopChecks();
    if (step === "fix" && draft && draft.draft.missing().length > 0) moveTo("match");
    return step === "fix" ? runChecks() : Promise.resolve();
  };

  const scanFormats = async (mine: Draft, signal: AbortSignal) => {
    if (await mine.guessFormats(signal)) publish();
  };

  const savedMatches = (): SavedMatch => {
    const claimed = new Set([...remembered.values()].filter(Boolean));
    const saved = Object.entries(live().savedMatch ?? {}).filter(([, name]) => !claimed.has(name));
    return Object.fromEntries([...saved, ...remembered]);
  };

  const adopt = (next: ReadTable) => {
    checkRowCount(next, limits().maxRows);
    table = next;
    draft = undefined;
    if (next.rows.length === 0) {
      reading = { ...reading, status: "failed", problem: "noRows" };
      return false;
    }
    draftCount += 1;
    draft = {
      id: draftCount,
      draft: createDraft(next, fields, savedMatches(), () => ({
        timeZone: live().timeZone,
        t: translate(),
      })),
    };
    reading = { ...reading, status: "done", problem: undefined };
    return true;
  };

  const withKnownHeader = (found: ReadTable): ReadTable => {
    if (!found.isHeaderGuess) return found;
    const named = withHeader(found, true);
    const isKnown = matchColumns(named.header, [], fields, live().savedMatch).some(
      ({ field }) => field !== undefined,
    );
    return isKnown ? { ...named, isHeaderGuess: false } : found;
  };

  const clearFile = () => {
    stopReading();
    stopChecks();
    sheets = undefined;
    table = undefined;
    draft = undefined;
    sending = undefined;
    alert = undefined;
    reading = noReading;
  };

  const failReading = (cause: unknown) => {
    const isKnown = cause instanceof ImportReadError;
    draft = undefined;
    reading = {
      ...reading,
      status: "failed",
      problem: isKnown ? cause.problem : { code: "unreadable" },
    };
    if (!isKnown) globalThis.reportError?.(cause);
  };

  const readSource = async (next: Source) => {
    clearFile();
    source = next;
    const mine = { controller: new AbortController() };
    const { signal } = mine.controller;
    read = mine;
    moveTo("file");
    const { file, ...how } = next;
    reading = { status: "running", done: 0, total: file.size };
    publish();
    tellRows();
    try {
      const found = await readFileTable(file, {
        ...how,
        limits: limits(),
        signal,
        onSheets: (listed) => {
          if (read === mine) sheets = listed;
        },
        onProgress: (progress) => {
          if (read !== mine) return;
          reading = { status: "running", ...progress };
          publish();
        },
      });
      if (read !== mine) return;
      const hasRows = adopt(withKnownHeader(found));
      if (hasRows) {
        reading = { ...reading, status: "running" };
        await scanFormats(draft!.draft, signal);
        if (read !== mine) return;
        reading = { ...reading, status: "done" };
        moveTo("match");
      }
    } catch (cause) {
      if (read !== mine) return;
      failReading(cause);
    }
    read = undefined;
    publish();
    tellRows();
  };

  const changeTable = async (next: () => ReadTable) => {
    stopReading();
    stopChecks();
    alert = undefined;
    try {
      const hasRows = adopt(next());
      moveTo(hasRows ? "match" : "file");
    } catch (cause) {
      failReading(cause);
      moveTo("file");
    }
    publish();
    tellRows();
    await followFormats();
  };

  const followFormats = async () => {
    const mine = draft?.draft;
    if (!mine || sending || isGone || reading.status === "running") return;
    read?.controller.abort();
    const own = { controller: new AbortController() };
    read = own;
    try {
      await scanFormats(mine, own.controller.signal);
    } catch (cause) {
      if (!own.controller.signal.aborted) throw cause;
    } finally {
      if (read === own) read = undefined;
    }
  };

  const matchMap = (): SavedMatch =>
    Object.fromEntries(
      draft!.draft
        .matches()
        .flatMap(({ key, field, by }) =>
          field !== undefined
            ? [[key, field] as const]
            : by !== undefined
              ? [[key, ""] as const]
              : [],
        ),
    );

  const applyMatches = (
    wanted: ReadonlyMap<number, string | undefined>,
    by: ReadonlyMap<number, MatchedBy | undefined>,
  ) => {
    const mine = draft!.draft;
    const before = mine.matches();
    const claimed = new Set([...wanted.values()].filter((field) => field !== undefined));
    const howOf = (index: number, field: string | undefined) => {
      const lost = before[index]!.field;
      const isMoved = field === undefined && lost !== undefined && claimed.has(lost);
      return isMoved ? undefined : by.get(index);
    };
    const changed = [...wanted].filter(([index, field]) => before[index]!.field !== field);
    if (changed.length === 0) return true;
    for (const [index, field] of changed) mine.match(index, field, howOf(index, field));
    const details = createChange("match");
    live().onMatchChange?.(matchMap(), details);
    if (details.canceled) {
      const back = [...before.entries()].toSorted(
        ([, a], [, b]) => Number(a.field !== undefined) - Number(b.field !== undefined),
      );
      for (const [index, match] of back) mine.match(index, match.field, match.by);
      if (step === "fix") void checkAgain();
      publish();
      return false;
    }
    for (const [index, { key, field, by: how }] of mine.matches().entries()) {
      if (before[index]!.field === field) continue;
      if (field === undefined && how === undefined) remembered.delete(key);
      else remembered.set(key, field ?? "");
    }
    alert = undefined;
    stopChecks();
    publish();
    tellRows();
    return true;
  };

  const afterMatch = async () => {
    if (step === "fix") await checkAgain();
    else await followFormats();
    publish();
  };

  const indexOfKey = (key: string) =>
    draft?.draft.matches().findIndex((match) => match.key === key) ?? -1;

  const writeCells = (
    cells: readonly { row: number; field: string; text: string | undefined }[],
  ): boolean => {
    if (!mayEdit()) return false;
    const mine = draft!.draft;
    const placed = cells.map(({ row, field, text }) => ({
      row,
      index: mine.columnOf(field),
      text,
    }));
    if (placed.some(({ row, index }) => row < 0 || row >= mine.count || index === -1)) return false;
    const touched = mine.write(placed);
    if (touched.size === 0) return true;
    alert = undefined;
    if (step === "fix") void runChecks();
    publish();
    tellTouched(touched);
    return true;
  };

  const skipRows = (rows: readonly number[], isSkipped: boolean) => {
    if (!mayEdit()) return;
    const touched = draft!.draft.skip(rows, isSkipped);
    if (touched.size === 0) return;
    alert = undefined;
    if (step === "fix") void runChecks();
    publish();
    tellTouched(touched);
  };

  const send = async (mine: Sending, { signal, report }: JobContext): Promise<void> => {
    const show = () => {
      if (sending === mine) publish();
    };
    const total = mine.queue.length;
    mine.status = "running";
    mine.isCanceling = false;
    mine.unconfirmed = 0;
    const onAbort = () => {
      mine.isCanceling = true;
      show();
    };
    signal.addEventListener("abort", onAbort, { once: true });
    show();
    report({ done: mine.sent });
    const pace = createPace(signal);
    try {
      while (mine.sent < total) {
        signal.throwIfAborted();
        const part = mine.queue.slice(mine.sent, mine.sent + mine.batch);
        const rows = part.map(mine.read);
        mine.unconfirmed = part.length;
        const answer = await live().onImport(rows as never, { signal, first: mine.sent, total });
        mine.unconfirmed = 0;
        mine.sent += part.length;
        for (const { row, message } of answer?.refused ?? []) {
          const at = part[row];
          mine.refused.push({
            row: at === undefined ? undefined : mine.draft.table.numbers[at],
            message,
          });
        }
        mine.updated += Math.max(Number(answer?.updated ?? 0) || 0, 0);
        report({ done: mine.sent });
        show();
        if (pace.isDue()) await pace.rest();
      }
      mine.status = "done";
    } catch (cause) {
      mine.status = signal.aborted ? "canceled" : "failed";
      if (signal.aborted) throw cause;
      throw new Error("The app did not take these rows.", { cause });
    } finally {
      mine.isCanceling = false;
      signal.removeEventListener("abort", onAbort);
      const { refused, sent } = mine;
      if (mine.status !== "failed" && refused.length > 0) {
        const t = translate();
        report({
          description: `${t("dataImport.sent", { sent, total })}. ${t("dataImport.refused", { count: refusedRows(mine) })}`,
        });
      }
      show();
      const isUnseen = isGone && !live().list;
      if (mine.status !== "failed" && !isUnseen)
        try {
          live().onDone?.(resultOf(mine));
        } catch (cause) {
          globalThis.reportError?.(cause);
        }
    }
  };

  const run = async (mine: Sending): Promise<void> => {
    const { list } = live();
    const isListed = list?.read().some(({ id }) => id === mine.jobId);
    if (list && isListed) {
      list.retry(mine.jobId);
      await mine.current?.catch(() => undefined);
      return;
    }
    mine.controller = new AbortController();
    const name = source ? nameOf(source.file) : "";
    try {
      await (list
        ? list.run(
            {
              id: mine.jobId,
              title: translate()("dataImport.job", { name: name || live().label }),
              unit: "rows",
              done: mine.sent,
              total: mine.queue.length,
              leaves: "lost",
              ...(mine.by && { by: mine.by }),
            },
            (context) => {
              mine.current = send(mine, context);
              return mine.current;
            },
            { retry: true, error: () => translate()("dataImport.sendFailed") },
          )
        : send(mine, { signal: mine.controller.signal, report: () => undefined }));
    } catch (cause) {
      if (mine.status !== "canceled") globalThis.reportError?.(cause);
    }
  };

  const refuse = (why: NonNullable<typeof alert>) => {
    alert = why;
    attempt += 1;
    publish();
  };

  const goNext = async (): Promise<void> => {
    if (live().disabled || sending || !draft) return;
    if (step === "file") {
      if (reading.status === "done") moveTo("match");
      publish();
      return;
    }
    if (step !== "match") return;
    if (draft.draft.missing().length > 0) return refuse("missing");
    alert = undefined;
    const isThere = moveTo("fix");
    publish();
    if (isThere) await runChecks();
  };

  const begin = async (by?: Actor): Promise<{ refused: string } | { finished: Promise<void> }> => {
    const t = translate();
    const mine = draft;
    if (live().disabled || sending || !mine || step !== "fix")
      return { refused: "The import is not ready to start." };
    await runChecks();
    if (draft !== mine || sending || isGone || live().disabled || step !== "fix")
      return { refused: "The import changed before it started." };
    const { wrong, ready } = mine.draft.counts();
    if (checking.status !== "done") {
      attempt += 1;
      publish();
      return { refused: t("dataImport.checkFailed") };
    }
    if (wrong > 0 || ready === 0) {
      refuse(wrong > 0 ? "wrong" : "nothing");
      return { refused: t(wrong > 0 ? "dataImport.stillWrong" : "dataImport.nothingReady") };
    }
    alert = undefined;
    sending = {
      draft: mine.draft,
      queue: mine.draft.ready(),
      read: mine.draft.valueReader(),
      batch: batchSize(),
      sent: 0,
      updated: 0,
      refused: [],
      unconfirmed: 0,
      status: "running",
      isCanceling: false,
      controller: new AbortController(),
      jobId: `import/${newJobId()}`,
      by,
    };
    moveTo("result");
    publish();
    return { finished: run(sending) };
  };

  const agent: ImportAgentAccess = {
    state: readState,
    t: translate,
    fields: () => fields,
    draft: () => draft,
    busy: () => {
      if (live().disabled) return "The import is disabled.";
      if (sending) return "The rows are already being sent.";
      if (reading.status === "running") return "The file is still being read.";
      return draft ? undefined : "The person has not chosen a file with rows.";
    },
    match: (wanted, by) => {
      const isDone = applyMatches(wanted, by);
      if (isDone) void afterMatch();
      return isDone;
    },
    write: (cells) => void writeCells(cells),
    skip: skipRows,
    problemsAt: (row) => {
      const t = translate();
      return draft!.draft
        .problemsAt(row)
        .map(([field, problem]) =>
          [labelOf(field), "message" in problem ? describeCellProblem(problem, t) : problem.text]
            .filter(Boolean)
            .join(": "),
        );
    },
    begin: async (by) => {
      if (step === "match") await goNext();
      const started = await begin(by);
      return "refused" in started ? started.refused : undefined;
    },
  };

  const start = () => {
    clearFile();
    source = undefined;
    const given = live().table;
    if (!given) {
      step = "file";
      return;
    }
    try {
      if (adopt(givenTable(given, limits()))) step = "match";
    } catch (cause) {
      failReading(cause);
      step = "file";
    }
  };

  const followStep = () => {
    const held = live().step;
    if (held === undefined || held === step || sending) return;
    const reachable = !draft ? 0 : draft.draft.missing().length > 0 ? 1 : 2;
    const next = steps[Math.min(steps.indexOf(held), reachable)]!;
    if (next === step) return;
    if (step === "fix") stopChecks();
    step = next;
  };

  start();
  const first = live().step ?? live().defaultStep;
  if (draft && first === "fix" && (draft as { draft: Draft }).draft.missing().length === 0)
    step = "fix";
  if (draft && first === "file") step = "file";

  const rows = createRowSource({
    draft: () => draft?.draft,
    describe: (row) => {
      const t = translate();
      const found = draft!.draft
        .problemsAt(row)
        .map(
          ([field, problem]) =>
            [field, "message" in problem ? describeCellProblem(problem, t) : problem.text] as const,
        );
      const problems: Record<string, string> = {};
      for (const [field, message] of found) if (field !== "") problems[field] ??= message;
      return {
        problems,
        problem: found
          .map(([field, message]) =>
            field === ""
              ? message
              : t("form.problemAt", { label: labelOf(field) ?? field, problem: message }),
          )
          .join("; "),
      };
    },
    write: (row, field, text) => writeCells([{ row, field, text }]),
    skip: (row, isSkipped) => {
      if (!mayEdit()) return false;
      skipRows([row], isSkipped);
      return true;
    },
    listeners: rowListeners,
  });

  const rowOf = (number: number) => draft?.draft.indexOf(number) ?? -1;

  return {
    read: readState,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    connect: () => {
      isGone = false;
      if (step === "fix") void runChecks();
      else void followFormats();
      return () => {
        isGone = true;
        stopReading();
        stopChecks();
        if (sending?.status === "running" && !live().list) sending.controller.abort();
        publish();
      };
    },
    follow: () => {
      const next = keepEqual(fields, live().fields);
      const hasNewFields = next !== fields;
      fields = next;
      const reader = readerKey();
      const hasNewReader = reader !== lastReader;
      lastReader = reader;
      if (draft && !sending) {
        if (hasNewFields) {
          draft.draft.setFields(fields);
          void afterMatch();
        } else if (hasNewReader) {
          draft.draft.readAgain();
          void checkAgain();
        }
      }
      const lastStep = step;
      followStep();
      if (step === "fix" && lastStep !== "fix") void runChecks();
      publish();
    },
    choose: async (file: Blob): Promise<void> => {
      if (mayRead()) await readSource({ file });
    },
    setEncoding: async (encoding: ImportEncoding): Promise<void> => {
      if (mayRead() && !sending && source) await readSource({ ...source, encoding });
    },
    setSeparator: async (separator: string): Promise<void> => {
      if (mayRead() && !sending && source) await readSource({ ...source, separator });
    },
    setSheet: async (sheet: number): Promise<void> => {
      if (!mayRead() || sending || !source || sheet === sheets?.chosen) return;
      await readSource({ ...source, sheet, hasHeader: undefined });
    },
    setHasHeader: async (hasHeader: boolean): Promise<void> => {
      const known = table;
      if (!mayRead() || sending || !known) return;
      if (source) source = { ...source, hasHeader };
      await changeTable(() => ({ ...withHeader(known, hasHeader), isHeaderGuess: false }));
    },
    match: async (key: string, field: string | null): Promise<void> => {
      const index = indexOfKey(key);
      if (!mayEdit() || index === -1) return;
      if (field !== null && labelOf(field) === undefined) return;
      if (applyMatches(new Map([[index, field ?? undefined]]), new Map([[index, "person"]])))
        await afterMatch();
    },
    setFormat: async (
      key: string,
      format: { dateOrder?: DateOrder; decimal?: DecimalMark },
    ): Promise<void> => {
      const index = indexOfKey(key);
      if (!mayEdit() || index === -1) return;
      draft!.draft.setFormat(index, format);
      alert = undefined;
      stopChecks();
      publish();
      if (step === "fix") await checkAgain();
    },
    next: goNext,
    back: () => {
      if (live().disabled || sending) return;
      if (step === "fix") {
        stopChecks();
        moveTo("match");
      } else if (step === "match" && !live().table) moveTo("file");
      alert = undefined;
      publish();
    },
    editCell: (row: number, field: string, text: string): boolean =>
      writeCells([{ row: rowOf(row), field, text }]),
    replaceAll: (field: string, from: string, to: string): number => {
      if (!mayEdit()) return 0;
      const mine = draft!.draft;
      const found = Array.from({ length: mine.count }, (_, row) => row).filter(
        (row) => !mine.isSkipped(row) && mine.text(row, field) === from,
      );
      if (from === to || mine.columnOf(field) === -1) return 0;
      return writeCells(found.map((row) => ({ row, field, text: to }))) ? found.length : 0;
    },
    keepNumbers: (field: string): number => {
      if (!mayEdit()) return 0;
      const mine = draft!.draft;
      const found = mine.rounded(field);
      return writeCells(found.map((row) => ({ row, field, text: mine.text(row, field) })))
        ? found.length
        : 0;
    },
    skipRows: (rowNumbers: readonly number[] | "wrong", isSkipped = true): void => {
      if (!mayEdit()) return;
      const mine = draft!.draft;
      skipRows(
        rowNumbers === "wrong"
          ? mine.wrong()
          : rowNumbers.map(mine.indexOf).filter((row) => row !== -1),
        isSkipped,
      );
    },
    rows: (): RowSource<ImportRow> => rows,
    start: async (): Promise<void> => {
      const started = await begin();
      if ("finished" in started) await started.finished;
    },
    cancel: () => {
      if (sending) {
        if (sending.status !== "running" || sending.isCanceling) return;
        const { list } = live();
        const isListed = list?.read().some(({ id }) => id === sending?.jobId);
        if (list && isListed) list.cancel(sending.jobId);
        else sending.controller.abort();
        return;
      }
      if (reading.status === "running") {
        clearFile();
        source = undefined;
      } else stopChecks();
      publish();
      tellRows();
    },
    retry: async (): Promise<void> => {
      if (live().disabled) return;
      if (sending) {
        if (sending.status === "failed") await run(sending);
      } else if (reading.status === "failed" && source) await readSource(source);
      else if (step === "fix" && checking.status !== "running") await runChecks();
    },
    reset: () => {
      if (live().disabled || sending?.status === "running") return;
      const lastStep = step;
      start();
      if (step !== lastStep) live().onStepChange?.(step, createChange("step"));
      publish();
      tellRows();
      void followFormats();
    },
    offer: (
      operator: Pick<Operator, "offer" | "changes">,
      { noun = "Import" }: { noun?: string } = {},
    ) => {
      let isWithdrawn = false;
      let withdraw: (() => void) | undefined;
      import("./agent.ts")
        .then(({ importActions }) => {
          if (!isWithdrawn) withdraw = operator.offer(importActions(agent, operator, noun));
        })
        .catch((cause: unknown) => globalThis.reportError?.(cause));
      return () => {
        isWithdrawn = true;
        withdraw?.();
      };
    },
  };
}

export type ImportSession<F extends readonly ImportField[] = readonly ImportField[]> = ReturnType<
  typeof createImportSession<F>
>;
