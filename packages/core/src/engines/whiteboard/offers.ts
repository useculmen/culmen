import { whiteboardMessages } from "../../messages/whiteboard.ts";
import { createNewIds } from "../../new-ids.ts";
import { translateGroup } from "../../translate.ts";
import { defineAction, type AppState, type OfferedAction } from "../bridge/offers.ts";
import { sameValue } from "../../same-value.ts";
import { isWaiting, type StagedChanges } from "../operate/staged.ts";
import { whiteboardActions } from "./actions.ts";
import { objectsById } from "./change.ts";
import { placeWhiteboardItems, type PlacedWhiteboardItem } from "./connector.ts";
import {
  hasEnds,
  type WhiteboardColor,
  type WhiteboardContent,
  type WhiteboardCustomKind,
  type WhiteboardEnd,
  type WhiteboardItem,
  type WhiteboardPoint,
} from "./contract.ts";
import { withoutObjects, type WhiteboardEdit } from "./edit.ts";
import { itemLabel, type Translate } from "./menu.ts";
import type { WhiteboardPerson } from "./people.ts";
import { whiteboardReadingOrder } from "./place.ts";
import { applied, planChanges, planObjects } from "./plan.ts";
import { whiteboardChildren, whiteboardStack } from "./read.ts";

type Board = WhiteboardContent<WhiteboardItem>;
type Edit = WhiteboardEdit<WhiteboardItem>;

export interface WhiteboardOffer {
  read: () => Board;
  write: (board: Board) => unknown;
  kinds?: readonly WhiteboardCustomKind[];
  t?: Translate;
}

const mostObjects = 200;
const keyStart = "whiteboard.";

const partFields = {
  text: ["text"],
  color: ["color"],
  size: ["width", "height"],
  ends: ["from", "to"],
} as const;

type Part = keyof typeof partFields;

const parts = Object.keys(partFields) as Part[];

interface Fields {
  text?: string;
  color?: WhiteboardColor;
  width?: number;
  height?: number;
  from?: WhiteboardEnd;
  to?: WhiteboardEnd;
}

interface Place {
  frame?: string;
  x: number;
  y: number;
}

interface Away {
  item: WhiteboardItem;
  place: Place;
}

const pickPart = (item: WhiteboardItem, part: Part): Fields =>
  Object.fromEntries(
    partFields[part].flatMap((name) => {
      const value = (item as Fields)[name];
      return value === undefined ? [] : [[name, value]];
    }),
  );

const withPart = (item: WhiteboardItem, part: Part, value: Fields): WhiteboardItem => {
  const next: Record<string, unknown> = { ...item };
  for (const name of partFields[part]) delete next[name];
  return { ...next, ...value } as unknown as WhiteboardItem;
};

const wordsOf = (item: WhiteboardItem) => ({
  ...pickPart(item, "text"),
  ...pickPart(item, "color"),
  ...("data" in item && { data: item.data }),
});

const objectIn = (board: Board, id: string) => board.objects.find((object) => object.id === id);

const replaced = (board: Board, item: WhiteboardItem): Board => ({
  ...board,
  objects: board.objects.map((object) => (object.id === item.id ? item : object)),
});

const keyOf = (part: Part | "object" | "place", id: string) => `${keyStart}${part}.${id}`;

const orderKey = (id: string, frame: string | undefined) => JSON.stringify([id, frame]);

export const agentsOnBoard = (staged: Pick<StagedChanges, "changes">): WhiteboardPerson[] => {
  const agents = new Map<string, { name: string; selection: Set<string> }>();
  for (const change of staged.changes()) {
    const { by, key } = change;
    if (!key.startsWith(keyStart) || !isWaiting(change) || by.kind !== "agent") continue;
    const agent = agents.get(by.id) ?? { name: by.name ?? by.id, selection: new Set<string>() };
    agents.set(by.id, agent);
    agent.selection.add(key.slice(key.indexOf(".", keyStart.length) + 1));
  }
  return [...agents].map(([id, { name, selection }]) => ({ id, name, selection: [...selection] }));
};

const readable = (item: PlacedWhiteboardItem, has: (id: string) => boolean) => {
  const { id, kind, text, parent, x, y, width, height } = item;
  const place = { x, y, width, height };
  const known = {
    id,
    kind: item.kind === "shape" ? item.form : item.kind === "custom" ? item.type : kind,
    ...(text !== undefined && { text }),
    ...("color" in item && item.color && { color: item.color }),
    ...(parent !== undefined && has(parent) && { frame: parent }),
  };
  if (item.kind === "connector")
    return { ...known, from: item.from.object ?? item.from, to: item.to.object ?? item.to };
  return { ...known, ...place, ...(item.kind === "custom" && { data: item.data }) };
};

