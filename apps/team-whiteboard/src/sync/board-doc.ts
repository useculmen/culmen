import type {
  WhiteboardChange,
  WhiteboardContent,
  WhiteboardItem,
  WhiteboardPatch,
} from "@culmen/core/engines/whiteboard";
import * as Y from "yjs";

export type Board = WhiteboardContent<WhiteboardItem>;

type Fields = Y.Map<unknown>;

const isInPair = (text: string, at: number) =>
  at > 0 && at < text.length && text.codePointAt(at - 1)! > 0xffff;

const writeText = (fields: Fields, next: string) => {
  const text = fields.get("text");
  if (!(text instanceof Y.Text)) {
    fields.set("text", new Y.Text(next));
    return;
  }
  const last = text.toString();
  const shortest = Math.min(last.length, next.length);
  let start = 0;
  while (start < shortest && last[start] === next[start]) start += 1;
  let end = 0;
  while (end < shortest - start && last.at(-1 - end) === next.at(-1 - end)) end += 1;
  if (isInPair(last, start) || isInPair(next, start)) start -= 1;
  if (isInPair(last, last.length - end) || isInPair(next, next.length - end)) end -= 1;
  text.delete(start, last.length - start - end);
  text.insert(start, next.slice(start, next.length - end));
};

const writeFields = (fields: Fields, after: object, before: object = {}) => {
  for (const [name, value] of Object.entries(after)) {
    if (name === "text") writeText(fields, String(value));
    else fields.set(name, value);
  }
  for (const name of Object.keys(before)) if (!Object.hasOwn(after, name)) fields.delete(name);
};

const writePatch = (objects: Y.Map<Fields>, patch: WhiteboardPatch<WhiteboardItem>) => {
  if (patch.type === "removed") objects.delete(patch.id);
  else if (patch.type === "added") {
    const fields: Fields = new Y.Map();
    objects.set(patch.id, fields);
    writeFields(fields, patch.after);
  } else {
    const fields = objects.get(patch.id);
    if (fields) writeFields(fields, patch.after, patch.before);
  }
};

export const openBoard = (doc: Y.Doc) => {
  const objects = doc.getMap<Fields>("objects");
  const read = (fields: Fields) => fields.toJSON() as WhiteboardItem;
  const items = new Map([...objects].map(([id, fields]) => [id, read(fields)]));
  const listeners = new Set<() => void>();
  let board: Board | undefined;

  const follow = (events: Y.YEvent<Y.AbstractType<unknown>>[]) => {
    const changed = new Set(
      events.flatMap(({ path, keys }) => (path.length > 0 ? [String(path[0])] : [...keys.keys()])),
    );
    for (const id of changed) {
      const fields = objects.get(id);
      if (fields) items.set(id, read(fields));
      else items.delete(id);
    }
    board = undefined;
    for (const listener of listeners) listener();
  };
  objects.observeDeep(follow);

  return {
    board: () => (board ??= { version: 1, objects: [...items.values()] }),
    write: (change: WhiteboardChange<WhiteboardItem>) =>
      doc.transact(() => {
        for (const patch of change.objects) writePatch(objects, patch);
      }),
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    destroy: () => objects.unobserveDeep(follow),
  };
};

export type BoardDoc = ReturnType<typeof openBoard>;
