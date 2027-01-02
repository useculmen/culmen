import {
  placeConnector,
  placeWhiteboardItems,
  whiteboardChildren,
  whiteboardGroups,
  whiteboardReadingOrder,
  whiteboardStack,
  type PlacedWhiteboardItem,
  type WhiteboardChildren,
  type WhiteboardContent,
  type WhiteboardItem,
} from "../whiteboard/index.ts";

type Board = WhiteboardContent<WhiteboardItem>;

export interface BoardReading {
  children: WhiteboardChildren<PlacedWhiteboardItem>;
  stack: readonly PlacedWhiteboardItem[];
  groups: ReadonlyMap<string, readonly string[]>;
  reading: readonly PlacedWhiteboardItem[];
  positions: ReadonlyMap<string, number>;
  places: Record<string, PlacedWhiteboardItem>;
  layers: Record<string, number>;
}

const readAll = (board: Board): BoardReading => {
  const placed = { ...board, objects: placeWhiteboardItems(board) };
  const children = whiteboardChildren(placed);
  const stack = whiteboardStack(placed);
  const reading = whiteboardReadingOrder(children);
  return {
    children,
    stack,
    groups: whiteboardGroups(stack),
    reading,
    positions: new Map(reading.map(({ id }, index) => [id, index + 1])),
    places: Object.fromEntries(placed.objects.map((item) => [item.id, item])),
    layers: Object.fromEntries(stack.map(({ id }, index) => [id, index + 1])),
  };
};

const hasSamePlaceInStack = (one: WhiteboardItem, other: WhiteboardItem) =>
  one.id === other.id &&
  one.kind === other.kind &&
  one.order === other.order &&
  one.parent === other.parent &&
  one.group === other.group;

const changedItems = (before: Board, board: Board): readonly WhiteboardItem[] | undefined => {
  const { length } = board.objects;
  if (length !== before.objects.length) return undefined;
  const changed: WhiteboardItem[] = [];
  for (let index = 0; index < length; index += 1) {
    const item = board.objects[index]!;
    const old = before.objects[index]!;
    if (item === old) continue;
    if (!hasSamePlaceInStack(item, old) || changed.length * 8 > length) return undefined;
    changed.push(item);
  }
  return changed;
};

const readChanged = (
  last: BoardReading,
  board: Board,
  changed: readonly WhiteboardItem[],
): BoardReading => {
  const places = { ...last.places };
  const moved = new Map<string, PlacedWhiteboardItem>();
  const place = (item: PlacedWhiteboardItem) => {
    places[item.id] = item;
    moved.set(item.id, item);
  };
  for (const item of changed) if (item.kind !== "connector") place(item);
  const isMoved = (id: string | undefined) => id !== undefined && moved.has(id);
  const changedIds = new Set(changed.map(({ id }) => id));
  const connectors = board.objects.filter((item) => item.kind === "connector");
  const boxOf = (id: string) => {
    const item = places[id];
    return item?.kind === "connector" ? undefined : item;
  };
  for (const item of connectors.filter(
    ({ id, from, to }) => changedIds.has(id) || isMoved(from.object) || isMoved(to.object),
  ))
    place({ ...item, ...placeConnector(item, boxOf) });
  const withMoved = (items: readonly PlacedWhiteboardItem[]) =>
    items.map((item) => moved.get(item.id) ?? item);
  const children = new Map(
    [...last.children].map(([parent, siblings]) => [parent, withMoved(siblings)]),
  );
  const reading = whiteboardReadingOrder(children);
  const isSameOrder = reading.every(({ id }, index) => id === last.reading[index]!.id);
  return {
    children,
    stack: withMoved(last.stack),
    groups: last.groups,
    reading,
    positions: isSameOrder
      ? last.positions
      : new Map(reading.map(({ id }, index) => [id, index + 1])),
    places,
    layers: last.layers,
  };
};

const boards = new WeakMap<Board, BoardReading>();

let latest: WeakRef<Board> | undefined;

export const readWhiteboard = (board: Board): BoardReading => {
  const before = latest?.deref();
  const known = boards.get(board);
  if (known) {
    if (before !== board) latest = new WeakRef(board);
    return known;
  }
  const last = before && boards.get(before);
  const hasOwnIds = last?.positions.size === before?.objects.length;
  const changed = before && hasOwnIds ? changedItems(before, board) : undefined;
  const read = last && changed ? readChanged(last, board, changed) : readAll(board);
  boards.set(board, read);
  latest = new WeakRef(board);
  return read;
};
