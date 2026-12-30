import * as Y from "yjs";
import type { Actor } from "../engines/runs/events.ts";
import type {
  RecordPatch,
  SharedPeople,
  SharedPerson,
  SharedRecords,
  SharedText,
} from "../engines/together/index.ts";
import { keepEqual } from "../keep-equal.ts";
import { sameValue } from "../same-value.ts";
import { moveEdits, textEdits } from "../text-edits.ts";

interface Opened {
  destroy: () => void;
}

const createListeners = <A extends unknown[]>() => {
  const listeners = new Set<(...args: A) => void>();
  return {
    tell: (...args: A) => {
      const told = [...listeners];
      for (const listener of told) listener(...args);
    },
    subscribe: (listener: (...args: A) => void) => {
      const own = (...args: A) => listener(...args);
      listeners.add(own);
      return () => void listeners.delete(own);
    },
  };
};

const writeText = (text: Y.Text, next: string, from: string | undefined) => {
  const live = text.toString();
  const edits = textEdits(from ?? live, next);
  const moved = from === undefined ? edits : moveEdits(edits, from, live);
  for (const { from: start, to, text: added } of moved.toReversed()) {
    text.delete(start, to - start);
    text.insert(start, added);
  }
};

export interface YjsTextOptions {
  groupWithin?: number;
}

export const yjsText = (
  text: Y.Text,
  { groupWithin = 500 }: YjsTextOptions = {},
): SharedText & Opened => {
  const { tell, subscribe } = createListeners<[]>();
  const own = {};
  const history = new Y.UndoManager(text, {
    trackedOrigins: new Set([own]),
    captureTimeout: groupWithin,
  });
  const follow = () => tell();
  const step = (kind: "undo" | "redo") => {
    const isDone = history[kind]() !== null;
    if (!isDone) tell();
    return isDone;
  };
  text.observe(follow);
  for (const name of ["stack-item-added", "stack-item-popped", "stack-cleared"] as const)
    history.on(name, follow);
  return {
    read: () => text.toString(),
    write: (next, { from, by } = {}) =>
      text.doc!.transact(() => writeText(text, next, from), by && by.kind !== "person" ? by : own),
    placeAt: (offset) => JSON.stringify(Y.createRelativePositionFromTypeIndex(text, offset)),
    offsetOf: (place) => {
      try {
        const relative = Y.createRelativePositionFromJSON(JSON.parse(place));
        const found = Y.createAbsolutePositionFromRelativePosition(relative, text.doc!);
        return found?.type === text ? found.index : null;
      } catch {
        return null;
      }
    },
    subscribe,
    undo: () => step("undo"),
    redo: () => step("redo"),
    canUndo: () => history.canUndo(),
    canRedo: () => history.canRedo(),
    destroy: () => {
      text.unobserve(follow);
      history.destroy();
    },
  };
};

type Fields = Y.Map<unknown>;

export interface YjsRecordsOptions<T> {
  textFields?: readonly (keyof T & string)[];
  orderBy?: keyof T & string;
}

