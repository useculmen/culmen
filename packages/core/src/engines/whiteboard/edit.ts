import { compareWhiteboards, objectsById, type WhiteboardChange } from "./change.ts";
import { placeConnector } from "./connector.ts";
import {
  hasEnds,
  type WhiteboardContent,
  type WhiteboardEnd,
  type WhiteboardObject,
  type WhiteboardPoint,
} from "./contract.ts";
import { ordersInLayer, ordersOnTop, type WhiteboardLayer } from "./order.ts";
import { isInLoop, whiteboardChildren, withDescendants } from "./read.ts";

export type WhiteboardProblem = "missing-object" | "used-id" | "loop" | "no-change";

export type NewWhiteboardObject<O extends WhiteboardObject = WhiteboardObject> = O extends unknown
  ? Omit<O, "order">
  : never;

type Fields<O> = O extends unknown
  ? {
      [Name in Exclude<keyof O, "id" | "order" | "parent">]?:
        | O[Name]
        | (object extends Pick<O, Name> ? undefined : never);
    }
  : never;

export type WhiteboardEdit<O extends WhiteboardObject = WhiteboardObject> =
  | { type: "add"; objects: readonly NewWhiteboardObject<O>[] }
  | { type: "change"; ids: readonly string[]; fields: Fields<O> }
  | { type: "move"; ids: readonly string[]; by: WhiteboardPoint }
  | { type: "arrange"; ids: readonly string[]; layer: WhiteboardLayer }
  | { type: "put"; ids: readonly string[]; parent?: string }
  | { type: "remove"; ids: readonly string[] };

export type WhiteboardEditResult<O extends WhiteboardObject = WhiteboardObject> =
  | { board: WhiteboardContent<O>; change: WhiteboardChange<O> }
  | { problem: WhiteboardProblem };

export const whiteboardEditResult = <O extends WhiteboardObject>(
  board: WhiteboardContent<O>,
  next: WhiteboardContent<O>,
): WhiteboardEditResult<O> => {
  const change = compareWhiteboards(board, next);
  return change.objects.length === 0 ? { problem: "no-change" } : { board: next, change };
};

const withoutUndefined = <T extends object>(object: T): T => {
  const next = { ...object };
  for (const name of Object.keys(next) as (keyof T)[])
    if (next[name] === undefined) delete next[name];
  return next;
};

const add = <O extends WhiteboardObject>(
  board: WhiteboardContent<O>,
  added: readonly NewWhiteboardObject<O>[],
): WhiteboardContent<O> | WhiteboardProblem => {
  const known = new Set(board.objects.map(({ id }) => id));
  for (const { id } of added) {
    if (known.has(id)) return "used-id";
    known.add(id);
  }
  if (added.some(({ parent }) => parent !== undefined && !known.has(parent)))
    return "missing-object";
  const children = whiteboardChildren(board);
  const objects = [...Map.groupBy(added, ({ parent }) => parent)].flatMap(([parent, siblings]) => {
    const orders = ordersOnTop(children.get(parent) ?? [], siblings.length);
    return siblings.map(
      (object, index) => withoutUndefined({ ...object, order: orders[index] }) as unknown as O,
    );
  });
  const next = { ...board, objects: [...board.objects, ...objects] };
  const byId = objectsById(next);
  return objects.some(({ id }) => isInLoop(byId, id)) ? "loop" : next;
};

const moved = <O extends WhiteboardObject>(
  object: O,
  by: WhiteboardPoint,
  objects: ReadonlyMap<string, O>,
): O => {
  if (!hasEnds(object)) return { ...object, x: object.x + by.x, y: object.y + by.y };
  const movedEnd = (end: WhiteboardEnd) =>
    end.object !== undefined && objects.has(end.object)
      ? end
      : { ...end, x: end.x + by.x, y: end.y + by.y };
  return { ...object, from: movedEnd(object.from), to: movedEnd(object.to) };
};

