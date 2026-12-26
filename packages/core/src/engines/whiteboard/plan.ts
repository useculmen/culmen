import type { DataValues } from "../../contract.ts";
import type { whiteboardActions } from "./actions.ts";
import { objectsById } from "./change.ts";
import { placeWhiteboardItems, type PlacedWhiteboardItem } from "./connector.ts";
import {
  hasEnds,
  type WhiteboardBoxItem,
  type WhiteboardConnector,
  type WhiteboardContent,
  type WhiteboardItem,
} from "./contract.ts";
import { farthest } from "./copy.ts";
import { editWhiteboard, type NewWhiteboardObject, type WhiteboardEdit } from "./edit.ts";
import {
  areaAround,
  frameAt,
  freeArea,
  isPointInside,
  middleOf,
  noteHeightFor,
  textSizeFor,
  type WhiteboardSize,
} from "./place.ts";
import { whiteboardStack } from "./read.ts";
import { whiteboardTemplates } from "./templates.ts";

type Wanted = DataValues<typeof whiteboardActions.addObjects.inputs>["objects"][number];
type NewItem = NewWhiteboardObject<WhiteboardItem>;

interface Entry extends Wanted {
  id: string;
}

type Board = WhiteboardContent<WhiteboardItem>;
type Edit = WhiteboardEdit<WhiteboardItem>;
type Change = DataValues<typeof whiteboardActions.changeObjects.inputs>["objects"][number];
type Placed = Map<string, PlacedWhiteboardItem>;

const colored = new Set(["note", "shape", "connector", "stroke"]);

const room = 24;
const boardWidth = 1200;

const isTooFar = (places: readonly (number | undefined)[]) =>
  places.some((place = 0) => Math.abs(place) > farthest);

const problemIn = ({ kind, color, x, y, width = 1, height = 1, from, to }: Wanted) => {
  if ((x === undefined) !== (y === undefined)) return ["Give x and y together."];
  if (width <= 0 || height <= 0) return ["A size must be more than 0."];
  if (isTooFar([x, y, width, height])) return ["That is too far away or too large."];
  if (kind === "connector" && (from === undefined || to === undefined))
    return ["A connector needs from and to."];
  if (color && (kind === "frame" || kind === "text")) return [`A ${kind} has no color.`];
  return [];
};

const stopFor = (problems: readonly string[]) => {
  if (problems.length > 0) throw new Error([...new Set(problems)].join(" "));
};

const sizeOf = ({ kind, text = "", width, height }: Entry) => {
  if (kind === "connector") return { width: 0, height: 0 };
  const usual = kind === "text" ? textSizeFor(text) : whiteboardTemplates[kind];
  const size = { width: width ?? usual.width, height: height ?? usual.height };
  return kind === "note" ? { ...size, height: noteHeightFor(text, size) } : size;
};

const placedIn = (board: Board): Placed =>
  new Map(
    whiteboardStack({ version: 1, objects: placeWhiteboardItems(board) }).map((item) => [
      item.id,
      item,
    ]),
  );

const freeIn = (placed: Placed, frame: PlacedWhiteboardItem, id: string, size: WhiteboardSize) =>
  freeArea(
    size,
    { x: frame.x + room, y: frame.y + room, width: frame.width - 2 * room },
    [...placed.values()].filter((item) => item.parent === frame.id && item.id !== id),
  );

const growAround = (placed: Placed, id: string) => {
  const grown = new Map<string, number>();
  let item = placed.get(id)!;
  while (item.parent !== undefined && !grown.has(item.parent)) {
    const frame = placed.get(item.parent);
    const height = frame ? item.y + item.height + room - frame.y : 0;
    if (!frame || height <= frame.height) break;
    item = { ...frame, height } as PlacedWhiteboardItem;
    placed.set(item.id, item);
    grown.set(item.id, height);
  }
  return grown;
};