export const offerWhiteboard = ({
  read,
  write,
  kinds = [],
  t = translateGroup(whiteboardMessages),
}: WhiteboardOffer): Record<string, OfferedAction> => {
  const newId = createNewIds();
  const { readBoard, addObjects, changeObjects, removeObjects } = whiteboardActions;

  const labelIn = (board: Board, item: WhiteboardItem) => {
    const objects = objectsById(board);
    return itemLabel(item, t, kinds, (id) => objects.get(id));
  };

  const labelOf = (id: string) => {
    const item = objectIn(read(), id);
    return item ? labelIn(read(), item) : t("whiteboard.nothing");
  };

  const texts: Record<Part, { name: string; text: (value: Fields, id: string) => string }> = {
    text: {
      name: t("whiteboard.toolText"),
      text: ({ text }) => text || t("whiteboard.noText"),
    },
    color: {
      name: t("whiteboard.color"),
      text: ({ color }) => t(color ? `whiteboard.${color}` : "whiteboard.plain"),
    },
    size: {
      name: t("whiteboard.size"),
      text: ({ width = 0, height = 0 }) => t("whiteboard.dimensions", { width, height }),
    },
    ends: {
      name: t("whiteboard.ends"),
      text: ({ from, to }, id) => {
        const item = objectIn(read(), id);
        return item?.kind === "connector" && from && to
          ? itemLabel({ ...item, from, to, text: "" }, t, kinds, (other) => objectIn(read(), other))
          : "";
      },
    },
  };

  const away = new Map<string, Away>();
  const words = new Map<string, ReturnType<typeof wordsOf>>();
  const edited = new Set<string>();
  const orders = new Map<string, string>();

  const cornerOf = (board: Board, id: string | undefined): WhiteboardPoint | undefined => {
    const frame = id === undefined ? undefined : objectIn(board, id);
    if (frame) return hasEnds(frame) ? undefined : frame;
    const place = id === undefined ? undefined : away.get(id)?.place;
    if (!place) return undefined;
    const { x, y } = cornerOf(board, place.frame) ?? { x: 0, y: 0 };
    return { x: x + place.x, y: y + place.y };
  };

  const isUnder = (board: Board, start: string | undefined, id: string) => {
    const seen = new Set<string>();
    let above = start;
    while (above !== undefined && above !== id && !seen.has(above)) {
      seen.add(above);
      const now = objectIn(board, above);
      above = now ? now.parent : away.get(above)?.place.frame;
    }
    return above === id;
  };

  const leftBehind = (board: Board, id: string) => {
    const known = objectsById(board);
    return board.objects.flatMap((object) => {
      const { parent } = object;
      if (parent === undefined || known.has(parent) || hasEnds(object)) return [];
      return isUnder(board, parent, id) ? [object.id] : [];
    });
  };

  const placeIn = (board: Board, item: WhiteboardItem): Place => {
    const corner = cornerOf(board, item.parent);
    const known = corner && { frame: item.parent! };
    if (hasEnds(item)) return { ...known, x: 0, y: 0 };
    return { ...known, x: item.x - (corner?.x ?? 0), y: item.y - (corner?.y ?? 0) };
  };

  const broughtBack = (board: Board, { item, place }: Away): WhiteboardItem => {
    const { parent: _parent, ...rest } = item;
    const corner = cornerOf(board, place.frame) ?? { x: 0, y: 0 };
    return {
      ...rest,
      ...(place.frame !== undefined && { parent: place.frame }),
      ...(!hasEnds(item) && { x: corner.x + place.x, y: corner.y + place.y }),
    } as WhiteboardItem;
  };

  const isEdited = (id: string, now: WhiteboardItem) => {
    const made = words.get(id);
    if (made && !sameValue(made, wordsOf(now))) edited.add(id);
    return edited.has(id);
  };

  const objectState = (id: string, label: string): AppState<boolean | "edited"> => ({
    key: keyOf("object", id),
    label,
    read: () => {
      const now = objectIn(read(), id);
      if (!now) return false;
      return isEdited(id, now) ? "edited" : true;
    },
    write: (value) => {
      const board = read();
      const now = objectIn(board, id);
      if (!value) {
        if (now) away.set(id, { item: now, place: placeIn(board, now) });
        return write(withoutObjects(board, new Set([id])));
      }
      const back = away.get(id);
      return back && !now
        ? write({ ...board, objects: [...board.objects, broughtBack(board, back)] })
        : undefined;
    },
    text: (value) => t(value ? "whiteboard.present" : "whiteboard.absent"),
  });

  const partState = (id: string, part: Part, label: string): AppState<Fields | null> => ({
    key: keyOf(part, id),
    label: t("whiteboard.partOf", { part: texts[part].name, label }),
    read: () => {
      const item = objectIn(read(), id) ?? away.get(id)?.item;
      return item ? pickPart(item, part) : null;
    },
    write: (value) => {
      const board = read();
      const now = objectIn(board, id);
      const item = now ?? away.get(id)?.item;
      if (!item || !value) return undefined;
      const next = withPart(item, part, value);
      if (words.has(id) && !isEdited(id, item)) words.set(id, wordsOf(next));
      if (now) return write(replaced(board, next));
      away.set(id, { ...away.get(id)!, item: next });
      return undefined;
    },
    text: (value) => (value ? texts[part].text(value, id) : t("whiteboard.absent")),
  });

  const placeState = (id: string, label: string): AppState<Place | null> => ({
    key: keyOf("place", id),
    label: t("whiteboard.partOf", { part: t("whiteboard.place"), label }),
    read: () => {
      const now = objectIn(read(), id);
      return now ? placeIn(read(), now) : (away.get(id)?.place ?? null);
    },
    write: (value) => {
      const board = read();
      const now = objectIn(board, id);
      const item = now ?? away.get(id)?.item;
      if (!item || !value) return undefined;
      const { frame } = value;
      const from = now ? placeIn(board, now).frame : away.get(id)!.place.frame;
      const isPut = frame !== from;
      if (isPut) orders.set(orderKey(id, from), item.order);
      const order = isPut ? orders.get(orderKey(id, frame)) : undefined;
      const ordered = order === undefined ? item : { ...item, order };
      if (!now) {
        if (isUnder(board, frame, id)) throw new Error("A frame cannot go into itself.");
        const left = leftBehind(board, id);
        const before = cornerOf(board, id)!;
        away.set(id, { item: ordered, place: value });
        const after = cornerOf(board, id)!;
        const by = { x: after.x - before.x, y: after.y - before.y };
        return left.length > 0
          ? write(applied(board, [{ type: "move", ids: left, by }]))
          : undefined;
      }
      if (isPut && frame !== undefined && !objectIn(board, frame))
        throw new Error("Its frame is not on the board any more.");
      let next = board;
      if (isPut) {
        next = applied(board, [
          { type: "put", ids: [id], ...(frame !== undefined && { parent: frame }) },
        ]);
        if (order !== undefined) next = replaced(next, { ...objectIn(next, id)!, order });
      }
      const at = placeIn(next, objectIn(next, id)!);
      const by = { x: value.x - at.x, y: value.y - at.y };
      return write(
        hasEnds(now) || (by.x === 0 && by.y === 0)
          ? next
          : applied(next, [{ type: "move", ids: [id, ...leftBehind(next, id)], by }]),
      );
    },
    text: (value) => {
      if (!value) return t("whiteboard.absent");
      const { frame, x, y } = value;
      const place = t("whiteboard.position", { x, y });
      return frame === undefined
        ? place
        : t("whiteboard.placeIn", { place, frame: labelOf(frame) });
    },
  });

  const make = async (
    edits: readonly Edit[],
    change: <V>(state: AppState<V>, value: V) => Promise<void>,
  ) => {
    const before = read();
    const after = applied(before, edits);
    const known = objectsById(before);
    const left = objectsById(after);
    for (const item of whiteboardStack(after)) {
      const { id } = item;
      const earlier = known.get(id);
      if (item === earlier) continue;
      const label = labelIn(after, item);
      if (!earlier) {
        away.set(id, { item, place: placeIn(after, item) });
        words.set(id, wordsOf(item));
        await change(objectState(id, label), true);
        continue;
      }
      const place = placeIn(after, item);
      if (!sameValue(placeIn(before, earlier), place)) await change(placeState(id, label), place);
      for (const part of parts) {
        const value = pickPart(item, part);
        if (!sameValue(pickPart(earlier, part), value))
          await change(partState(id, part, label), value);
      }
    }
    for (const item of whiteboardStack(before).toReversed())
      if (!left.has(item.id)) await change(objectState(item.id, labelIn(before, item)), false);
  };

  let turn: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(work: () => Promise<T>): Promise<T> => {
    const done = turn.then(work);
    turn = done.catch(() => undefined);
    return done;
  };

  return {
    readBoard: defineAction(
      {
        ...readBoard,
        summary: `${readBoard.summary}. The most in one call is ${mostObjects}`,
      },
      ({ frame, offset = 0, limit }) => {
        if (frame !== undefined && objectIn(read(), frame)?.kind !== "frame")
          throw new Error(`${frame} is not a frame.`);
        const first = Math.max(offset, 0);
        const children = whiteboardChildren({ version: 1, objects: placeWhiteboardItems(read()) });
        const items = whiteboardReadingOrder(children, frame);
        const objects = objectsById(read());
        return {
          total: items.length,
          objects: items
            .slice(first, first + Math.min(Math.max(limit, 0), mostObjects))
            .map((item) => readable(item, (id) => objects.has(id))),
        };
      },
    ),
    addObjects: defineAction(addObjects, ({ objects }, { change }) =>
      inTurn(async () => {
        const { edits, added } = planObjects(read(), objects, newId);
        if (added.length > 0) await make(edits, change);
        return { added };
      }),
    ),
    changeObjects: defineAction(changeObjects, ({ objects }, { change }) =>
      inTurn(async () => {
        const edits = planChanges(read(), objects);
        if (edits.length > 0) await make(edits, change);
      }),
    ),
    removeObjects: defineAction(removeObjects, ({ ids }, { change }) =>
      inTurn(async () => {
        const known = objectsById(read());
        const missing = ids.find((id) => !known.has(id));
        if (missing !== undefined) throw new Error(`There is no object ${missing}.`);
        if (ids.length > 0) await make([{ type: "remove", ids }], change);
      }),
    ),
  };
};