export const yjsRecords = <T extends { id: string }>(
  map: Y.Map<Fields>,
  { textFields = [], orderBy }: YjsRecordsOptions<T> = {},
): SharedRecords<T> & Opened => {
  const { tell, subscribe } = createListeners<[ids: readonly string[]]>();
  const read = (fields: Fields) => fields.toJSON() as T;
  const known = new Map([...map].map(([id, fields]) => [id, read(fields)]));
  let sorted: readonly T[] | undefined;

  const compare = (one: T, other: T) => {
    const [a, b] = orderBy ? [one[orderBy], other[orderBy]] : [];
    if (typeof a === "number" && typeof b === "number" && a !== b) return a - b;
    const [first, second] = [String(a ?? ""), String(b ?? "")];
    if (first !== second) return first < second ? -1 : 1;
    return one.id < other.id ? -1 : 1;
  };

  const writeField = (fields: Fields, name: string, value: unknown, before: unknown) => {
    const isText = typeof value === "string" && (textFields as readonly string[]).includes(name);
    const last = fields.get(name);
    if (!isText) fields.set(name, value);
    else if (last instanceof Y.Text)
      writeText(last, value, typeof before === "string" ? before : undefined);
    else fields.set(name, new Y.Text(value));
  };
  const writeFields = (
    fields: Fields,
    after: object,
    before: Readonly<Record<string, unknown>> = {},
  ) => {
    for (const [name, value] of Object.entries(after))
      if (value !== undefined) writeField(fields, name, value, before[name]);
    for (const name of Object.keys(before))
      if ((after as Record<string, unknown>)[name] === undefined) fields.delete(name);
  };
  const writePatch = (patch: RecordPatch<T>) => {
    if (patch.type === "removed") return map.delete(patch.id);
    if (patch.type === "changed") {
      const fields = map.get(patch.id);
      return fields && writeFields(fields, patch.after, patch.before);
    }
    const fields: Fields = new Y.Map();
    map.set(patch.id, fields);
    writeFields(fields, patch.after);
  };

  const follow = (events: Y.YEvent<Y.AbstractType<unknown>>[]) => {
    const ids = new Set(
      events.flatMap(({ path, keys }) => (path.length > 0 ? [String(path[0])] : [...keys.keys()])),
    );
    for (const id of ids) {
      const fields = map.get(id);
      if (fields) known.set(id, read(fields));
      else known.delete(id);
    }
    sorted = undefined;
    tell([...ids]);
  };
  map.observeDeep(follow);

  return {
    records: () => (sorted ??= [...known.values()].toSorted(compare)),
    change: (patches, by) =>
      map.doc!.transact(() => {
        for (const patch of patches) writePatch(patch);
      }, by),
    subscribe,
    destroy: () => map.unobserveDeep(follow),
  };
};

export interface YjsAwareness {
  clientID: number;
  getStates: () => ReadonlyMap<number, Record<string, unknown>>;
  setLocalStateField: (name: string, value: unknown) => void;
  on: (name: "change", listener: () => void) => void;
  off: (name: "change", listener: () => void) => void;
}

export interface YjsPeopleOptions {
  field?: string;
  tellEvery?: number;
}

const drawEvery = 16;

const isActor = (value: unknown): value is Actor => {
  const { id, kind, name } = (value ?? {}) as Partial<Record<keyof Actor, unknown>>;
  return (
    typeof id === "string" &&
    ["person", "agent", "app"].includes(kind as string) &&
    (name === undefined || typeof name === "string")
  );
};

export const yjsPeople = <Place>(
  awareness: YjsAwareness,
  me: Actor,
  { field = "place", tellEvery = 50 }: YjsPeopleOptions = {},
): SharedPeople<Place> & Opened => {
  const { tell, subscribe } = createListeners<[]>();
  const read = () =>
    [...awareness.getStates()].flatMap(
      ([client, { person, [field]: place }]): SharedPerson<Place>[] =>
        client === awareness.clientID || !isActor(person) || place === undefined
          ? []
          : [{ ...person, key: String(client), place: (place ?? null) as Place | null }],
    );
  let others = read();
  let reading: ReturnType<typeof setTimeout> | undefined;
  let telling: ReturnType<typeof setTimeout> | undefined;
  let place: Place | null = null;
  let isOpen = true;

  const follow = () => {
    reading ??= setTimeout(() => {
      reading = undefined;
      const next = keepEqual(others, read());
      if (next === others) return;
      others = next;
      tell();
    }, drawEvery);
  };
  const tellPlace = () => {
    clearTimeout(telling);
    telling = undefined;
    if (!sameValue(awareness.getStates().get(awareness.clientID)?.["person"], me))
      awareness.setLocalStateField("person", me);
    awareness.setLocalStateField(field, place);
  };

  tellPlace();
  awareness.on("change", follow);

  return {
    others: () => others,
    moveTo: (next) => {
      if (!isOpen) return;
      place = next;
      if (next === null) tellPlace();
      else telling ??= setTimeout(tellPlace, tellEvery);
    },
    subscribe,
    destroy: () => {
      awareness.off("change", follow);
      clearTimeout(reading);
      clearTimeout(telling);
      isOpen = false;
      awareness.setLocalStateField(field, undefined);
    },
  };
};