export const applied = (board: Board, edits: readonly Edit[]): Board => {
  const result = editWhiteboard<WhiteboardItem>(board, edits);
  if ("board" in result) return result.board;
  if (result.problem === "no-change") return board;
  throw new Error(
    result.problem === "loop"
      ? "A frame cannot go into itself."
      : "Another person changed these objects. Read the board again.",
  );
};

export const planObjects = (board: Board, wanted: readonly Wanted[], newId: () => string) => {
  const known = objectsById(board);
  const entries: Entry[] = wanted.map((entry) => ({ ...entry, id: newId() }));
  const named = new Map(
    entries.flatMap(({ name, id }) => (name === undefined ? [] : [[name, id]])),
  );
  const names = entries.flatMap(({ name }) => name ?? []);
  const kindOf = new Map<string, string>([
    ...board.objects.map(({ id, kind }) => [id, kind] as const),
    ...entries.map(({ id, kind }) => [id, kind] as const),
  ]);
  const idOf = (given: string) => named.get(given) ?? given;
  stopFor([
    ...entries.flatMap(problemIn),
    ...names
      .filter((name, index) => known.has(name) || names.indexOf(name) !== index)
      .map((name) => `The name ${name} is taken.`),
    ...entries
      .flatMap(({ frame, from, to }) => [frame, from, to].filter((given) => given !== undefined))
      .filter((given) => !kindOf.has(idOf(given)))
      .map((given) => `There is no object ${given}.`),
  ]);
  stopFor([
    ...entries
      .filter(({ frame }) => frame !== undefined && kindOf.get(idOf(frame)) !== "frame")
      .map(({ frame }) => `${frame} is not a frame.`),
    ...entries
      .filter(({ from, to }) =>
        [from, to].some((end) => end !== undefined && kindOf.get(idOf(end)) === "connector"),
      )
      .map(() => "A connector joins two objects that are not connectors."),
  ]);

  const placed = placedIn(board);
  const grown = new Map<string, number>();

  const place = (entry: Entry) => {
    const { id, kind, text, color, x, y } = entry;
    if (kind === "connector") return;
    const size = sizeOf(entry);
    const stack = [...placed.values()];
    const chosen = entry.frame === undefined ? undefined : idOf(entry.frame);
    const frame = chosen === undefined ? undefined : placed.get(chosen);
    const whole = areaAround(stack);
    const area =
      x !== undefined && y !== undefined
        ? { x, y, ...size }
        : frame
          ? freeIn(placed, frame, id, size)
          : freeArea(
              size,
              {
                x: whole?.x ?? 0,
                y: whole ? whole.y + whole.height + 3 * room : 0,
                width: Math.max(whole?.width ?? 0, boardWidth),
              },
              stack,
            );
    const parent = chosen ?? (kind === "frame" ? undefined : frameAt(stack, middleOf(area))?.id);
    placed.set(id, {
      ...whiteboardTemplates[kind],
      ...area,
      id,
      order: "",
      ...(text && { text }),
      ...(color && { color }),
      ...(parent !== undefined && { parent }),
    } as PlacedWhiteboardItem);
    if (frame)
      for (const [grew, height] of growAround(placed, id))
        if (known.has(grew)) grown.set(grew, height);
    for (const inside of entries)
      if (inside.frame !== undefined && idOf(inside.frame) === id && !placed.has(inside.id))
        place(inside);
  };

  for (const entry of entries)
    if (entry.frame === undefined || known.has(idOf(entry.frame))) place(entry);
  if (entries.some(({ id, kind }) => kind !== "connector" && !placed.has(id)))
    throw new Error("A frame cannot go into itself.");

  const endOn = (given: string) => ({ object: idOf(given), ...middleOf(placed.get(idOf(given))!) });
  const objects = entries.map(({ id, kind, from, to, text, color }): NewItem => {
    if (kind === "connector")
      return {
        id,
        kind,
        from: endOn(from!),
        to: endOn(to!),
        ...(text && { text }),
        ...(color && { color }),
      } satisfies Omit<WhiteboardConnector, "order">;
    const { order: _order, ...item } = placed.get(id)!;
    return item as NewItem;
  });
  const edits: Edit[] = [
    ...[...grown].map(
      ([id, height]) => ({ type: "change", ids: [id], fields: { height } }) as const,
    ),
    { type: "add", objects },
  ];
  const added = entries.map(({ id, name }) => (name === undefined ? { id } : { id, name }));
  return { edits, added };
};

