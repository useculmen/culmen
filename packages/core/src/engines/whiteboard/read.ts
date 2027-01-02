import { objectsById } from "./change.ts";
import { type WhiteboardContent, type WhiteboardObject } from "./contract.ts";

export const isInLoop = (objects: ReadonlyMap<string, WhiteboardObject>, id: string) => {
  const seen = new Set<string>();
  let above = objects.get(id)?.parent;
  while (above !== undefined && !seen.has(above)) {
    if (above === id) return true;
    seen.add(above);
    above = objects.get(above)?.parent;
  }
  return false;
};

const inOrder = (a: WhiteboardObject, b: WhiteboardObject) => {
  if (a.order !== b.order) return a.order < b.order ? -1 : 1;
  return a.id < b.id ? -1 : 1;
};

export type WhiteboardChildren<O extends WhiteboardObject> = ReadonlyMap<
  string | undefined,
  readonly O[]
>;

export const whiteboardChildren = <O extends WhiteboardObject>(
  board: WhiteboardContent<O>,
): WhiteboardChildren<O> => {
  const objects = objectsById(board);
  const children = Map.groupBy(board.objects, ({ id, parent }) =>
    parent !== undefined && objects.has(parent) && !isInLoop(objects, id) ? parent : undefined,
  );
  for (const siblings of children.values()) siblings.sort(inOrder);
  return children;
};

export const withDescendants = <O extends WhiteboardObject>(
  children: WhiteboardChildren<O>,
  objects: readonly O[],
): O[] =>
  objects.flatMap((object) => {
    const inside = children.get(object.id);
    return inside ? [object, ...withDescendants(children, inside)] : object;
  });

export const whiteboardStack = <O extends WhiteboardObject>(board: WhiteboardContent<O>): O[] => {
  const children = whiteboardChildren(board);
  return withDescendants(children, children.get(undefined) ?? []);
};

export const whiteboardGroups = <O extends WhiteboardObject>(
  objects: readonly O[],
): ReadonlyMap<string, readonly string[]> =>
  new Map(
    [...Map.groupBy(objects, ({ group }) => group)].flatMap(([group, members]) =>
      group !== undefined && members.length > 1
        ? [[group, members.map(({ id }) => id)] as const]
        : [],
    ),
  );