export const withoutObjects = <O extends WhiteboardObject>(
  board: WhiteboardContent<O>,
  gone: ReadonlySet<string>,
): WhiteboardContent<O> => {
  const objects = objectsById(board);
  const boxOf = (id: string) => {
    const object: WhiteboardObject | undefined = objects.get(id);
    return object && !hasEnds(object) ? object : undefined;
  };
  const keptEnd = (end: WhiteboardEnd, { x, y }: WhiteboardPoint): WhiteboardEnd =>
    end.object !== undefined && gone.has(end.object) ? { x: Math.round(x), y: Math.round(y) } : end;
  return {
    ...board,
    objects: board.objects
      .filter(({ id }) => !gone.has(id))
      .map((object) => {
        if (!hasEnds(object)) return object;
        if (![object.from, object.to].some((end) => gone.has(end.object ?? ""))) return object;
        const { points } = placeConnector(object, boxOf);
        const from = keptEnd(object.from, points[0]!);
        const to = keptEnd(object.to, points.at(-1)!);
        return { ...object, from, to };
      }),
  };
};

const withInside = <O extends WhiteboardObject>(
  board: WhiteboardContent<O>,
  ids: ReadonlySet<string>,
): ReadonlySet<string> => {
  const all = new Set(ids);
  const objects = objectsById(board);
  const inside = board.objects.filter(({ parent }) => parent !== undefined);
  for (let size = 0; size !== all.size;) {
    size = all.size;
    for (const { id, parent } of inside)
      if (all.has(parent!) && !isInLoop(objects, id)) all.add(id);
  }
  return all;
};

const edited = <O extends WhiteboardObject>(
  board: WhiteboardContent<O>,
  edit: WhiteboardEdit<O>,
): WhiteboardContent<O> | WhiteboardProblem => {
  if (edit.type === "add") return add(board, edit.objects);
  const objects = objectsById(board);
  const ids = new Set(edit.ids);
  if ([...ids].some((id) => !objects.has(id))) return "missing-object";
  const replace = (change: (object: O) => O): WhiteboardContent<O> => ({
    ...board,
    objects: board.objects.map((object) => (ids.has(object.id) ? change(object) : object)),
  });
  if (edit.type === "change")
    return replace((object) => withoutUndefined({ ...object, ...edit.fields }));
  if (edit.type === "arrange") {
    const children = whiteboardChildren(board);
    const orders = new Map(
      [...children.values()].flatMap((siblings) =>
        siblings.some(({ id }) => ids.has(id)) ? [...ordersInLayer(siblings, ids, edit.layer)] : [],
      ),
    );
    return replace((object) => ({ ...object, order: orders.get(object.id) ?? object.order }));
  }
  const chosen = board.objects.filter(({ id }) => ids.has(id));
  const all = withInside(board, ids);
  if (edit.type === "remove") return withoutObjects(board, all);
  if (edit.type === "move")
    return {
      ...board,
      objects: board.objects.map((object) =>
        all.has(object.id) ? moved(object, edit.by, objects) : object,
      ),
    };
  const { parent } = edit;
  if (parent !== undefined && !objects.has(parent)) return "missing-object";
  if (parent !== undefined && all.has(parent)) return "loop";
  const children = whiteboardChildren(board);
  const siblings = children.get(parent) ?? [];
  const inside = new Set(
    withDescendants(
      children,
      chosen.flatMap(({ id }) => children.get(id) ?? []),
    ).map(({ id }) => id),
  );
  const coming = withDescendants(children, children.get(undefined) ?? []).filter(
    (object) => ids.has(object.id) && object.parent !== parent && !inside.has(object.id),
  );
  const orders = ordersOnTop(siblings, coming.length);
  const places = new Map(coming.map(({ id }, index) => [id, orders[index]!]));
  return {
    ...board,
    objects: board.objects.map((object) => {
      const order = places.get(object.id);
      const closesLoop =
        object.parent !== undefined && ids.has(object.parent) && !inside.has(object.id);
      if (order === undefined && !closesLoop) return object;
      const { parent: _parent, ...rest } = object;
      if (order === undefined) return rest as O;
      return { ...rest, order, ...(parent !== undefined && { parent }) } as O;
    }),
  };
};

export const editWhiteboard = <O extends WhiteboardObject>(
  board: WhiteboardContent<O>,
  edits: WhiteboardEdit<O> | readonly WhiteboardEdit<O>[],
): WhiteboardEditResult<O> => {
  let next = board;
  for (const edit of [edits].flat()) {
    const result = edited(next, edit as WhiteboardEdit<O>);
    if (typeof result === "string") return { problem: result };
    next = result;
  }
  return whiteboardEditResult(board, next);
};