const changeProblem = (known: ReadonlyMap<string, WhiteboardItem>, wanted: Change) => {
  const { id, color, x, y, width, height, frame } = wanted;
  const item = known.get(id);
  if (!item) return [`There is no object ${id}.`];
  const places = [x, y, width, height];
  const isPlaced = places.some((value) => value !== undefined);
  return [
    ...(hasEnds(item) && (isPlaced || frame !== undefined)
      ? [`${id} is a connector, so it follows the objects it joins.`]
      : []),
    ...((width ?? 1) <= 0 || (height ?? 1) <= 0 ? ["A size must be more than 0."] : []),
    ...(isTooFar(places) ? ["That is too far away or too large."] : []),
    ...(color && !colored.has(item.kind) ? [`${id} has no color.`] : []),
    ...(frame && known.get(frame)?.kind !== "frame" ? [`${frame} is not a frame.`] : []),
  ];
};

const newSize = (item: WhiteboardBoxItem, { text, x, y, width, height }: Change) => {
  const size = { width: width ?? item.width, height: height ?? item.height };
  const isSized = width !== undefined || height !== undefined;
  if (item.kind === "image" && isSized)
    return width === undefined
      ? { ...size, width: Math.max(Math.round((size.height * item.width) / item.height), 1) }
      : { ...size, height: Math.max(Math.round((width * item.height) / item.width), 1) };
  if (text === undefined) return size;
  if (item.kind === "note") return { ...size, height: noteHeightFor(text, size) };
  const isPlaced = [x, y, width, height].some((value) => value !== undefined);
  if (item.kind !== "text" || isPlaced) return size;
  const needed = textSizeFor(text);
  return {
    width: Math.max(size.width, needed.width),
    height: Math.max(size.height, needed.height),
  };
};

export const planChanges = (board: Board, wanted: readonly Change[]): Edit[] => {
  const known = objectsById(board);
  stopFor(wanted.flatMap((change) => changeProblem(known, change)));
  const edits: Edit[] = [];
  let next = board;
  const edit = (more: Edit) => {
    next = applied(next, [more]);
    edits.push(more);
  };
  for (const { id, frame } of wanted)
    if (frame !== undefined)
      edit({ type: "put", ids: [id], ...(frame !== "" && { parent: frame }) });
  const wantedOf = Map.groupBy(wanted, ({ id }) => id);
  for (const { id } of whiteboardStack(next))
    for (const change of wantedOf.get(id) ?? []) {
      const { text, color, x, y, frame } = change;
      const item = objectsById(next).get(id)!;
      const fields = { ...(text !== undefined && { text }), ...(color && { color }) };
      if (hasEnds(item)) {
        if (Object.keys(fields).length > 0)
          edit({ type: "change", ids: [id], fields: fields as never });
        continue;
      }
      const size = newSize(item, change);
      edit({ type: "change", ids: [id], fields: { ...fields, ...size } as never });
      const placed = frame ? placedIn(next) : undefined;
      const holder = frame ? placed?.get(frame) : undefined;
      const isNew = holder && known.get(id)!.parent !== frame && x === undefined && y === undefined;
      const isOutside = isNew && !isPointInside(middleOf({ ...item, ...size }), holder);
      const to =
        placed && isOutside ? freeIn(placed, holder, id, size) : { x: x ?? item.x, y: y ?? item.y };
      const by = { x: to.x - item.x, y: to.y - item.y };
      if (by.x !== 0 || by.y !== 0) edit({ type: "move", ids: [id], by });
      if (isOutside)
        for (const [grown, height] of growAround(placedIn(next), id))
          edit({ type: "change", ids: [grown], fields: { height } });
    }
  return edits;
};
