import {
  hasEnds,
  whiteboardArrows,
  whiteboardColors,
  whiteboardForms,
  whiteboardLines,
  whiteboardThicknesses,
  type WhiteboardContent,
  type WhiteboardEnd,
  type WhiteboardItem,
  type WhiteboardPoint,
} from "./contract.ts";
import { withoutObjects, type NewWhiteboardObject } from "./edit.ts";
import { whiteboardChildren, whiteboardStack, withDescendants } from "./read.ts";

export const copyWhiteboardItems = (
  board: WhiteboardContent<WhiteboardItem>,
  ids: readonly string[],
): WhiteboardItem[] => {
  const chosen = new Set(ids);
  const copied = new Set(
    withDescendants(
      whiteboardChildren(board),
      board.objects.filter(({ id }) => chosen.has(id)),
    ).map(({ id }) => id),
  );
  const others = board.objects.filter(({ id }) => !copied.has(id)).map(({ id }) => id);
  const left = new Map(
    withoutObjects(board, new Set(others)).objects.map((item) => [item.id, item]),
  );
  return whiteboardStack(board).flatMap(({ id }) => {
    const item = left.get(id);
    if (!item) return [];
    const { parent, ...rest } = item;
    return [parent !== undefined && copied.has(parent) ? item : (rest as WhiteboardItem)];
  });
};

const found = (ids: ReadonlyMap<string, string>, id: string | undefined) =>
  id === undefined ? undefined : ids.get(id);

export const newWhiteboardItems = (
  items: readonly WhiteboardItem[],
  by: WhiteboardPoint,
  newId: () => string,
): NewWhiteboardObject<WhiteboardItem>[] => {
  const ids = new Map(items.map(({ id }) => [id, newId()]));
  const groups = new Map(
    [...Map.groupBy(items, ({ group }) => group)].flatMap(([group, members]) =>
      group !== undefined && members.length > 1 ? [[group, newId()] as const] : [],
    ),
  );
  const moved = ({ object, x, y }: WhiteboardEnd): WhiteboardEnd => {
    const joined = found(ids, object);
    return { x: x + by.x, y: y + by.y, ...(joined !== undefined && { object: joined }) };
  };
  return items.map((item) => {
    const { order: _order, parent, group, ...rest } = item;
    const above = found(ids, parent);
    const mates = found(groups, group);
    return {
      ...rest,
      id: ids.get(item.id)!,
      ...(above !== undefined && { parent: above }),
      ...(mates !== undefined && { group: mates }),
      ...(hasEnds(item)
        ? { from: moved(item.from), to: moved(item.to) }
        : { x: item.x + by.x, y: item.y + by.y }),
    } as NewWhiteboardObject<WhiteboardItem>;
  });
};

type Fields = Record<string, unknown>;

const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isText = (value: unknown) => typeof value === "string";
export const farthest = 10_000_000;
const isNumber = (value: unknown) => typeof value === "number" && Math.abs(value) <= farthest;
const isSize = (value: unknown) => isNumber(value) && (value as number) > 0;
const isOneOf = (values: readonly string[]) => (value: unknown) => values.includes(value as string);
const isPoints = (value: unknown) =>
  Array.isArray(value) &&
  value.length > 1 &&
  value.length % 2 === 0 &&
  value.every((each) => isNumber(each) && each >= 0);
const isEnd = (value: unknown) =>
  isFields(value) &&
  isNumber(value["x"]) &&
  isNumber(value["y"]) &&
  (value["object"] === undefined || isText(value["object"]));

type Checks = Readonly<Record<string, (value: unknown) => boolean>>;

const entry: Checks = { id: isText, order: isText };
const box: Checks = { ...entry, x: isNumber, y: isNumber, width: isSize, height: isSize };
const extras: Checks = { parent: isText, group: isText, text: isText };
const color = isOneOf(whiteboardColors);

const kinds: ReadonlyMap<unknown, { needs: Checks; takes: Checks }> = new Map([
  ["note", { needs: box, takes: { ...extras, color } }],
  ["text", { needs: box, takes: extras }],
  ["shape", { needs: { ...box, form: isOneOf(whiteboardForms) }, takes: { ...extras, color } }],
  ["frame", { needs: box, takes: extras }],
  [
    "stroke",
    {
      needs: { ...box, points: isPoints },
      takes: { ...extras, color, thickness: isOneOf(whiteboardThicknesses) },
    },
  ],
  ["image", { needs: { ...box, src: isText }, takes: extras }],
  ["custom", { needs: { ...box, type: isText }, takes: { ...extras, data: () => true } }],
  [
    "connector",
    {
      needs: { ...entry, from: isEnd, to: isEnd },
      takes: {
        ...extras,
        color,
        line: isOneOf(whiteboardLines),
        arrows: isOneOf(whiteboardArrows),
      },
    },
  ],
]);

const readItem = (value: unknown): WhiteboardItem[] => {
  const checks = isFields(value) ? kinds.get(value["kind"]) : undefined;
  if (!isFields(value) || !checks) return [];
  const { needs, takes } = checks;
  if (!Object.entries(needs).every(([name, isRight]) => isRight(value[name]))) return [];
  const names = [
    "kind",
    ...Object.keys(needs),
    ...Object.keys(takes).filter((name) => value[name] !== undefined && takes[name]!(value[name])),
  ];
  return [
    Object.fromEntries(names.map((name) => [name, value[name]])) as unknown as WhiteboardItem,
  ];
};

export const readWhiteboardItems = (text: string): WhiteboardItem[] => {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return [];
  }
  if (!isFields(value) || value["version"] !== 1 || !Array.isArray(value["objects"])) return [];
  const items = value["objects"].flatMap(readItem);
  return [...new Map(items.map((item) => [item.id, item])).values()];
};
