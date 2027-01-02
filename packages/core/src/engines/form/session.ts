import { createChange, type ChangeDetails } from "../../change.ts";
import { keepEqual } from "../../keep-equal.ts";
import { sameValue } from "../../same-value.ts";
import { translateGroup } from "../../translate.ts";
import type { Operator } from "../bridge/operator.ts";
import {
  adoptedCell,
  cellWith,
  newRow,
  placeAt,
  placesOf,
  refusedCell,
  shownText,
  typedCell,
  valueIn,
  type Cell,
  type Place,
  type Refusal,
  type Row,
} from "./cells.ts";
import type { Field, FieldNameOf, FormStartOf, FormValuesOf, SaveError } from "./fields.ts";
import { fieldText } from "./field-text.ts";
import { formEntries } from "./read-form-data.ts";
import {
  describeProblem,
  formTexts,
  inputNamesOf,
  problemsWith,
  refusedProblem,
  settledValue,
  shownValue,
  unofferedIn,
  valuesOf,
  withKnownOptions,
  type FieldProblem,
  type FormError,
  type FormTranslate,
  type Values,
} from "./values.ts";

export interface SaveResult<F = readonly Field[]> {
  errors?: readonly SaveError<F>[] | null | undefined;
  conflict?: { values: FormStartOf<F>; by?: string | undefined } | undefined;
  values?: FormStartOf<F> | undefined;
}

export interface SaveContext<F = readonly Field[]> {
  changed: readonly FieldNameOf<F>[];
  signal: AbortSignal;
}

export interface FormStep<F = readonly Field[]> {
  readonly label: string;
  readonly title?: string;
  readonly fields?: readonly FieldNameOf<F>[];
  readonly review?: boolean;
}

export type FormChangeReason = "edit" | "add" | "remove" | "move" | "save" | "reset";

export interface FormOptions<F extends readonly Field[] = readonly Field[]> {
  fields: F;
  values?: FormStartOf<F> | undefined;
  defaultValues?: FormStartOf<F> | undefined;
  onValuesChange?:
    | ((values: Partial<FormValuesOf<F>>, details: ChangeDetails<FormChangeReason>) => void)
    | undefined;
  onSave: (
    values: FormValuesOf<F>,
    context: SaveContext<F>,
  ) => void | SaveResult<F> | Promise<void | SaveResult<F>>;
  check?:
    | ((values: FormValuesOf<F>) => Partial<Record<FieldNameOf<F>, string | undefined>> | undefined)
    | undefined;
  errors?: readonly SaveError<F>[] | undefined;
  saveOn?: "submit" | "change" | undefined;
  steps?: readonly FormStep<F>[] | undefined;
  step?: number | undefined;
  defaultStep?: number | undefined;
  onStepChange?: ((step: number, details: ChangeDetails<"step">) => void) | undefined;
  showErrors?: "submit" | "blur" | undefined;
  onDirtyChange?: ((isDirty: boolean) => void) | undefined;
}

export interface FormSessionOptions<
  F extends readonly Field[] = readonly Field[],
> extends FormOptions<F> {
  disabled?: boolean | undefined;
  locale?: string | undefined;
  t?: FormTranslate | undefined;
}

export interface FieldState {
  key: string;
  field: Field;
  inputName: string;
  endName: string | undefined;
  value: unknown;
  text: string;
  isUnreadable: boolean;
  error: string | undefined;
  theirs: string | undefined;
  rows: readonly RowState[] | undefined;
}

export interface RowState {
  id: string;
  fields: readonly FieldState[];
}

export interface StepState {
  label: string;
  title: string;
  names: readonly string[];
  isReview: boolean;
}

export interface FormState {
  fields: readonly FieldState[];
  values: Values;
  changed: readonly string[];
  isDirty: boolean;
  status: "idle" | "waiting" | "running" | "done" | "failed";
  missing: readonly string[];
  problems: readonly FormError[];
  alerts: readonly string[];
  attempt: number;
  conflict: { by: string | undefined; names: readonly string[] } | undefined;
  steps: readonly StepState[];
  step: number;
  isLastStep: boolean;
}

export interface FormAgentAccess {
  fields: () => readonly Field[];
  state: () => FormState;
  value: (name: string) => unknown;
  busy: (name: string) => string | undefined;
  write: (name: string, value: unknown) => void;
  problems: () => readonly string[];
  send: () => Promise<void>;
  savesOnChange: () => boolean;
  text: (field: Field, value: unknown) => string;
  describe: (problem: FieldProblem) => string;
}

export interface AdoptOptions {
  drawnByApp?: readonly string[] | undefined;
  focused?: string | undefined;
}

interface ShownProblem {
  source: "own" | "check" | "server";
  problem: FieldProblem | string;
}

interface Sent {
  changed: ReadonlyMap<string, unknown>;
  places: readonly Place[];
  isByPerson: boolean;
}

const closed = "The form closed before it was saved.";

const keepList = <T>(last: readonly T[] | undefined, next: readonly T[]): readonly T[] =>
  last?.length === next.length && next.every((item, index) => item === last[index]) ? last : next;

const keepParts = <T extends object>(last: T | undefined, next: T): T =>
  last && (Object.keys(next) as (keyof T)[]).every((key) => Object.is(last[key], next[key]))
    ? last
    : next;

const isPromise = <T>(value: T | Promise<T>): value is Promise<T> =>
  typeof (value as { then?: unknown } | undefined)?.then === "function";

const savesAtOnce = ({ type }: Field) =>
  type !== "text" &&
  type !== "email" &&
  type !== "url" &&
  type !== "password" &&
  type !== "number" &&
  type !== "integer" &&
  type !== "date-time";

const isPicked = ({ type }: Field) => type === "boolean" || type === "choice" || type === "choices";

export function createFormSession<const F extends readonly Field[]>(
  options: () => FormSessionOptions<F>,
) {
  type Options = FormSessionOptions;
  const live = options as unknown as () => Options;
  const listeners = new Set<() => void>();
  const offers = new Set<() => void>();
  const base = new Map<string, unknown>();
  const shown = new Map<string, ShownProblem>();
  const theirs = new Map<string, unknown>();
  const decided = new Set<string>();
  const due = new Map<string, unknown>();
  const unknown = new Set<string>();
  const cells = new Map<string, Cell>();
  const types = new Map<string, Field["type"]>();
  const unoffered = new Map<string, Set<string>>();
  const unsettled = new Set<string>();
  let given = live();
  let fields: readonly Field[] = given.fields;
  let step = 0;
  let status: FormState["status"] = "idle";
  let alerts: readonly string[] = [];
  let hasFailed = false;
  let attempt = 0;
  let conflict: { by: string | undefined } | undefined;
  let editing: string | undefined;
  let saving: { controller: AbortController; changed: Sent["changed"] } | undefined;
  let missing: readonly string[] = [];
  let isUnsent = false;
  let isGone = false;
  let isReconciling = false;
  let rowCount = 0;

  const newId = () => {
    rowCount += 1;
    return `row-${rowCount}`;
  };
  const translate = (): FormTranslate => given.t ?? translateGroup(formTexts, given.locale);
  const fieldNamed = (name: string) => fields.find((field) => field.name === name);
  const places = () => placesOf(fields, cells);
  const cellOf = (name: string): Cell => cells.get(name) ?? { value: undefined };
  const current = (field: Field) => valueIn(field, cellOf(field.name));
  const values = (): Values => valuesOf(fields, (_, field) => current(field));
  const hasUnreadable = (field: Field) =>
    placesOf([field], cells).some(({ cell }) => cell.isUnreadable);
  const isChanged = (field: Field) =>
    hasUnreadable(field) || !sameValue(current(field), base.get(field.name));
  const savesOnChange = () => live().saveOn === "change";
  const isUnsaved = (field: Field) =>
    isChanged(field) || (savesOnChange() && unknown.has(field.name));
  const isOnItsWay = (field: Field) =>
    saving !== undefined &&
    saving.changed.has(field.name) &&
    !hasUnreadable(field) &&
    sameValue(saving.changed.get(field.name), current(field));

  const isUndecided = (name: string) => theirs.has(name) && !decided.has(name);
  const isWaitingOrSent = (field: Field) =>
    isUnsaved(field) || due.has(field.name) || (saving?.changed.has(field.name) ?? false);

  const know = (field: Field, value: unknown) => {
    const news = unofferedIn(field, value);
    for (const [path, one] of news)
      unoffered.set(path, (unoffered.get(path) ?? new Set<string>()).add(one));
    if (news.length === 0) return;
    const { name } = field;
    const own = given.fields.find((one) => one.name === name)!;
    fields = fields.map((one) => (one.name === name ? withKnownOptions(own, unoffered) : one));
  };

  const start = () => {
    for (const field of fields) {
      const { name, type } = field;
      if (types.get(name) === type) continue;
      const first = given.values ?? given.defaultValues ?? {};
      const own = "value" in field && !given.values ? field.value : undefined;
      const value = Object.hasOwn(first, name) ? first[name] : own;
      const cell = cellWith(field, value, newId);
      know(field, value);
      types.set(name, type);
      cells.set(name, cell);
      base.set(name, valueIn(field, cell));
      shown.delete(name);
      theirs.delete(name);
      due.delete(name);
      unknown.delete(name);
    }
  };

  const steps = (): readonly StepState[] => {
    const list = given.steps ?? [];
    const named = new Set(list.flatMap((one) => one.fields ?? []));
    const last = list.findLastIndex((one) => !one.review);
    return list.map(({ label, title = label, fields: own = [], review = false }, index) => ({
      label,
      title,
      isReview: review,
      names: fields
        .map(({ name }) => name)
        .filter((name) => own.includes(name) || (index === last && !named.has(name))),
    }));
  };
  const clampStep = (to: number) => Math.min(Math.max(to, 0), Math.max(steps().length - 1, 0));
  const isLast = () => step >= steps().length - 1;

  let state: FormState | undefined;
  let fieldStates = new Map<string, FieldState>();
  let rowStates = new Map<string, RowState>();

  const build = (): FormState => {
    const t = translate();
    const lastFields = fieldStates;
    const lastRows = rowStates;
    fieldStates = new Map();
    rowStates = new Map();
    const messageAt = (key: string) => {
      const problem = shown.get(key)?.problem;
      return problem === undefined || typeof problem === "string"
        ? problem
        : describeProblem(problem, t);
    };
    const all = places();
    const inRows = Map.groupBy(all, ({ row }) => row);
    const stateOf = (one: Place, rows?: readonly RowState[]) => {
      const { key, field, cell, path } = one;
      const [inputName = path, endName] = inputNamesOf(field, path);
      const next: FieldState = {
        key,
        field,
        inputName,
        endName,
        value: shownValue(field, cell.value),
        text: shownText(field, cell),
        isUnreadable: cell.isUnreadable ?? false,
        error: messageAt(key),
        theirs:
          one.row === undefined && theirs.has(key)
            ? fieldText(field, theirs.get(key), given.locale, t) || t("form.empty")
            : undefined,
        rows,
      };
      const kept = keepParts(lastFields.get(key), next);
      fieldStates.set(key, kept);
      return kept;
    };
    const next = fields.map((field) => {
      const own = all.find(({ key }) => key === field.name)!;
      if (field.type !== "list") return stateOf(own);
      const rows = (own.cell.rows ?? []).map(({ id }) => {
        const row = lastRows.get(id);
        const parts = keepList(
          row?.fields,
          (inRows.get(id) ?? []).map((one) => stateOf(one)),
        );
        const kept = keepParts(row, { id, fields: parts });
        rowStates.set(id, kept);
        return kept;
      });
      return stateOf(own, keepList(lastFields.get(own.key)?.rows, rows));
    });
    const stepStates = keepEqual(state?.steps, steps());
    const visible = stepStates[step]?.names;
    const changed = fields.filter(isChanged).map(({ name }) => name);
    const nextValues = values();
    return keepParts(state, {
      fields: keepList(state?.fields, next),
      values: state && sameValue(state.values, nextValues) ? state.values : nextValues,
      changed: keepList(state?.changed, changed),
      isDirty: fields.some(isUnsaved) || due.size > 0,
      status,
      missing: keepEqual(
        state?.missing,
        fields.filter(({ name }) => missing.includes(name)).map(({ label }) => label),
      ),
      problems: keepEqual(
        state?.problems,
        all.flatMap(({ key, name, field, path }) => {
          const message = messageAt(key);
          return message === undefined || (visible && !visible.includes(name))
            ? []
            : [{ field: inputNamesOf(field, path)[0]!, message }];
        }),
      ),
      alerts: keepEqual(state?.alerts, [...alerts, ...(hasFailed ? [t("form.failed")] : [])]),
      attempt,
      conflict: keepEqual(
        state?.conflict,
        conflict && {
          by: conflict.by,
          names: fields.map(({ name }) => name).filter((name) => theirs.has(name)),
        },
      ),
      steps: stepStates,
      step,
      isLastStep: isLast(),
    });
  };

  const tellDirty = () => {
    const next = fields.some(
      (field) => (isUnsaved(field) && !isOnItsWay(field)) || due.has(field.name),
    );
    if (next === isUnsent || (isGone && next)) return;
    isUnsent = next;
    live().onDirtyChange?.(next);
  };
  const dropSettledTheirs = () => {
    const count = theirs.size;
    for (const [name, value] of theirs) {
      const field = fieldNamed(name);
      if (field && !hasUnreadable(field) && sameValue(value, current(field))) theirs.delete(name);
    }
    if (theirs.size === count || theirs.size > 0 || fields.some(isUnsaved)) return;
    conflict = undefined;
    if (!saving) status = "idle";
  };
  const publish = () => {
    dropSettledTheirs();
    const last = state!;
    const next = build();
    if (next !== last) {
      state = next;
      for (const listener of listeners) listener();
    }
    tellDirty();
  };

  const ownProblems = (names?: readonly string[]) => {
    const all = places();
    const found = new Map<string, FieldProblem>();
    for (const field of fields) {
      if (names && !names.includes(field.name)) continue;
      for (const { path, problem } of problemsWith(field, current(field)))
        found.set(placeAt(all, path)?.key ?? field.name, problem);
    }
    for (const { key, name, field, cell } of all)
      if (cell.isUnreadable && (!names || names.includes(name)))
        found.set(key, refusedProblem(field, cell.refusal));
    return found;
  };
  const checkErrors = (checked: Values): SaveError[] =>
    Object.entries(live().check?.(checked as FormValuesOf<readonly Field[]>) ?? {}).flatMap(
      ([field, message]) => (message === undefined ? [] : [{ field, message }]),
    );
  const place = (
    errors: readonly SaveError[],
    source: "check" | "server",
    sentPlaces = places(),
  ) => {
    const known = new Set(places().map(({ key }) => key));
    const placed: string[] = [];
    for (const { field, message } of errors) {
      const key = field === undefined ? undefined : placeAt(sentPlaces, field)?.key;
      if (key === undefined || !known.has(key)) alerts = [...alerts, message];
      else {
        shown.set(key, { source, problem: message });
        placed.push(key);
      }
    }
    return placed;
  };
  const clear = (...sources: ShownProblem["source"][]) => {
    for (const [key, { source }] of shown) if (sources.includes(source)) shown.delete(key);
  };

  const recheck = (edited: (key: string) => boolean) => {
    for (const [key, { source }] of shown)
      if (source === "server" && edited(key)) shown.delete(key);
    if (shown.size === 0) return;
    const own = ownProblems();
    let checked: ReadonlyMap<string, string> | undefined;
    if (own.size === 0 && [...shown.values()].some(({ source }) => source === "check")) {
      const all = places();
      checked = new Map(
        checkErrors(values()).map(({ field = "", message }) => [
          placeAt(all, field)?.key ?? "",
          message,
        ]),
      );
    }
    for (const [key, { source }] of shown) {
      if (source === "server" || (source === "check" && !checked && !edited(key))) continue;
      const problem = source === "own" ? own.get(key) : checked?.get(key);
      if (problem === undefined) shown.delete(key);
      else shown.set(key, { source, problem });
    }
  };

  const reconcile = () => {
    isReconciling = false;
    followValues(live().values);
    publish();
  };
  const reconcileSoon = () => {
    if (isReconciling || live().values === undefined) return;
    isReconciling = true;
    setTimeout(reconcile);
  };
  const followValues = (next: Options["values"]) => {
    if (next === undefined) return;
    for (const field of fields) {
      const { name } = field;
      const value = Object.hasOwn(next, name) ? next[name] : undefined;
      if (sameValue(settledValue(field, value), current(field))) continue;
      know(field, value);
      cells.set(name, cellWith(field, value, newId, cells.get(name)));
      recheck((key) => key === name || key.startsWith(`${name}/`));
    }
  };

  const tell = (reason: FormChangeReason) => {
    const details = createChange(reason);
    live().onValuesChange?.(values() as Partial<FormValuesOf<readonly Field[]>>, details);
    reconcileSoon();
    return !details.canceled;
  };
  const edit = (name: string, next: Cell, key: string, reason: FormChangeReason) => {
    const field = fieldNamed(name)!;
    const last = cellOf(name);
    cells.set(name, next);
    if (!sameValue(valueIn(field, last), valueIn(field, next)) && !tell(reason)) {
      cells.set(name, last);
      return false;
    }
    if (theirs.has(name)) decided.add(name);
    recheck((other) => other === key || other === name);
    if (status === "done") status = "idle";
    publish();
    return true;
  };
  const placeOf = (key: string) => places().find((one) => one.key === key);
  const cellAt = (at: Place, next: Cell): Cell =>
    at.row === undefined
      ? next
      : {
          value: undefined,
          rows: (cellOf(at.name).rows ?? []).map((row) =>
            row.id === at.row
              ? { ...row, cells: new Map([...row.cells, [at.field.name, next]]) }
              : row,
          ),
        };
  const editCell = (at: Place, next: Cell) => edit(at.name, cellAt(at, next), at.key, "edit");
  const refuseText = (found: ReadonlyMap<string, Refusal | undefined>) => {
    let hasNews = false;
    for (const [key, refusal] of found) {
      const at = placeOf(key);
      const next = at && refusedCell(at.cell, refusal);
      if (!at || !next || next === at.cell) continue;
      cells.set(at.name, cellAt(at, next));
      hasNews = true;
    }
    if (!hasNews) return;
    recheck(() => false);
    if (status === "done") status = "idle";
    publish();
  };
  const editRows = (
    name: string,
    reason: FormChangeReason,
    change: (rows: readonly Row[]) => readonly Row[],
  ) => {
    if (fieldNamed(name)?.type !== "list") return false;
    const isDone = edit(
      name,
      { value: undefined, rows: change(cellOf(name).rows ?? []) },
      name,
      reason,
    );
    if (isDone && savesOnChange()) commit(name);
    return isDone;
  };

  const take = (name: string, value: unknown) => {
    know(fieldNamed(name)!, value);
    const field = fieldNamed(name)!;
    cells.set(name, cellWith(field, value, newId, cells.get(name)));
    base.set(name, current(field));
    recheck((key) => key === name || key.startsWith(`${name}/`));
  };

  const succeed = (saved: SaveResult["values"], { changed }: Sent) => {
    for (const [name, value] of changed) {
      base.set(name, value);
      theirs.delete(name);
      decided.delete(name);
      unknown.delete(name);
    }
    let hasTaken = false;
    for (const [name, value] of Object.entries(saved ?? {})) {
      const field = fieldNamed(name);
      if (!field) continue;
      const next = settledValue(field, value);
      unknown.delete(name);
      if (isChanged(field)) base.set(name, next);
      else if (!sameValue(next, current(field))) {
        take(name, value);
        hasTaken = true;
      }
    }
    if (theirs.size === 0) conflict = undefined;
    status = savesOnChange() && shown.size + theirs.size > 0 ? "failed" : "done";
    if (hasTaken) tell("save");
  };

  const meet = ({ values: held, by }: NonNullable<SaveResult["conflict"]>, { changed }: Sent) => {
    let hasNews = false;
    let hasTaken = false;
    for (const [name, value] of Object.entries(held)) {
      const field = fieldNamed(name);
      if (!field) continue;
      const next = settledValue(field, value);
      unknown.delete(name);
      if (sameValue(next, base.get(name))) continue;
      hasNews = true;
      const isMine = isChanged(field);
      base.set(name, next);
      if (!isMine) {
        take(name, value);
        hasTaken = true;
      }
      due.delete(name);
      decided.delete(name);
      if (isChanged(field)) theirs.set(name, next);
      else theirs.delete(name);
    }
    if (!hasNews)
      for (const name of changed.keys()) {
        const field = fieldNamed(name);
        if (!field || !decided.has(name) || !Object.hasOwn(held, name) || !isChanged(field))
          continue;
        decided.delete(name);
        due.delete(name);
        theirs.set(name, base.get(name));
      }
    conflict = { by };
    status = "failed";
    if (hasTaken) tell("save");
    return hasNews;
  };

  const queueAgain = (changed: Iterable<readonly [string, unknown]>) => {
    for (const [name, value] of changed) {
      const field = fieldNamed(name);
      if (field && !due.has(name) && sameValue(value, current(field))) due.set(name, value);
    }
  };

  const run = (payload: Values, sent: Sent): Promise<readonly string[]> => {
    const mine = { controller: new AbortController(), changed: sent.changed };
    saving = mine;
    alerts = [];
    hasFailed = false;
    clear("check");
    for (const [key, { source }] of shown) {
      const name = sent.places.find((one) => one.key === key)?.name ?? key;
      if (source === "server" && (!savesOnChange() || sent.changed.has(name))) shown.delete(key);
    }
    const isOver = () => saving !== mine;
    const finish = (result: SaveResult | void): readonly string[] => {
      if (isOver()) return [closed];
      saving = undefined;
      const newer = due.size > 0;
      const errors = result?.errors ?? [];
      if (errors.length === 0 && !result?.conflict) {
        succeed(result?.values, sent);
        if (savesOnChange()) pump();
        publish();
        return [];
      }
      const hasNews = result?.conflict ? meet(result.conflict, sent) : false;
      status = "failed";
      if (errors.length === 0 && !savesOnChange() && theirs.size === 0 && !fields.some(isChanged)) {
        conflict = undefined;
        status = "idle";
      }
      const all = places();
      const isStale = ({ field }: SaveError) => {
        const old = field === undefined ? undefined : placeAt(sent.places, field);
        const now = old && all.find(({ key }) => key === old.key);
        return (
          savesOnChange() &&
          old &&
          now &&
          !sameValue(valueIn(old.field, old.cell), valueIn(now.field, now.cell))
        );
      };
      const placed = place(
        errors.filter((error) => !isStale(error)),
        "server",
        sent.places,
      );
      if (savesOnChange()) {
        const wrong = new Set(
          errors.flatMap(({ field = "" }) => placeAt(sent.places, field)?.name ?? []),
        );
        const again = [...sent.changed].filter(([name]) => !wrong.has(name) && !theirs.has(name));
        queueAgain(again);
        const hasProgress = hasNews || again.length < sent.changed.size;
        if (theirs.size === 0 && hasNews) conflict = undefined;
        if (newer || hasProgress) pump();
      } else if (sent.isByPerson && placed.length > 0) refuse();
      publish();
      return errors.length > 0
        ? errors.map(({ message }) => message)
        : ["Someone else changed this form. Read it again before you send it."];
    };
    const fail = (cause: unknown): readonly string[] => {
      if (isOver()) return [closed];
      saving = undefined;
      const newer = due.size > 0;
      status = "failed";
      hasFailed = true;
      for (const name of sent.changed.keys()) unknown.add(name);
      if (savesOnChange()) {
        queueAgain(sent.changed);
        if (newer) pump();
      }
      publish();
      globalThis.reportError?.(cause);
      return ["The app did not save the form."];
    };
    status = "running";
    missing = [];
    tellDirty();
    try {
      const result = live().onSave(payload as FormValuesOf<readonly Field[]>, {
        changed: [...sent.changed.keys()],
        signal: mine.controller.signal,
      });
      if (!isPromise(result)) return Promise.resolve(finish(result));
      publish();
      return result.then(finish, fail);
    } catch (cause) {
      return Promise.resolve(fail(cause));
    }
  };

  const sentNow = (changed: ReadonlyMap<string, unknown>, isByPerson: boolean): Sent => ({
    changed,
    places: places(),
    isByPerson,
  });

  const settle = () => {
    if (!savesOnChange() || status !== "failed" || saving) return;
    if (due.size + theirs.size + shown.size > 0 || fields.some(isUnsaved)) return;
    status = "done";
    alerts = [];
    hasFailed = false;
    conflict = undefined;
  };
  const pump = () => {
    if (saving) return;
    for (const [name, value] of due) {
      if (!fieldNamed(name) || (!unknown.has(name) && sameValue(value, base.get(name))))
        due.delete(name);
    }
    missing = [];
    if (status === "waiting") status = "idle";
    if (due.size === 0) return settle();
    const payload = valuesOf(fields, (name) => (due.has(name) ? due.get(name) : base.get(name)));
    missing = fields
      .filter(({ name, required }) => required && !Object.hasOwn(payload, name))
      .map(({ name }) => name);
    if (missing.length > 0) {
      status = "waiting";
      return;
    }
    clear("check");
    const errors = checkErrors(payload);
    if (errors.length > 0) {
      alerts = [];
      place(errors, "check");
      return;
    }
    const changed = new Map(due);
    due.clear();
    void run(payload, sentNow(changed, false));
  };
  const queue = (name: string) => {
    const value = current(fieldNamed(name)!);
    if (saving?.changed.has(name) && sameValue(saving.changed.get(name), value)) due.delete(name);
    else due.set(name, value);
  };
  const holdBack = (name: string) => {
    if (due.delete(name)) pump();
  };
  const commit = (key: string) => {
    const at = placeOf(key);
    if (!at) return;
    const own = ownProblems([at.name]);
    const problem = own.get(key);
    if (problem) shown.set(key, { source: "own", problem });
    if (own.size === 0) {
      queue(at.name);
      pump();
    } else holdBack(at.name);
    publish();
  };
  const leaveField = (key: string) => {
    if (editing === key) editing = undefined;
    const at = placeOf(key);
    if (!at) return;
    const problem = live().showErrors === "blur" ? ownProblems([at.name]).get(key) : undefined;
    if (problem) shown.set(key, { source: "own", problem });
    if (savesOnChange()) {
      if (!isUndecided(at.name) && isWaitingOrSent(fieldNamed(at.name)!)) commit(key);
      settle();
    }
    publish();
  };

  const enter = (key: string, value: unknown): boolean => {
    const at = placeOf(key);
    if (!at) return false;
    if (!savesAtOnce(at.field)) editing = key;
    const isDone = editCell(at, { value: value ?? undefined });
    if (isDone) unsettled.add(key);
    return isDone;
  };
  const settleEntry = (key: string, isOutside: boolean) => {
    const isEntered = unsettled.delete(key);
    const at = placeOf(key);
    if (!at) return;
    if (!savesAtOnce(at.field)) {
      if (isOutside) leaveField(key);
    } else if (isEntered && savesOnChange()) {
      if (!ownProblems([at.name]).has(key)) commit(key);
      else {
        holdBack(at.name);
        publish();
      }
    }
  };

  const moveTo = (to: number) => {
    const next = clampStep(to);
    if (next === step) return;
    const details = createChange("step");
    live().onStepChange?.(next, details);
    if (!details.canceled && live().step === undefined) step = next;
  };
  const refuse = () => {
    attempt += 1;
    const list = steps();
    const wrong = new Set(places().flatMap(({ key, name }) => (shown.has(key) ? [name] : [])));
    const hasProblem = ({ names }: StepState) => names.some((name) => wrong.has(name));
    const now = list[step];
    if (now && !hasProblem(now)) {
      const first = list.findIndex(hasProblem);
      if (first !== -1) moveTo(first);
    }
  };
  const isValid = (names?: readonly string[]) => {
    const own = ownProblems(names);
    for (const { key, name } of places()) {
      const problem = own.get(key);
      if (problem) shown.set(key, { source: "own", problem });
      else if ((!names || names.includes(name)) && shown.get(key)?.source === "own")
        shown.delete(key);
    }
    return own.size === 0;
  };
  const goTo = (to: number) => {
    const next = clampStep(to);
    const wrong = steps().findIndex(
      ({ names }, index) => index >= step && index < next && !isValid(names),
    );
    if (wrong === -1) moveTo(next);
    else refuse();
    publish();
  };

  const saveAll = (isByPerson: boolean): Promise<readonly string[]> => {
    const payload = values();
    const errors = checkErrors(payload);
    if (errors.length > 0) {
      if (isByPerson) {
        clear("check");
        alerts = [];
        place(errors, "check");
        refuse();
        publish();
      }
      return Promise.resolve(errors.map(({ message }) => message));
    }
    const changed = new Map(
      fields
        .filter((field) => isChanged(field) || unknown.has(field.name))
        .map((field) => [field.name, current(field)] as const),
    );
    return run(payload, sentNow(changed, isByPerson));
  };
  const saveChanges = (enteredIn: string | undefined) => {
    const names = isLast() ? undefined : steps()[step]!.names;
    const isAsked = (name: string) => !names || names.includes(name);
    const isWhole = isValid(names);
    const own = ownProblems(names);
    const wrong = new Set(places().flatMap(({ key, name }) => (own.has(key) ? [name] : [])));
    const open = steps()[step]?.names;
    const decides = (name: string) =>
      enteredIn === undefined
        ? isLast() && (!open || open.includes(name))
        : placeAt(places(), enteredIn)?.name === name;
    for (const field of fields) {
      const { name } = field;
      if (!isAsked(name) || !isWaitingOrSent(field)) continue;
      if (wrong.has(name)) due.delete(name);
      else if (!isUndecided(name) || decides(name)) queue(name);
    }
    pump();
    const isRefused = places().some(
      ({ key, name }) => isAsked(name) && shown.get(key)?.source === "check",
    );
    if (!isWhole || isRefused) refuse();
    else if (!isLast()) moveTo(step + 1);
    publish();
  };
  const submit = (enteredIn?: string) => {
    if (live().disabled) return;
    editing = undefined;
    if (savesOnChange()) return saveChanges(enteredIn);
    if (saving) return;
    if (!isLast()) return goTo(step + 1);
    if (isValid()) return void saveAll(true);
    refuse();
    publish();
  };

  const agent: FormAgentAccess = {
    fields: () => fields,
    state: () => state!,
    value: (name) => {
      const field = fieldNamed(name);
      return field && current(field);
    },
    busy: (name) => {
      const field = fieldNamed(name);
      if (!field) return `The form no longer has the field ${name}.`;
      if (live().disabled) return "The form is disabled.";
      return editing !== undefined && placeOf(editing)?.name === name
        ? `A person is typing in ${field.label}.`
        : undefined;
    },
    write: (name, value) => {
      const reason = agent.busy(name);
      if (reason !== undefined) throw new Error(reason);
      const field = fieldNamed(name)!;
      if (edit(name, cellWith(field, value, newId, cells.get(name)), name, "edit"))
        if (savesOnChange()) commit(name);
    },
    problems: () => {
      const own = ownProblems();
      const all = places();
      return [...own].map(([key, problem]) => {
        const at = all.find((one) => one.key === key)!;
        const list = at.row === undefined ? "" : `${fieldNamed(at.name)!.label}, `;
        return `${list}${at.field.label}: ${describeProblem(problem, translate())}`;
      });
    },
    send: async () => {
      if (live().disabled) throw new Error("The form is disabled.");
      if (saving) throw new Error("The form is already being saved.");
      const wrong = agent.problems();
      const messages = wrong.length > 0 ? wrong : await saveAll(false);
      if (messages.length > 0) throw new Error(messages.join(". "));
    },
    savesOnChange,
    text: (field, value) =>
      fieldText(field, value, given.locale, translate()) || translate()("form.empty"),
    describe: (problem) => describeProblem(problem, translate()),
  };

  start();
  place(given.errors ?? [], "server");
  step = clampStep(
    given.step ??
      given.defaultStep ??
      Math.max(
        steps().findIndex(({ names }) => names.some((name) => shown.has(name))),
        0,
      ),
  );
  state = build();

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    read: () => state!,
    field: (key: string): FieldState | undefined => fieldStates.get(key),
    follow: (next: FormSessionOptions<F>) => {
      const last = given;
      given = next as unknown as Options;
      const nextFields = keepList(
        fields,
        given.fields.map((field) =>
          keepEqual(fieldNamed(field.name), withKnownOptions(field, unoffered)),
        ),
      );
      const hasNewFields = nextFields !== fields;
      fields = nextFields;
      if (hasNewFields) {
        start();
        recheck(() => false);
        for (const renew of offers) renew();
      }
      if (keepEqual(last.errors, given.errors) !== last.errors) {
        clear("server");
        alerts = [];
        place(given.errors ?? [], "server");
      }
      followValues(given.values);
      step = clampStep(given.step ?? step);
      publish();
    },
    connect: () => {
      isGone = false;
      pump();
      publish();
      return () => {
        isGone = true;
        if (savesOnChange()) {
          const keys = new Set(unsettled);
          if (editing !== undefined) keys.add(editing);
          editing = undefined;
          for (const key of keys) {
            const at = placeOf(key);
            const mayBeRefused =
              unsettled.delete(key) && at && valueIn(at.field, at.cell) === undefined;
            if (at && !mayBeRefused && !isUndecided(at.name)) commit(key);
          }
          return;
        }
        if (!saving) return;
        saving.controller.abort();
        for (const name of saving.changed.keys()) unknown.add(name);
        saving = undefined;
        status = "idle";
        publish();
      };
    },
    type: (key: string, text: string | readonly string[], isUnreadable = false): boolean => {
      const at = placeOf(key);
      if (!at) return false;
      editing = key;
      return editCell(
        at,
        typeof text === "string"
          ? typedCell(at.field, text, isUnreadable, at.cell)
          : refusedCell({ value: text }, isUnreadable ? {} : undefined),
      );
    },
    change: (key: string, value: unknown, isOutside = false): boolean => {
      const isDone = enter(key, value);
      settleEntry(key, isOutside);
      return isDone;
    },
    enter,
    settle: settleEntry,
    refuse: refuseText,
    blur: leaveField,
    adopt: (
      data: FormData,
      names: readonly string[],
      unreadable: readonly string[] = [],
      { drawnByApp = [], focused }: AdoptOptions = {},
    ) => {
      const entries = formEntries(data);
      const unread = new Set(unreadable);
      const drawn = new Set(drawnByApp);
      const news: string[] = [];
      for (const field of fields) {
        const { name } = field;
        if (!names.includes(name)) continue;
        const last = cellOf(name);
        const next = adoptedCell(field, last, entries, name, unread, drawn);
        if (next === last) continue;
        cells.set(name, next);
        if (!sameValue(valueIn(field, last), valueIn(field, next))) news.push(name);
      }
      if (news.length > 0) tell("edit");
      const at = focused === undefined ? undefined : placeAt(places(), focused);
      const entered = fields.filter((field) => names.includes(field.name) && isChanged(field));
      const typing =
        at && entered.some(({ name }) => name === at.name) && !isPicked(at.field) ? at : undefined;
      editing = typing?.key;
      if (savesOnChange()) for (const { name } of entered) if (name !== typing?.name) commit(name);
      publish();
    },
    addRow: (name: string, row: Values = {}): string | undefined => {
      const field = fieldNamed(name);
      if (field?.type !== "list") return undefined;
      const added = newRow(field.fields, row, newId);
      return editRows(name, "add", (rows) => [...rows, added]) ? added.id : undefined;
    },
    removeRow: (name: string, id: string): boolean =>
      editRows(name, "remove", (rows) => rows.filter((row) => row.id !== id)),
    moveRow: (name: string, id: string, to: number): boolean =>
      editRows(name, "move", (rows) => {
        const moved = rows.find((row) => row.id === id);
        return moved
          ? rows.filter((row) => row !== moved).toSpliced(Math.max(to, 0), 0, moved)
          : rows;
      }),
    takeTheirs: (name: string) => {
      if (!theirs.has(name)) return;
      const value = theirs.get(name);
      theirs.delete(name);
      due.delete(name);
      take(name, value);
      shown.delete(name);
      if (savesOnChange() && saving?.changed.has(name)) queue(name);
      if (!fields.some(isUnsaved)) {
        conflict = undefined;
        status = saving ? status : "idle";
      }
      tell("edit");
      publish();
    },
    keepMine: (name: string) => {
      if (!savesOnChange() || !theirs.has(name)) return;
      decided.add(name);
      if (ownProblems([name]).size === 0) theirs.delete(name);
      commit(name);
    },
    submit,
    goTo,
    back: () => goTo(step - 1),
    reset: () => {
      for (const { name } of fields) {
        know(fieldNamed(name)!, base.get(name));
        cells.set(name, cellWith(fieldNamed(name)!, base.get(name), newId, cells.get(name)));
      }
      shown.clear();
      theirs.clear();
      due.clear();
      alerts = [];
      hasFailed = false;
      conflict = undefined;
      editing = undefined;
      missing = [];
      if (!saving) status = "idle";
      tell("reset");
      if (savesOnChange()) {
        for (const name of [...(saving?.changed.keys() ?? []), ...unknown])
          if (fieldNamed(name)) queue(name);
        pump();
      }
      publish();
    },
    text: (key: string): string => {
      const at = placeOf(key);
      return at ? fieldText(at.field, valueIn(at.field, at.cell), given.locale, translate()) : "";
    },
    offer: (operator: Pick<Operator, "offer">, about: { noun?: string; title?: string } = {}) => {
      let isOver = false;
      let withdraw: (() => void) | undefined;
      let renew: (() => void) | undefined;
      import("./agent.ts")
        .then(({ formActions }) => {
          if (isOver) return;
          renew = () => {
            withdraw?.();
            try {
              withdraw = operator.offer(formActions(agent, about));
            } catch (cause) {
              throw new Error("Give each form its own short actionNoun.", { cause });
            }
          };
          renew();
          offers.add(renew);
        })
        .catch((cause: unknown) => globalThis.reportError?.(cause));
      return () => {
        isOver = true;
        if (renew) offers.delete(renew);
        withdraw?.();
      };
    },
  };
}

export type FormSession<F extends readonly Field[] = readonly Field[]> = ReturnType<
  typeof createFormSession<F>
>;
