import { isComposingKey } from "../../composing.ts";
import {
  announce,
  bindDrag,
  createChange,
  createMove,
  createResize,
  createSelection,
  createViewport,
  definePrimitive,
  dragThreshold,
  live,
  selects,
  type ChangeDetails,
  type LassoDraft,
  type MoveDraft,
  type ResizeDraft,
  type ResizeHandle,
  type Viewport,
} from "@ui-sdk/core";
import { letterOf } from "../../letter-key.ts";
import { mergeText } from "../../merge-text.ts";
import { createNewIds } from "../../new-ids.ts";
import { createPendingEdits } from "../../pending-edits.ts";
import { freePlace, readableStart } from "../canvas/place.ts";
import {
  areaAround,
  areasTouch,
  areaWith,
  changedPart,
  coloredKinds,
  connectorPath,
  createWhiteboardHistory,
  customKindOf,
  customToolOf,
  editWhiteboard,
  frameAt,
  isCustomTool,
  isAreaInside,
  isPointInside,
  itemTextSize,
  middleOf,
  nextItem,
  placeConnector,
  pointerOf,
  placeWhiteboardItems,
  sameValue,
  whiteboardTemplates,
  scaledArea,
  snapToItems,
  copyWhiteboardItems,
  newWhiteboardItems,
  noteHeightFor,
  readWhiteboardItems,
  smoothPath,
  strokePath,
  strokeThrough,
  thicknessOf,
  whiteboardPenChoices,
  withDescendants,
  type NewWhiteboardObject,
  type PlacedWhiteboardConnector,
  type PlacedWhiteboardItem,
  type WhiteboardAddTool,
  type WhiteboardArea,
  type WhiteboardChange,
  type WhiteboardContent,
  type WhiteboardConnector,
  type WhiteboardCustomFields,
  type WhiteboardCustomKind,
  type WhiteboardDirection,
  type WhiteboardEdit,
  type WhiteboardEditResult,
  type WhiteboardEnd,
  type WhiteboardItem,
  type WhiteboardLayer,
  type WhiteboardMenuAction,
  type WhiteboardPen,
  type WhiteboardPerson,
  type WhiteboardPoint,
  type WhiteboardSize,
  type WhiteboardTemplate,
  type WhiteboardTool,
} from "../whiteboard/index.ts";

import {
  isOnLine,
  isOnText,
  paintChosen,
  paintItem,
  readInks,
  repaint,
  sheetScale,
  startSheet,
  type PictureWords,
} from "./picture.ts";
import { readWhiteboard } from "./read-board.ts";
import {
  chooseFiles,
  holdsFiles,
  imagesIn,
  inRows,
  sizeOfImage,
  type ComingImage,
} from "./images.ts";

export { readWhiteboard } from "./read-board.ts";

export type WhiteboardView = Viewport;

type Board = WhiteboardContent<WhiteboardItem>;
type Edit = WhiteboardEdit<WhiteboardItem>;

export type WhiteboardAnnouncement =
  | {
      type:
        | "moved"
        | "resized"
        | "removed"
        | "selected"
        | "changed"
        | "added"
        | "copied"
        | "grouped"
        | "ungrouped";
      count: number;
      label: string;
    }
  | { type: "opened"; label: string }
  | { type: "uploading" | "notUploaded"; count: number }
  | { type: "placing"; tool: WhiteboardAddTool }
  | { type: "undone" | "redone" | "penReady" }
  | { type: "zoom"; zoom: number };

export interface WhiteboardChangeDetails extends ChangeDetails {
  change: WhiteboardChange<WhiteboardItem>;
}

export interface WhiteboardPrimitiveOptions {
  board: Board;
  kinds?: readonly WhiteboardCustomKind[] | undefined;
  readOnly?: boolean | undefined;
  onBoardChange?: (board: Board, details: WhiteboardChangeDetails) => void;
  selection?: readonly string[] | undefined;
  defaultSelection?: readonly string[] | undefined;
  onSelectionChange?: (selection: string[], details: ChangeDetails) => void;
  view?: WhiteboardView | undefined;
  defaultView?: WhiteboardView | undefined;
  onViewChange?: (view: WhiteboardView, details: ChangeDetails) => void;
  tool?: WhiteboardTool | undefined;
  defaultTool?: WhiteboardTool | undefined;
  onToolChange?: (tool: WhiteboardTool, details: ChangeDetails) => void;
  people?: readonly WhiteboardPerson[] | undefined;
  onPointerChange?: ((pointer: WhiteboardPoint | null) => void) | undefined;
  onMenu?: (event: MouseEvent) => void;
  resolveImage?: ((src: string) => string | null) | undefined;
  uploadImage?: ((file: File) => Promise<string>) | undefined;
  label: (item: WhiteboardItem, itemOf: (id: string) => WhiteboardItem | undefined) => string;
  name: (item: WhiteboardItem) => string;
  message: (announcement: WhiteboardAnnouncement) => string;
}

type Side = "from" | "to";

interface Photo {
  address: string | null;
  image?: HTMLImageElement;
  before?: HTMLImageElement | undefined;
}

const isLoaded = (image: HTMLImageElement | undefined) =>
  image !== undefined && image.complete && image.naturalWidth > 0;

interface Drawing {
  places: Record<string, PlacedWhiteboardItem>;
  focused: string | null;
  near: WhiteboardArea;
  ids: ReadonlySet<string>;
  moving: MoveDraft | null;
}

export interface WhiteboardPrimitiveState {
  board: Board;
  places: Record<string, PlacedWhiteboardItem>;
  layers: Record<string, number>;
  selection: string[];
  view: WhiteboardView;
  tool: WhiteboardTool;
  size: WhiteboardSize;
  drawn: string[];
  isPicture: boolean;
  drawing: Drawing | null;
  stop: string | null;
  focused: string | null;
  isHeld: boolean;
  opened: string | null;
  editing: string | null;
  draft: string;
  moving: MoveDraft | null;
  resizing: ResizeDraft | null;
  lasso: LassoDraft | null;
  ends: Partial<Record<Side, WhiteboardPoint>>;
  joining: WhiteboardEnd | null;
  pulling: MoveDraft | null;
  pen: WhiteboardPen;
  stroke: readonly WhiteboardPoint[] | null;
  coming: readonly ComingImage[];
  people: Record<string, WhiteboardPerson>;
  undoable: boolean;
  redoable: boolean;
  zoom: number;
}

interface Keyed {
  value: string;
}

interface Joined extends Keyed {
  from?: string | undefined;
  to?: string | undefined;
}

const keyed = { value: "string" } as const;

const joined = { value: "string", from: "string", to: "string" } as const;

export const whiteboardHandles = ["nw", "n", "ne", "w", "e", "sw", "s", "se"] as const;

const leastReadableZoom = 0.5;
const roomForTools = { top: 48, right: 32, bottom: 72, left: 72 };
const roomToRead = { top: 48, right: 16, bottom: 64, left: 64 };
const expectedSize: WhiteboardSize = { width: 1280, height: 800 };
const nudge = 8;
const largeNudge = 5 * nudge;
const smallestSize = { width: 16, height: 16 };

type BoxTool = Exclude<WhiteboardAddTool, "connector" | "pen">;

const toolKeys: Record<string, WhiteboardTool> = {
  v: "select",
  n: "note",
  t: "text",
  r: "rectangle",
  o: "ellipse",
  d: "diamond",
  c: "connector",
  p: "pen",
  f: "frame",
};

const directions: Record<string, [WhiteboardDirection, number, number]> = {
  ArrowLeft: ["left", -1, 0],
  ArrowRight: ["right", 1, 0],
  ArrowUp: ["up", 0, -1],
  ArrowDown: ["down", 0, 1],
};

const layerKeys: Record<string, WhiteboardLayer> = {
  "]": "forward",
  "[": "backward",
  "}": "front",
  "{": "back",
};

const sidesOf = ({ x, y, width, height }: WhiteboardArea) => ({
  left: x,
  top: y,
  right: x + width,
  bottom: y + height,
});

const newConnectorLength = 160;
const connectorTextSize = { width: 192, height: 24 };

const isBox = (
  item: PlacedWhiteboardItem | undefined,
): item is Exclude<PlacedWhiteboardItem, PlacedWhiteboardConnector> =>
  item !== undefined && item.kind !== "connector";

const isSolid = (item: PlacedWhiteboardItem) => isBox(item) && item.kind !== "stroke";

const takesConnector = (item: PlacedWhiteboardItem) => isSolid(item) && item.kind !== "frame";

const endOn = (item: PlacedWhiteboardItem): WhiteboardEnd => {
  const { x, y } = middleOf(item);
  return { object: item.id, x: Math.round(x), y: Math.round(y) };
};

const isSame = (before: readonly unknown[], now: readonly unknown[]) =>
  before.length === now.length && now.every((value, index) => value === before[index]);

const shifted = <P extends WhiteboardPoint>(place: P, by: WhiteboardPoint): P => ({
  ...place,
  x: place.x + by.x,
  y: place.y + by.y,
});

const frameFor = (
  stack: readonly PlacedWhiteboardItem[],
  area: WhiteboardArea,
  middle: WhiteboardPoint,
  except?: ReadonlySet<string>,
) => {
  const frame = frameAt(stack, middle, except);
  return frame && areasTouch(area, frame) ? frame : frameAt(stack, middleOf(area), except);
};

const withMiddles = <O extends PlacedWhiteboardItem>(items: readonly O[]) =>
  [...Map.groupBy(items, ({ id, group }) => group ?? id).values()].flatMap((mates) => {
    const middle = middleOf(areaAround(mates)!);
    return mates.map((item) => ({ item, middle }));
  });

const areaAroundStroke = ({ x, y, width, height }: WhiteboardArea) => ({
  x: x - 8,
  y: y - 8,
  width: width + 16,
  height: height + 16,
});

const fewestLetters = 4;

const halfLabel = ({ text = "" }: PlacedWhiteboardItem & { text?: string | undefined }) =>
  Math.max(40, 10 * (text.split("\n").length + Math.ceil(text.length / fewestLetters)));

const roomOf = (item: PlacedWhiteboardItem) => {
  if (item.kind === "stroke") return areaAroundStroke(item);
  if (item.kind !== "connector" && item.kind !== "frame") return item;
  const above = item.kind === "connector" ? halfLabel(item) : 40;
  return {
    x: item.x - 100,
    y: item.y - above,
    width: item.width + 200,
    height: item.height + 2 * above,
  };
};

const otherSide = (side: Side) => (side === "from" ? "to" : "from");

const mostStale = 24;

const staleAreas = (
  before: readonly PlacedWhiteboardItem[],
  now: readonly PlacedWhiteboardItem[],
): readonly WhiteboardArea[] | undefined => {
  if (before.length !== now.length) return undefined;
  const areas: WhiteboardArea[] = [];
  for (const [index, item] of now.entries()) {
    const old = before[index]!;
    if (old === item) continue;
    if (old.id !== item.id || areas.length >= mostStale) return undefined;
    areas.push(roomOf(old), roomOf(item));
  }
  return areas;
};

const firstView = (board: Board): WhiteboardView => {
  const { x, y } = areaAround(readWhiteboard(board).stack) ?? { x: 0, y: 0 };
  return { x: roomForTools.left - x, y: roomForTools.top - y, zoom: 1 };
};

const seenArea = ({ view, size }: Pick<WhiteboardPrimitiveState, "view" | "size">) => {
  const { width, height } = size.width > 0 ? size : expectedSize;
  return {
    x: -view.x / view.zoom,
    y: -view.y / view.zoom,
    width: width / view.zoom,
    height: height / view.zoom,
  };
};

type DrawingState = Pick<
  WhiteboardPrimitiveState,
  "board" | "view" | "size" | "focused" | "isHeld" | "moving" | "drawn" | "drawing" | "isPicture"
>;

const mostElements = 400;
const fewestPainted = 300;

const isCrowded = (
  items: readonly PlacedWhiteboardItem[],
  near: WhiteboardArea,
  isPicture: boolean,
) => {
  const most = isPicture ? fewestPainted : mostElements;
  let count = 0;
  return items.length > most && items.some((item) => areasTouch(item, near) && ++count > most);
};

const redraw = (state: DrawingState) => {
  const { drawing, focused, moving, drawn } = state;
  const { places, reading } = readWhiteboard(state.board);
  const seen = seenArea(state);
  const isNear =
    drawing !== null && isAreaInside(seen, drawing.near) && drawing.near.width <= 4 * seen.width;
  const isMovingInView =
    state.isPicture ||
    moving === null ||
    moving === drawing?.moving ||
    (moving.keys === drawing?.moving?.keys && moving.keys.every((id) => drawing.ids.has(id)));
  if (isNear && isMovingInView && drawing.places === places && drawing.focused === focused)
    return undefined;
  const around = areaWith(seen, 0.5);
  const isPicture = isCrowded(reading, around, state.isPicture);
  if (isPicture) {
    const first = reading.find((item) => areasTouch(item, seen))?.id ?? reading[0]!.id;
    const stop = focused !== null && places[focused] ? focused : first;
    const last = state.isHeld && drawn.includes(drawing?.focused ?? "") ? drawing?.focused : null;
    const next = [...new Set([last, stop])].filter((id) => id != null && places[id] !== undefined);
    return {
      drawing: {
        places,
        focused,
        near: isNear && state.isPicture ? drawing.near : areaWith(seen, 0.25),
        ids: new Set<string>(),
        moving,
      },
      drawn: sameValue(next, drawn) ? drawn : (next as string[]),
      isPicture,
      stop,
    };
  }
  const near = isNear && !state.isPicture ? drawing.near : around;
  const moved = new Set(moving?.keys);
  const ids = reading
    .filter((item) => {
      if (item.id === focused || areasTouch(item, near)) return true;
      if (item.kind === "connector")
        return moved.has(item.from.object ?? "") || moved.has(item.to.object ?? "");
      return (
        moving !== null &&
        moved.has(item.id) &&
        areasTouch({ ...item, x: item.x + moving.dx, y: item.y + moving.dy }, near)
      );
    })
    .map(({ id }) => id);
  const wanted = new Set(ids);
  const kept = state.isHeld ? drawn.filter((id) => wanted.delete(id)) : [];
  const next = [...kept, ...wanted];
  return {
    drawing: { places, focused, near, ids: new Set(ids), moving },
    drawn: sameValue(next, drawn) ? drawn : next,
    isPicture,
    stop: focused !== null && places[focused] ? focused : (next[0] ?? null),
  };
};

const boardState = (board: Board) => {
  const { places, layers } = readWhiteboard(board);
  return { board, places, layers };
};

const noPeople: readonly WhiteboardPerson[] = [];
const readPeople = new WeakMap<readonly WhiteboardPerson[], Record<string, WhiteboardPerson>>();

const peopleById = (people: readonly WhiteboardPerson[]) => {
  const known =
    readPeople.get(people) ?? Object.fromEntries(people.map((person) => [person.id, person]));
  readPeople.set(people, known);
  return known;
};

const nothing = () => [];

const unread = {
  board: nothing,
  places: nothing,
  layers: nothing,
  selection: nothing,
  view: nothing,
  tool: nothing,
  size: nothing,
  drawn: nothing,
  isPicture: nothing,
  drawing: nothing,
  stop: nothing,
  focused: nothing,
  isHeld: nothing,
  opened: nothing,
  editing: nothing,
  draft: nothing,
  moving: nothing,
  resizing: nothing,
  lasso: nothing,
  ends: nothing,
  joining: nothing,
  pulling: nothing,
  pen: nothing,
  stroke: nothing,
  coming: nothing,
  people: nothing,
  undoable: nothing,
  redoable: nothing,
  zoom: nothing,
};

const omitted = (...read: (keyof typeof unread)[]) =>
  Object.fromEntries(
    Object.entries(unread).filter(([name]) => !(read as string[]).includes(name)),
  ) as Partial<typeof unread>;

interface JoinedReader {
  key: string;
  props: Joined;
}

const ownMoving = {
  values: ({ key, props: { from, to } }: JoinedReader) =>
    [key, from, to].filter((id) => id !== undefined),
  moved: (previous: MoveDraft | null, next: MoveDraft | null, notify: (name: string) => void) => {
    for (const key of new Set([...(previous?.keys ?? []), ...(next?.keys ?? [])])) notify(key);
  },
};

const ownResizing = {
  values: ({ key }: { key: string }) => [key],
  moved: (previous: ResizeDraft | null, next: ResizeDraft | null) =>
    previous?.key === "selection" || next?.key === "selection",
};

interface ConnectorReader {
  key: string;
  api: { itemOf: (id: string) => PlacedWhiteboardItem | undefined };
}

const ownPulling = {
  values: ({ key, api }: ConnectorReader) =>
    api.itemOf(key)?.kind === "connector" ? ["ends"] : [],
  moved: (_previous: MoveDraft | null, _next: MoveDraft | null, notify: (name: string) => void) =>
    notify("ends"),
};

const ofConnector = {
  ...omitted("places", "moving", "resizing", "pulling", "ends"),
  places: ({ key }: { key: string }) => [key],
  moving: ownMoving,
  resizing: ownResizing,
  pulling: ownPulling,
};

const mostOutlines = 100;
const clipboardType = "application/x-culmen-whiteboard";
const copyOffset = 24;

const ofPerson = {
  ...omitted("people", "places", "selection", "moving", "resizing", "pulling", "ends"),
  people: ({ key }: { key: string }) => [key],
};

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches("input, textarea, select"));

const isInMenu = (target: EventTarget | null) =>
  target instanceof Element && target.closest('[role="menu"]') !== null;

const isControl = (target: EventTarget | null) =>
  target instanceof Element && target.closest("button, textarea") !== null;

export const whiteboardPrimitive = definePrimitive({
  name: "whiteboard",
  options: {
    board: "value",
    kinds: "value",
    readOnly: "boolean",
    onBoardChange: "callback",
    selection: "value",
    defaultSelection: "value",
    onSelectionChange: "callback",
    view: "value",
    defaultView: "value",
    onViewChange: "callback",
    tool: "value",
    defaultTool: "value",
    onToolChange: "callback",
    people: "value",
    onPointerChange: "callback",
    onMenu: "callback",
    resolveImage: "value",
    uploadImage: "value",
    label: "value",
    name: "value",
    message: "value",
  },
  controlled: ["board", "selection", "view", "tool"],
  live: ["view", "moving", "resizing", "lasso", "pulling", "stroke", "drawing"],
  state: (options: WhiteboardPrimitiveOptions): WhiteboardPrimitiveState => {
    const view = options.view ?? options.defaultView ?? firstView(options.board);
    const state = {
      ...boardState(options.board),
      selection: [...(options.selection ?? options.defaultSelection ?? [])],
      view,
      tool: options.tool ?? options.defaultTool ?? ("select" as const),
      size: { width: 0, height: 0 },
      drawn: [],
      isPicture: false,
      drawing: null,
      stop: null,
      focused: null,
      isHeld: false,
      opened: null,
      editing: null,
      draft: "",
      moving: null,
      resizing: null,
      lasso: null,
      ends: {},
      joining: null,
      pulling: null,
      pen: { thickness: "medium" as const },
      stroke: null,
      coming: [],
      people: peopleById(options.people ?? noPeople),
      undoable: false,
      redoable: false,
      zoom: view.zoom,
    };
    return { ...state, ...redraw(state) };
  },
  sync: (options) => ({
    ...boardState(options.board),
    ...(options.selection && { selection: [...options.selection] }),
    ...(options.view && { view: options.view, zoom: options.view.zoom }),
    ...(options.tool && { tool: options.tool }),
    people: peopleById(options.people ?? noPeople),
  }),
  api: (context) => {
    const change = createChange(context);
    const { store, options } = context;
    const canEdit = () => !options().readOnly;
    const say = (announcement: WhiteboardAnnouncement) =>
      announce(options().message(announcement), { priority: "assertive" });
    context.onDestroy(
      store.subscribe(() => {
        const next = redraw(store.get());
        if (next) store.set(next);
      }),
    );

    const pending = createPendingEdits((): Board => options().board);
    const boardNow = pending.value;
    context.onDestroy(store.subscribe(() => void boardNow()));
    const read = () => readWhiteboard(boardNow());
    const itemOf = (id: string): PlacedWhiteboardItem | undefined => read().places[id];
    const labelOf = (id: string) => {
      const item = itemOf(id);
      return item ? options().label(item, itemOf) : id;
    };

    const history = createWhiteboardHistory<WhiteboardItem>();
    const showHistory = () =>
      store.set({ undoable: history.has("undo"), redoable: history.has("redo") });

    let isPlaced = false;
    const write = (
      next: Board,
      made: WhiteboardChange<WhiteboardItem>,
      replay: (board: Board) => WhiteboardEditResult<WhiteboardItem>,
      reason: string,
      event?: Event,
    ) => {
      const accepted = change("board", next, { reason: reason as never, event, change: made });
      if (accepted) {
        isPlaced = true;
        pending.add(next, {
          replay: (board) => {
            const result = replay(board);
            return "problem" in result ? undefined : result.board;
          },
          part: (board) => changedPart(board, made),
        });
      }
      return accepted;
    };

    const edit = (
      edits: Edit | readonly Edit[],
      reason: string,
      event?: Event,
      series?: string,
      isRecorded = true,
    ) => {
      if (!canEdit()) return false;
      const before = boardNow();
      const make = (board: Board) => editWhiteboard(board, edits);
      const result = make(before);
      if ("problem" in result || !write(result.board, result.change, make, reason, event))
        return false;
      if (isRecorded) history.record(before, result.board, result.change, series);
      showHistory();
      return true;
    };

    const travel = (way: "undo" | "redo", event?: Event) => {
      if (!canEdit()) return false;
      const reason = event?.type === "click" ? `${way}-press` : way;
      const done = history.step(way, boardNow(), (next, made, replay) =>
        write(next, made, replay, reason, event),
      );
      showHistory();
      if (done) say({ type: way === "undo" ? "undone" : "redone" });
      return done;
    };

    const viewport = createViewport<WhiteboardPrimitiveState>(context, {
      key: "view",
      surface: () => context.element("surface"),
      set: (view, details) => {
        const accepted = change("view", view, details as never);
        if (accepted && view.zoom !== store.get().zoom) store.set({ zoom: view.zoom });
        return accepted;
      },
      minZoom: () => 0.1,
      maxZoom: () => 4,
      message: (zoom) => options().message({ type: "zoom", zoom }),
    });

    const selection = createSelection(context, {
      key: "selection",
      set: (value, details) => change("selection", value, details as never),
      order: () => read().reading.map(({ id }) => id),
      multiple: () => true,
    });

    const rootsOf = (ids: readonly string[]) => {
      const { places } = read();
      const chosen = new Set(ids);
      return ids.filter((id) => {
        const seen = new Set([id]);
        let above = places[id]?.parent;
        while (above !== undefined && !seen.has(above)) {
          if (chosen.has(above)) return false;
          seen.add(above);
          above = places[above]?.parent;
        }
        return places[id] !== undefined;
      });
    };

    const matesOf = (id: string): readonly string[] => {
      const group = itemOf(id)?.group;
      if (group === undefined || group === store.get().opened) return [id];
      return read().groups.get(group) ?? [id];
    };

    const pick = (id: string, event: Event, adds = false) => {
      const { opened, selection: selected } = store.get();
      if (opened !== null && itemOf(id)?.group !== opened) store.set({ opened: null });
      const why = { reason: "item-press" as never, event };
      const mates = matesOf(id);
      if (mates.length === 1) {
        if (adds) selection.toggle(id, why);
        else selection.choose(id, why);
        return;
      }
      const others = selected.filter((each) => !mates.includes(each));
      const isWhole = selected.length - others.length === mates.length;
      if (!adds && isWhole && others.length === 0) return;
      const next = adds ? [...others, ...(isWhole ? [] : mates)] : [...mates];
      if (change("selection", next, why))
        say({ type: "selected", count: next.length, label: labelOf(id) });
    };

    const pickAlone = (id: string, event: Event) => {
      const isClosed = matesOf(id).length > 1;
      if (isClosed) store.set({ opened: itemOf(id)!.group! });
      selection.choose(id, { reason: "item-press" as never, event });
      return isClosed;
    };

    const selectedOr = (key: string) => {
      const { selection: selected } = store.get();
      return selected.includes(key) ? selected.filter((id) => itemOf(id)) : [...matesOf(key)];
    };

    const wholeOf = (ids: readonly string[]) =>
      withDescendants(
        read().children,
        ids.flatMap((id) => itemOf(id) ?? []),
      );

    const others = (() => {
      let known:
        | {
            keys: readonly string[];
            board: Board;
            view: WhiteboardView;
            items: PlacedWhiteboardItem[];
          }
        | undefined;
      return (keys: readonly string[]) => {
        const board = boardNow();
        const { view } = store.get();
        if (known?.keys !== keys || known.board !== board || known.view !== view) {
          const moved = new Set(keys);
          const seen = seenArea(store.get());
          const items = read().stack.filter(
            (item) => isSolid(item) && !moved.has(item.id) && areasTouch(item, seen),
          );
          known = { keys, board, view, items };
        }
        return known!.items;
      };
    })();
    const reach = () => 6 / store.get().view.zoom;

    const putsOf = (
      { stack, places }: ReturnType<typeof read>,
      items: readonly {
        item: PlacedWhiteboardItem;
        area: WhiteboardArea;
        middle: WhiteboardPoint;
      }[],
      moved?: ReadonlySet<string>,
    ): Edit[] => {
      const going = items.flatMap(({ item, area, middle }) => {
        const parent = item.parent === undefined ? undefined : places[item.parent];
        if (parent && parent.kind !== "frame") return [];
        const frame = frameFor(stack, area, middle, moved)?.id;
        return frame === parent?.id ? [] : [{ id: item.id, frame }];
      });
      return [...Map.groupBy(going, ({ frame }) => frame)].map(([parent, group]) => ({
        type: "put",
        ids: group.map(({ id }) => id),
        ...(parent !== undefined && { parent }),
      }));
    };

    const intoFrames = (ids: readonly string[], by: WhiteboardPoint) => {
      const items = withMiddles(ids.map((id) => itemOf(id)!)).map(({ item, middle }) => ({
        item,
        area: shifted(item, by),
        middle: shifted(middle, by),
      }));
      return putsOf(read(), items, new Set(wholeOf(ids).map(({ id }) => id)));
    };

    const withConnectors = (
      edits: readonly Edit[],
      isTouched: (connector: PlacedWhiteboardConnector) => boolean,
      isAdding = false,
    ): Edit[] => {
      const isNeeded =
        isAdding || read().stack.some((item) => item.kind === "connector" && isTouched(item));
      if (!isNeeded) return [...edits];
      const result = editWhiteboard(boardNow(), edits);
      if ("problem" in result) return [...edits];
      const next = readWhiteboard(result.board);
      const items = next.stack
        .filter((item) => item.kind === "connector")
        .filter(isTouched)
        .map((item) => ({ item, area: item, middle: middleOf(item) }));
      return [...edits, ...putsOf(next, items)];
    };

    const isLoose = (item: PlacedWhiteboardItem | undefined) =>
      item !== undefined &&
      (isBox(item) || ![item.from, item.to].every(({ object }) => itemOf(object ?? "")));
    const movable = (ids: readonly string[]) =>
      wholeOf(rootsOf(ids))
        .filter(isLoose)
        .map(({ id }) => id);

    const move = createMove<WhiteboardPrimitiveState>(context, {
      key: "places",
      draft: "moving",
      set: (places, details) => {
        const now = store.get().places;
        const ids = rootsOf(Object.keys(places).filter((id) => places[id] !== now[id]));
        const first = ids.find((id) => isBox(now[id])) ?? ids[0];
        if (first === undefined) return false;
        const by = {
          x: Math.round(places[first]!.x - now[first]!.x),
          y: Math.round(places[first]!.y - now[first]!.y),
        };
        const moved = new Set(wholeOf(ids).map(({ id }) => id));
        const series = details.reason === "drag" ? undefined : `move ${ids.join(" ")}`;
        return edit(
          withConnectors(
            [{ type: "move", ids, by }, ...intoFrames(ids, by)],
            ({ from, to }) => moved.has(from.object ?? "") || moved.has(to.object ?? ""),
          ),
          details.reason,
          details.event,
          series,
        );
      },
      group: (key) => movable(selectedOr(key)),
      scale: () => store.get().view.zoom,
      disabled: () => !canEdit(),
      snap: ({ dx, dy }, { keys, event }) => {
        const area = event.altKey ? undefined : areaAround(keys.flatMap((id) => itemOf(id) ?? []));
        if (!area) return { dx, dy };
        const moved = { ...area, x: area.x + dx, y: area.y + dy };
        const { x, y, guides } = snapToItems(moved, others(keys), reach());
        return { dx: dx + x, dy: dy + y, guides };
      },
      label: labelOf,
      message: ({ keys, label }) =>
        options().message({ type: "moved", count: rootsOf(keys).length, label }),
    });

    const moveBy = (ids: readonly string[], x: number, y: number, event?: Event) =>
      move.moveBy(movable(ids), x, y, { reason: "move-key", ...(event && { event }) });

    const selectedArea = (state: WhiteboardPrimitiveState) =>
      areaAround(state.selection.flatMap((id) => state.places[id] ?? []));

    const reveal = (area: WhiteboardArea) =>
      viewport.reveal(sidesOf(area), { padding: roomToRead });

    let wanted: { id: string; opens: boolean; from: Element | null } | undefined;
    const focusOn = (el: HTMLElement, id: string, opens: boolean) => {
      el.focus({ preventScroll: true });
      if (opens) queueMicrotask(() => startEditing(id));
    };
    const focusHere = (id: string, opens = false) => {
      store.set({ focused: id });
      const el = context.element("object", id);
      const from = context.element("surface")?.ownerDocument.activeElement ?? null;
      wanted = el ? undefined : { id, opens, from };
      if (el) focusOn(el, id, opens);
    };
    const goTo = (id: string, opens = false) => {
      const item = itemOf(id);
      if (!item) return;
      reveal(item);
      focusHere(id, opens);
    };

    const focusSelected = () => {
      const { selection: selected, isPicture } = store.get();
      const first = selected.find((id) => itemOf(id));
      if (first !== undefined && (isPicture || context.element("object", first))) focusHere(first);
    };

    const focusAfterMenu = () => {
      const { selection: selected, focused } = store.get();
      const el = [...selected, focused ?? ""]
        .map((id) => context.element("object", id))
        .find((entry) => entry !== undefined);
      return el ?? context.element("tool", "select") ?? null;
    };

    const nearestTo = ({ x, y }: WhiteboardPoint, gone: ReadonlySet<string> = new Set()) =>
      read()
        .stack.filter(({ id }) => !gone.has(id))
        .map((item) => ({ id: item.id, away: Math.hypot(item.x - x, item.y - y) }))
        .toSorted((a, b) => a.away - b.away)[0]?.id;

    const focusNear = (point: WhiteboardPoint) => {
      const next = nearestTo(point);
      if (next === undefined) context.element("tool", "select")?.focus();
      else goTo(next);
    };

    let textBefore = "";
    let newText: string | undefined;
    let near: PlacedWhiteboardItem | undefined;
    const recoverFocus = () => {
      const page = context.element("surface")?.ownerDocument;
      if (!near || !page || itemOf(near.id) || page.activeElement !== page.body) return;
      const place = near;
      near = undefined;
      focusNear(place);
    };
    const recoverSoon = () => queueMicrotask(recoverFocus);
    const remember = ({ target }: FocusEvent) => {
      const object = (target as Element).closest<HTMLElement>("[data-object]");
      const { editing, selection: selected } = store.get();
      near = [object?.dataset["object"], editing, ...selected]
        .map((id) => itemOf(id ?? ""))
        .find((item) => item !== undefined);
    };
    const watchFocus = (el: HTMLElement) => {
      const leave = ({ target }: FocusEvent) =>
        queueMicrotask(() => {
          if (!(target as Element).isConnected || el.contains(el.ownerDocument.activeElement))
            return;
          near = undefined;
        });
      el.addEventListener("focusin", remember);
      el.addEventListener("focusout", leave);
      return () => {
        el.removeEventListener("focusin", remember);
        el.removeEventListener("focusout", leave);
      };
    };
    let lastSelected: readonly string[] = store.get().selection;
    const follow = () => {
      const { editing } = store.get();
      if (editing !== null && !itemOf(editing)) store.set({ editing: null, draft: "" });
      if (near && !itemOf(near.id)) recoverSoon();
      const { opened, selection: selected } = store.get();
      const isLeft =
        selected !== lastSelected &&
        selected.length > 0 &&
        !selected.some((id) => itemOf(id)?.group === opened);
      lastSelected = selected;
      if (opened !== null && (isLeft || !read().groups.has(opened))) store.set({ opened: null });
      const ends = endsNow();
      if (!sameValue(ends, store.get().ends)) store.set({ ends });
      placeAtFirst();
    };
    context.onDestroy(store.subscribe((isLiveOnly) => void (isLiveOnly || follow())));
    context.onOptions(({ readOnly }) => {
      if (readOnly && store.get().editing !== null)
        queueMicrotask(() => {
          const { editing } = store.get();
          store.set({ editing: null, draft: "" });
          if (editing !== null) goTo(editing);
        });
    });

    const templateOf = (tool: BoxTool): WhiteboardTemplate | undefined => {
      if (!isCustomTool(tool)) return whiteboardTemplates[tool];
      const kind = options().kinds?.find((each) => customToolOf(each) === tool);
      return (
        kind && {
          ...kind.start,
          kind: "custom",
          type: kind.id,
          width: kind.width,
          height: kind.height,
        }
      );
    };

    const startEditing = (id: string) => {
      const item = itemOf(id);
      if (item?.kind === "custom") {
        const rewrite = (fields: WhiteboardCustomFields) =>
          edit({ type: "change", ids: [id], fields }, "edit-object");
        customKindOf(options().kinds ?? [], item)?.onOpen?.(item, rewrite);
        return false;
      }
      if (!item || item.kind === "stroke" || !canEdit()) return false;
      textBefore = item.text ?? "";
      store.set({ focused: id, editing: id, draft: textBefore });
      reveal(item);
      return true;
    };

    const finishEditing = (event?: Event) => {
      const { editing, draft } = store.get();
      const item = editing === null ? undefined : itemOf(editing);
      const written = mergeText(textBefore, draft, item?.text ?? "");
      const editor = context.element("editor");
      const measure = editor?.querySelector(".culmen-whiteboard__measure")?.firstChild;
      if (item && measure && written !== draft) {
        measure.nodeValue = `${written}\u200b`;
        editor!.style.setProperty("--write-size", `${itemTextSize({ ...item, text: written })}px`);
      }
      editor?.style.setProperty("font-size", "var(--write-size)");
      const needed = editor?.offsetHeight ?? 0;
      store.set({ editing: null, draft: "" });
      if (!item) return;
      const text = written.trim() === "" ? undefined : written;
      if (item.kind === "text" && text === undefined) {
        const isNew = newText === item.id && history.forgetNew(item.id);
        edit({ type: "remove", ids: [item.id] }, "edit-text", event, undefined, !isNew);
        return;
      }
      if (draft === textBefore || text === item.text) return;
      const isFixed = item.kind === "frame" || item.kind === "image";
      const height = isFixed ? item.height : Math.max(item.height, needed);
      const fields = isBox(item) ? { text, width: item.width, height } : { text };
      edit({ type: "change", ids: [item.id], fields } as Edit, "edit-text", event);
    };

    const newIds = createNewIds();
    const finishAdding = (id: string, event?: Event) => {
      change("tool", "select", { reason: "add" as never, event });
      selection.choose(id, { reason: "add" as never, ...(event && { event }) });
      say({ type: "added", count: 1, label: labelOf(id) });
    };
    const add = (
      tool: BoxTool,
      place: WhiteboardPoint & Partial<WhiteboardSize>,
      event?: Event,
    ) => {
      const { stack, children } = read();
      const template = templateOf(tool);
      if (!template) return false;
      const area = {
        x: Math.round(place.x),
        y: Math.round(place.y),
        width: Math.round(place.width ?? template.width),
        height: Math.round(place.height ?? template.height),
      };
      const middle = { x: area.x + area.width / 2, y: area.y + area.height / 2 };
      const parent = tool === "frame" ? undefined : frameAt(stack, middle)?.id;
      const id = newIds();
      const item = {
        ...template,
        ...area,
        id,
        ...(parent !== undefined && { parent }),
      } as NewWhiteboardObject<WhiteboardItem>;
      const inside =
        tool === "frame"
          ? (children.get(undefined) ?? []).filter((other) => isAreaInside(other, area))
          : [];
      const edits: Edit[] = [{ type: "add", objects: [item] }];
      if (inside.length > 0)
        edits.push(
          { type: "arrange", ids: [id], layer: "back" },
          { type: "put", ids: inside.map((other) => other.id), parent: id },
        );
      if (!edit(edits, "add", event)) return false;
      finishAdding(id, event);
      newText = id;
      if (tool === "frame") goTo(id);
      else if (isCustomTool(tool)) goTo(id, true);
      else startEditing(id);
      return true;
    };

    const insert = (items: readonly WhiteboardItem[], reason: string, event?: Event) => {
      if (items.length === 0) return false;
      const { stack } = read();
      const seen = seenArea(store.get());
      const placed = placeWhiteboardItems({ version: 1, objects: items });
      const area = areaAround(placed)!;
      const [from, to] = [middleOf(area), middleOf(seen)];
      const by = areasTouch(area, seen)
        ? { x: 0, y: 0 }
        : { x: Math.round(to.x - from.x), y: Math.round(to.y - from.y) };
      const taken = new Set(stack.map(({ x, y }) => `${x} ${y}`));
      while (placed.some(({ x, y }) => taken.has(`${x + by.x} ${y + by.y}`))) {
        by.x += copyOffset;
        by.y += copyOffset;
      }
      const made = newWhiteboardItems(items, by, newIds);
      const roots = made.filter(({ parent }) => parent === undefined);
      const parents = new Map(
        withMiddles(placed.filter((item) => isBox(item) && item.parent === undefined)).map(
          ({ item, middle }) => [
            made[items.findIndex(({ id }) => id === item.id)]!.id,
            item.kind === "frame"
              ? undefined
              : frameFor(stack, shifted(item, by), shifted(middle, by))?.id,
          ],
        ),
      );
      const objects = made.map((item) => {
        const parent = item.parent ?? parents.get(item.id);
        return parent === undefined ? item : { ...item, parent };
      });
      const own = new Set(made.map(({ id }) => id));
      const edits = withConnectors([{ type: "add", objects }], ({ id }) => own.has(id), true);
      if (!edit(edits, reason, event)) return false;
      const ids = roots.map(({ id }) => id);
      store.set({ opened: null });
      change("selection", ids, { reason: reason as never, event });
      reveal(areaAround(ids.map((id) => itemOf(id)!))!);
      focusHere(ids[0]!);
      say({ type: "added", count: ids.length, label: labelOf(ids[0]!) });
      return true;
    };

    const duplicate = (ids: readonly string[], event?: Event) =>
      insert(copyWhiteboardItems(boardNow(), ids), "duplicate", event);

    const regroup = (ids: readonly string[], group: string | undefined, event?: Event) => {
      const type = group === undefined ? "ungroup" : "group";
      if (!edit({ type: "change", ids, fields: { group } }, type, event)) return false;
      store.set({ opened: null });
      say({ type: `${type}ed`, count: ids.length, label: "" });
      return true;
    };
    const group = (event?: Event) => {
      const ids = store.get().selection.filter((id) => itemOf(id));
      return ids.length > 1 && regroup(ids, newIds(), event);
    };
    const ungroup = (event?: Event) => {
      const { groups } = read();
      const chosen = new Set(store.get().selection.map((id) => itemOf(id)?.group ?? ""));
      const ids = [...chosen].flatMap((id) => groups.get(id) ?? []);
      return ids.length > 0 && regroup(ids, undefined, event);
    };

    const copy = (ids: readonly string[], event: ClipboardEvent) => {
      const objects = copyWhiteboardItems(boardNow(), ids);
      if (objects.length === 0 || !event.clipboardData) return false;
      event.preventDefault();
      event.clipboardData.setData(clipboardType, JSON.stringify({ version: 1, objects }));
      event.clipboardData.setData(
        "text/plain",
        objects.flatMap(({ text }) => text || []).join("\n"),
      );
      return true;
    };

    const paste = (event: ClipboardEvent) => {
      const { clipboardData } = event;
      if (!canEdit() || !clipboardData) return;
      const items = readWhiteboardItems(clipboardData.getData(clipboardType));
      const copied = clipboardData.getData("text/plain").trim().replaceAll("\r\n", "\n");
      const names = [...clipboardData.files].map(({ name }) => name).join("\n");
      const text = copied === names ? "" : copied;
      const images = canAddImages() && text === "" ? imagesIn(clipboardData.files) : [];
      if (items.length === 0 && text === "" && images.length === 0) return;
      event.preventDefault();
      if (items.length > 0) {
        insert(items, "paste", event);
        return;
      }
      if (images.length > 0) {
        void addImages(images);
        return;
      }
      const seen = middleOf(seenArea(store.get()));
      const { width, height } = whiteboardTemplates.note;
      const size = { width, height: noteHeightFor(text, whiteboardTemplates.note) };
      const place = {
        x: Math.round(seen.x - width / 2),
        y: Math.round(seen.y - height / 2),
      };
      insert(
        [
          {
            ...whiteboardTemplates.note,
            ...size,
            ...place,
            id: "",
            order: "",
            text,
          } as WhiteboardItem,
        ],
        "paste",
        event,
      );
    };

    let isGone = false;
    context.onDestroy(() => {
      isGone = true;
      for (const { preview } of store.get().coming) URL.revokeObjectURL(preview);
    });
    const setComing = (ids: readonly string[], status: ComingImage["status"] | "done") => {
      const { coming } = store.get();
      const own = new Set(ids);
      if (status === "done")
        for (const { id, preview } of coming) if (own.has(id)) URL.revokeObjectURL(preview);
      store.set({
        coming:
          status === "done"
            ? coming.filter(({ id }) => !own.has(id))
            : coming.map((image) => (own.has(image.id) ? { ...image, status } : image)),
      });
    };
    const uploadComing = async ({ id, file, x, y, width, height }: ComingImage) => {
      const upload = options().uploadImage;
      const src = await Promise.resolve()
        .then(() => upload!(file))
        .catch(() => undefined);
      if (isGone) return;
      if (src === undefined) setComing([id], "failed");
      else {
        const area = { x, y, width, height };
        const parent = frameAt(read().stack, middleOf(area))?.id;
        const made = newIds();
        const image = {
          ...area,
          id: made,
          kind: "image" as const,
          src,
          ...(parent !== undefined && { parent }),
        };
        const isAdded = edit({ type: "add", objects: [image] }, "add-image");
        setComing([id], "done");
        if (isAdded) say({ type: "added", count: 1, label: labelOf(made) });
      }
      const { coming } = store.get();
      if (coming.length > 0 && coming.every(({ status }) => status === "failed"))
        say({ type: "notUploaded", count: coming.length });
    };
    const uploadAll = (images: readonly ComingImage[]) => {
      if (images.length === 0) return;
      say({ type: "uploading", count: images.length });
      for (const image of images) void uploadComing(image);
    };
    const canAddImages = () => canEdit() && options().uploadImage !== undefined;
    const addImages = async (files: readonly File[], at?: WhiteboardPoint) => {
      const images = imagesIn(files);
      if (images.length === 0 || !canAddImages()) return;
      const middle = at ?? middleOf(seenArea(store.get()));
      const previews = images.map((file) => URL.createObjectURL(file));
      const sizes = await Promise.all(previews.map(sizeOfImage));
      if (isGone) {
        for (const preview of previews) URL.revokeObjectURL(preview);
        return;
      }
      const taken = new Set(
        [...read().stack, ...store.get().coming].map(({ x, y }) => `${x} ${y}`),
      );
      let areas = inRows(sizes, middle);
      while (areas.some(({ x, y }) => taken.has(`${x} ${y}`)))
        areas = areas.map((area) => shifted(area, { x: copyOffset, y: copyOffset }));
      const added = areas.map((area, index) => ({
        ...area,
        id: previews[index]!,
        file: images[index]!,
        preview: previews[index]!,
        status: "uploading" as const,
      }));
      store.set({ coming: [...store.get().coming, ...added] });
      uploadAll(added);
    };
    const chooseImages = () => {
      const page = context.element("root")?.ownerDocument;
      if (page && canAddImages()) chooseFiles(page, (files) => void addImages(files));
    };
    const failedImages = () => store.get().coming.filter(({ status }) => status === "failed");
    const leaveNotice = () =>
      (context.element("addImage") ?? context.element("tool", "select"))?.focus({
        preventScroll: true,
      });

    const watchClipboard = (el: HTMLElement) => {
      const page = el.ownerDocument;
      const chosen = () => {
        const own = page.activeElement?.closest<HTMLElement>("[data-object]")?.dataset["object"];
        return own === undefined
          ? store.get().selection.filter((id) => itemOf(id))
          : selectedOr(own);
      };
      let isLastPressed = false;
      const press = ({ target }: PointerEvent) => {
        isLastPressed = el.contains(target as Node);
      };
      const isHere = () => {
        const { activeElement, body } = page;
        if (activeElement === body) return isLastPressed;
        const board = context.element("root") ?? el;
        return (
          board.contains(activeElement) && !isTyping(activeElement) && !isInMenu(activeElement)
        );
      };
      const act = (event: ClipboardEvent) => {
        if (event.defaultPrevented || !isHere()) return;
        if (event.type === "paste") {
          paste(event);
          return;
        }
        const ids = chosen();
        const [first] = ids;
        if (first === undefined || !copy(ids, event)) return;
        if (event.type === "cut" && canEdit()) remove(ids, event);
        else say({ type: "copied", count: ids.length, label: labelOf(first) });
      };
      const types = ["copy", "cut", "paste"] as const;
      for (const type of types) page.addEventListener(type, act);
      page.addEventListener("pointerdown", press, true);
      return () => {
        page.removeEventListener("pointerdown", press, true);
        for (const type of types) page.removeEventListener(type, act);
      };
    };

    const endAt = ({ x, y }: WhiteboardPoint, except?: string): WhiteboardEnd => {
      const target = read().stack.findLast(
        (item) => takesConnector(item) && item.id !== except && isPointInside({ x, y }, item),
      );
      return {
        ...(target && { object: target.id }),
        x: Math.round(x),
        y: Math.round(y),
      };
    };
    const connect = (from: WhiteboardEnd, to: WhiteboardEnd, event?: Event) => {
      const id = newIds();
      const { stack, places } = read();
      const middle = middleOf(placeConnector({ from, to }, (end) => places[end]));
      const parent = frameAt(stack, middle)?.id;
      const connector: NewWhiteboardObject<WhiteboardConnector> = {
        id,
        kind: "connector",
        from,
        to,
        ...(parent !== undefined && { parent }),
      };
      if (!edit({ type: "add", objects: [connector] }, "add", event)) return false;
      finishAdding(id, event);
      goTo(id);
      return true;
    };

    const connectFrom = (item: PlacedWhiteboardItem, event?: Event) => {
      const items = read().reading.filter((other) => takesConnector(other) || other === item);
      const next = (["right", "down", "left", "up"] as const)
        .map((direction) => nextItem(items, item, direction))
        .find((found) => found !== undefined);
      const { x, y } = middleOf(item);
      return connect(
        endOn(item),
        next
          ? endOn(next)
          : { x: Math.round(x + item.width / 2 + newConnectorLength), y: Math.round(y) },
        event,
      );
    };

    const connectAround = ({ x, y }: WhiteboardPoint, event?: Event) =>
      connect(
        { x: Math.round(x - newConnectorLength / 2), y: Math.round(y) },
        { x: Math.round(x + newConnectorLength / 2), y: Math.round(y) },
        event,
      );

    const connectInView = (event?: Event) => {
      const { selection: selected, focused, drawn } = store.get();
      const chosen = selected.flatMap((id) => itemOf(id) ?? []).filter(takesConnector);
      const [first, second] = chosen;
      if (first && second) return connect(endOn(first), endOn(second), event);
      const at =
        first ??
        (selected.length === 0 && drawn.includes(focused ?? "") ? itemOf(focused!) : undefined);
      if (at && takesConnector(at)) return connectFrom(at, event);
      return connectAround(middleOf(seenArea(store.get())), event);
    };

    const chosenConnector = ({ selection: selected, places }: WhiteboardPrimitiveState) => {
      const [item, ...rest] = selected.flatMap((id) => places[id] ?? []);
      return rest.length === 0 && item?.kind === "connector" ? item : undefined;
    };

    const endsNow = (): WhiteboardPrimitiveState["ends"] => {
      const state = store.get();
      if (state.joining) {
        const { x, y } = state.joining;
        return { from: { x, y }, to: { x, y } };
      }
      const connector = chosenConnector(state);
      return connector ? { from: connector.points[0]!, to: connector.points.at(-1)! } : {};
    };

    const joinEnd = (
      { id }: PlacedWhiteboardConnector,
      side: Side,
      end: WhiteboardEnd,
      event?: Event,
      series?: string,
    ) =>
      edit(
        withConnectors(
          [{ type: "change", ids: [id], fields: { [side]: end } } as Edit],
          (other) => other.id === id,
        ),
        "connect",
        event,
        series,
      );

    let isJoining = false;
    const pull = createMove<WhiteboardPrimitiveState>(context, {
      key: "ends",
      draft: "pulling",
      set: (places, { event }) => {
        const state = store.get();
        const side = places["from"] === state.ends.from ? "to" : "from";
        const point = places[side]!;
        isJoining = state.joining !== null;
        if (state.joining) {
          const from = state.joining;
          store.set({ joining: null });
          return connect(from, endAt(point, from.object), event);
        }
        const connector = chosenConnector(state);
        if (!connector) return false;
        const done = joinEnd(
          connector,
          side,
          endAt(point, connector[otherSide(side)].object),
          event,
        );
        focusSelected();
        return done;
      },
      scale: () => store.get().view.zoom,
      disabled: () => !canEdit(),
      message: () => {
        const label = labelOf(store.get().selection[0] ?? "");
        return options().message({ type: isJoining ? "added" : "changed", count: 1, label });
      },
    });

    const pullKey = (event: KeyboardEvent, side: Side) => {
      const direction = directions[event.key];
      const connector = chosenConnector(store.get());
      if (!direction || !connector || event.ctrlKey || event.metaKey) return false;
      event.preventDefault();
      const other = connector[otherSide(side)].object;
      const point = connector.points.at(side === "from" ? 0 : -1)!;
      const held = itemOf(connector[side].object ?? "");
      const [way, x, y] = direction;
      const by = event.shiftKey ? largeNudge : nudge;
      const here = held ?? { ...connector, id: "", ...point, width: 0, height: 0 };
      const items = read().reading.filter((item) => takesConnector(item) && item.id !== other);
      const next = event.altKey ? undefined : nextItem(items, here, way);
      if (!event.altKey && !next) return true;
      const end = next
        ? endOn(next)
        : { x: Math.round(point.x + x * by), y: Math.round(point.y + y * by) };
      const series = event.altKey ? `connect ${connector.id} ${side}` : undefined;
      if (joinEnd(connector, side, end, event, series)) {
        reveal({ x: end.x, y: end.y, width: 1, height: 1 });
        say({ type: "changed", count: 1, label: labelOf(connector.id) });
      }
      return true;
    };

    const draftArea = (state: WhiteboardPrimitiveState, id: string) => {
      const item = state.places[id];
      if (!isBox(item)) return undefined;
      const { moving, resizing, selection: selected } = state;
      if (moving?.keys.includes(id))
        return { ...item, x: item.x + moving.dx, y: item.y + moving.dy };
      if (resizing?.key !== "selection" || !rootsOf(selected).includes(id)) return item;
      const from = selectedArea(state);
      return from ? { ...item, ...scaledArea(item, from, resizing.box) } : item;
    };

    const draftEnds = (
      state: WhiteboardPrimitiveState,
      connector: Pick<WhiteboardConnector, "from" | "to"> & { id?: string },
    ) => {
      const { moving, resizing, pulling, ends, selection: selected } = state;
      const endOf = (side: Side): WhiteboardEnd => {
        const end = connector[side];
        const isOwn = state.joining
          ? connector.id === undefined
          : chosenConnector(state)?.id === connector.id;
        const at = ends[side];
        if (isOwn && at && pulling?.keys.includes(side))
          return endAt(
            { x: at.x + pulling.dx, y: at.y + pulling.dy },
            connector[otherSide(side)].object,
          );
        if (state.places[end.object ?? ""] || connector.id === undefined) return end;
        if (moving?.keys.includes(connector.id))
          return { ...end, x: end.x + moving.dx, y: end.y + moving.dy };
        const from =
          resizing?.key === "selection" && rootsOf(selected).includes(connector.id)
            ? selectedArea(state)
            : undefined;
        if (!from) return end;
        const { x, y } = scaledArea(
          { x: end.x, y: end.y, width: 0, height: 0 },
          from,
          resizing!.box,
        );
        return { ...end, x, y };
      };
      return { from: endOf("from"), to: endOf("to") };
    };

    const draftConnector = (
      state: WhiteboardPrimitiveState,
      connector: Pick<WhiteboardConnector, "from" | "to" | "line"> & { id?: string },
    ) =>
      placeConnector(
        { ...draftEnds(state, connector), ...(connector.line && { line: connector.line }) },
        (id) => draftArea(state, id),
      );

    const heldArea = (state: WhiteboardPrimitiveState, id: string): WhiteboardArea => {
      const item = state.places[id]!;
      return item.kind === "connector" ? draftConnector(state, item) : draftArea(state, id)!;
    };

    const heldBy = (state: WhiteboardPrimitiveState, id: string) =>
      (state.people[id]?.selection ?? []).filter((held) => Object.hasOwn(state.places, held));

    const nameSpot = (state: WhiteboardPrimitiveState, person: WhiteboardPerson) => {
      if (pointerOf(person)) return undefined;
      const first = person.selection?.find((held) => Object.hasOwn(state.places, held));
      return first === undefined
        ? undefined
        : { ...heldArea(state, first), isFrame: state.places[first]!.kind === "frame" };
    };

    const addInView = (tool: Exclude<WhiteboardAddTool, "pen">, event?: Event) => {
      if (tool === "connector") return connectInView(event);
      const { width, height } = templateOf(tool) ?? smallestSize;
      const seen = seenArea(store.get());
      const at = freePlace(
        { x: seen.x + (seen.width - width) / 2, y: seen.y + (seen.height - height) / 2 },
        { width, height },
        read()
          .stack.filter((item) => (tool === "frame" ? isBox(item) : takesConnector(item)))
          .map(sidesOf),
      );
      return add(tool, at, event);
    };

    const resizeSelection = (to: WhiteboardArea, reason: string, event?: Event) => {
      const from = selectedArea(store.get());
      if (!from) return false;
      return edit(
        rootsOf(store.get().selection).map((id) => {
          const item = itemOf(id)!;
          if (isBox(item)) return { type: "change", ids: [id], fields: scaledArea(item, from, to) };
          const moved = (end: WhiteboardEnd) => {
            if (itemOf(end.object ?? "")) return end;
            const { x, y } = scaledArea({ x: end.x, y: end.y, width: 0, height: 0 }, from, to);
            return { ...end, x, y };
          };
          return {
            type: "change",
            ids: [id],
            fields: { from: moved(item.from), to: moved(item.to) },
          } as Edit;
        }),
        reason,
        event,
        reason === "drag" ? undefined : `resize ${store.get().selection.join(" ")}`,
      );
    };

    const imageRatio = () => {
      const state = store.get();
      const area = selectedArea(state);
      const hasImage = state.selection.some((id) => itemOf(id)?.kind === "image");
      return hasImage && area ? area.width / area.height : undefined;
    };

    const resize = createResize<WhiteboardPrimitiveState>(context, {
      boxes: (state): Record<string, WhiteboardArea> => {
        const area = selectedArea(state);
        return area ? { selection: area } : {};
      },
      draft: "resizing",
      set: ({ selection: area, new: drawn }, { reason, event }) => {
        const { tool } = store.get();
        if (!drawn) {
          const done = area !== undefined && resizeSelection(area, reason, event);
          if (reason === "drag") focusSelected();
          return done;
        }
        return tool === "select" || tool === "connector" || tool === "pen"
          ? false
          : add(tool, drawn, event);
      },
      min: () => {
        const { width, height } = selectedArea(store.get()) ?? smallestSize;
        return {
          width: Math.min(width, smallestSize.width),
          height: Math.min(height, smallestSize.height),
        };
      },
      scale: () => store.get().view.zoom,
      aspect: (key) => (key === "new" ? undefined : imageRatio()),
      disabled: () => !canEdit(),
      snap: (box, { key, handle, event }) => {
        if (event.altKey || event.shiftKey || (key !== "new" && imageRatio())) return box;
        const { x, y, guides } = snapToItems(
          box,
          others(key === "new" ? [] : store.get().selection),
          reach(),
          {
            x: handle.includes("w") ? [0] : handle.includes("e") ? [1] : [],
            y: handle.includes("n") ? [0] : handle.includes("s") ? [1] : [],
          },
        );
        const isWest = handle.includes("w");
        const isNorth = handle.includes("n");
        return {
          x: isWest ? box.x + x : box.x,
          y: isNorth ? box.y + y : box.y,
          width: Math.max(1, isWest ? box.width - x : box.width + x),
          height: Math.max(1, isNorth ? box.height - y : box.height + y),
          guides,
        };
      },
      label: () => labelOf(store.get().selection[0] ?? ""),
      message: ({ key, label }) =>
        key === "new"
          ? options().message({ type: "added", count: 1, label })
          : options().message({ type: "resized", count: store.get().selection.length, label }),
    });

    let stopLasso: (() => void) | undefined;
    context.onDestroy(() => stopLasso?.());
    let lassoStart: WhiteboardPoint = { x: 0, y: 0 };
    const lasso = (event: PointerEvent, el: HTMLElement) => {
      if (event.button !== 0 || !event.isPrimary) return;
      const { x: startX, y: startY } = lassoStart;
      store.set({ opened: null });
      const base = store.get().selection;
      const { isPicture, drawn } = store.get();
      const shown = new Set(isPicture ? [] : drawn);
      const items = read().stack.filter(
        (item) =>
          (isPicture || shown.has(item.id)) &&
          (item.kind !== "frame" || !frameAt([item], lassoStart)),
      );
      stopLasso = bindDrag(el, event, {
        threshold: dragThreshold,
        cancelOnEscape: true,
        onMove: ({ x, y }) => {
          const at = viewport.toCanvas(x, y);
          const area = {
            x: Math.min(startX, at.x),
            y: Math.min(startY, at.y),
            width: Math.abs(at.x - startX),
            height: Math.abs(at.y - startY),
          };
          const { view } = store.get();
          const { left, top, right, bottom } = sidesOf(area);
          const touched = items
            .filter((item) => areasTouch(item, area))
            .flatMap(({ id }) => matesOf(id));
          store.set({
            lasso: {
              left: view.x + left * view.zoom,
              top: view.y + top * view.zoom,
              right: view.x + right * view.zoom,
              bottom: view.y + bottom * view.zoom,
              keys: [...new Set([...base, ...touched])],
            },
          });
        },
        onEnd: (end, isCanceled) => {
          const draft = store.get().lasso;
          store.set({ lasso: null });
          if (!draft || isCanceled) return;
          const { keys } = draft;
          if (!change("selection", keys, { reason: "lasso" as never, event: end })) return;
          focusSelected();
          say({ type: "selected", count: keys.length, label: "" });
        },
      });
    };

    const remove = (wantedIds: readonly string[], event?: Event) => {
      const ids = wantedIds.filter((id) => itemOf(id));
      const items = wholeOf(ids);
      const [first] = items;
      const label = labelOf(ids[0] ?? "");
      const count = ids.length;
      if (!first || !edit({ type: "remove", ids }, "remove", event)) return false;
      const gone = new Set(items.map(({ id }) => id));
      const left = store.get().selection.filter((id) => !gone.has(id));
      change("selection", left, { reason: "remove" as never, event });
      say({ type: "removed", count, label });
      const next = nearestTo(first, gone);
      if (next === undefined) queueMicrotask(() => context.element("tool", "select")?.focus());
      else goTo(next);
      return true;
    };

    const contentArea = () => areaAround(read().stack);
    const fitTo = (area: WhiteboardArea, event?: Event) =>
      viewport.fit(
        sidesOf(area),
        { padding: roomForTools, maxZoom: 1 },
        { reason: "imperative", ...(event && { event }) },
      );

    const measure = (el: HTMLElement) => {
      const size = { width: el.clientWidth, height: el.clientHeight };
      if (size.width === 0) return;
      store.set({ size });
      placeAtFirst();
    };
    const placeAtFirst = () => {
      const { size } = store.get();
      const area = contentArea();
      if (isPlaced || !area || size.width === 0) return;
      isPlaced = true;
      const { view, defaultView } = options();
      if (view || defaultView) return;
      if (isAreaInside(area, seenArea(store.get()))) return;
      const [first] = read().reading;
      viewport.fit(
        readableStart(sidesOf(area), sidesOf(first!), {
          width: (size.width - roomForTools.left - roomForTools.right) / leastReadableZoom,
          height: (size.height - roomForTools.top - roomForTools.bottom) / leastReadableZoom,
        }),
        { padding: roomForTools, maxZoom: 1 },
      );
    };

    let picture: { pen: CanvasRenderingContext2D; inks: ReturnType<typeof readInks> } | undefined;
    const isOnWords = (item: PlacedWhiteboardItem, point: WhiteboardPoint) =>
      picture !== undefined && isOnText(picture.pen, item, point, picture.inks);

    const paintedAt = (point: WhiteboardPoint) => {
      const away = reach() + 2;
      const around = {
        x: point.x - away,
        y: point.y - away,
        width: 2 * away,
        height: 2 * away,
      };
      return read().stack.findLast((item) => {
        if (!areasTouch(roomOf(item), around)) return false;
        if (item.kind === "stroke")
          return picture !== undefined && isOnLine(picture.pen, item, point, away);
        if (item.kind === "connector")
          return (
            (picture !== undefined && isOnLine(picture.pen, item, point, away)) ||
            isOnWords(item, point)
          );
        return isPointInside(point, item) || (item.kind === "frame" && isOnWords(item, point));
      })?.id;
    };

    const hit = ({ target, clientX, clientY }: MouseEvent) => {
      if (store.get().isPicture) return paintedAt(viewport.toCanvas(clientX, clientY));
      const direct = target instanceof Element && target.closest<HTMLElement>("[data-object]");
      const el =
        direct ||
        context
          .element("surface")
          ?.ownerDocument.elementsFromPoint(clientX, clientY)
          .map((each) => each.closest<HTMLElement>("[data-object]"))
          .find((each) => each !== null);
      const id = el ? el.dataset["object"] : undefined;
      return id !== undefined && context.element("object", id) === el ? id : undefined;
    };

    const isGrabbed = (event: PointerEvent, id: string) => {
      if (!canEdit()) return false;
      const item = itemOf(id);
      const isTitle =
        event.target instanceof Element &&
        (event.target.closest("[data-title]") !== null ||
          (store.get().isPicture &&
            item !== undefined &&
            isOnWords(item, viewport.toCanvas(event.clientX, event.clientY))));
      if (item?.kind !== "frame") return isLoose(item);
      return isTitle || store.get().selection.includes(id);
    };

    const clearSelection = (event: Event) => {
      store.set({ opened: null });
      if (store.get().selection.length > 0)
        change("selection", [], { reason: "clear-press" as never, event });
    };

    const focusPen = () => context.element("tool", "pen")?.focus({ preventScroll: true });

    let running: { last: PointerEvent; stop: () => void } | undefined;
    context.onDestroy(() => running?.stop());
    const startStroke = (event: PointerEvent, el: HTMLElement) => {
      if (running) {
        const { last, stop } = running;
        if (last.pointerType !== "touch" || event.pointerType !== "touch") return;
        stop();
        store.set({ stroke: null });
        viewport.pointerdown(last);
        viewport.pointerdown(event);
        return;
      }
      if (!canEdit()) {
        viewport.pointerdown(event);
        return;
      }
      if (event.button !== 0 || !event.isPrimary) return;
      const page = el.ownerDocument;
      if (!context.element("root")?.contains(page.activeElement)) focusPen();
      const points: WhiteboardPoint[] = [viewport.toCanvas(event.clientX, event.clientY)];
      const take = (moved: PointerEvent) => {
        if (!running || moved.pointerId !== event.pointerId) return;
        running.last = moved;
        const between = moved.getCoalescedEvents?.() ?? [];
        for (const { clientX, clientY } of between.length > 0 ? between : [moved])
          points.push(viewport.toCanvas(clientX, clientY));
      };
      page.addEventListener("pointermove", take, true);
      store.set({ stroke: [...points] });
      const drop = bindDrag(el, event, {
        cancelOnEscape: true,
        onMove: () => store.set({ stroke: [...points] }),
        onEnd: (end, isCanceled) => {
          stop();
          store.set({ stroke: null });
          if (isCanceled) return;
          const { pen, view } = store.get();
          const drawn = strokeThrough(points, 0.5 / view.zoom);
          const parent = frameAt(read().stack, middleOf(drawn))?.id;
          const id = newIds();
          const item = {
            id,
            kind: "stroke" as const,
            ...drawn,
            ...pen,
            ...(parent !== undefined && { parent }),
          };
          if (edit({ type: "add", objects: [item] }, "draw", end))
            say({ type: "added", count: 1, label: labelOf(id) });
        },
      });
      const stop = () => {
        drop();
        page.removeEventListener("pointermove", take, true);
        running = undefined;
      };
      running = { last: event, stop };
    };

    const chooseTool = (tool: WhiteboardTool, event: Event) => {
      if (tool !== "select" && !canEdit()) return;
      if (context.element("root")?.querySelector("[data-pen]:focus")) focusPen();
      if (tool === "pen") {
        const next = store.get().tool === "pen" ? "select" : "pen";
        if (!change("tool", next, { reason: "press" as never, event }) || next === "select") return;
        clearSelection(event);
        say({ type: "penReady" });
        return;
      }
      const isKey = event.type === "keydown" || (event as MouseEvent).detail === 0;
      if (tool !== "select" && (isKey || store.get().tool === tool)) {
        addInView(tool, event);
        return;
      }
      if (tool !== store.get().tool) change("tool", tool, { reason: "press" as never, event });
      if (tool !== "select") say({ type: "placing", tool });
    };

    const changeSelected = (edits: (ids: string[]) => Edit, reason: string, event?: Event) => {
      const ids = store.get().selection.filter((id) => itemOf(id));
      const [first] = ids;
      if (first === undefined || !edit(edits(ids), reason, event)) return false;
      say({ type: "changed", count: ids.length, label: labelOf(first) });
      return true;
    };

    const arrange = (layer: WhiteboardLayer, event?: Event) =>
      changeSelected((ids) => ({ type: "arrange", ids, layer }), "arrange", event);

    const grab = (event: PointerEvent, id: string, el: HTMLElement) => {
      const isAdding = event.shiftKey || event.ctrlKey || event.metaKey;
      if (!isAdding && !store.get().selection.includes(id)) pick(id, event);
      move.pointerdown(event, id, el);
    };

    const noneLifted: ReadonlySet<string> = new Set();
    const liftedIds = (() => {
      let known: { by: readonly unknown[]; ids: ReadonlySet<string> } | undefined;
      return (state: WhiteboardPrimitiveState): ReadonlySet<string> => {
        const { moving, resizing, pulling, places } = state;
        const isResized = resizing?.key === "selection";
        const pulled = pulling && !state.joining ? chosenConnector(state)?.id : undefined;
        const by = [moving?.keys, isResized && state.selection, pulled, places];
        if (known && by.every((value, index) => value === known!.by[index])) return known.ids;
        const ids = new Set<string>(moving?.keys);
        if (isResized) for (const id of rootsOf(state.selection)) ids.add(id);
        if (pulled !== undefined) ids.add(pulled);
        if (ids.size > 0)
          for (const { id, ...item } of Object.values(places))
            if (item.kind === "connector")
              if (ids.has(item.from.object ?? "") || ids.has(item.to.object ?? "")) ids.add(id);
        known = { by, ids: ids.size === 0 ? noneLifted : ids };
        return known.ids;
      };
    })();

    const draftItem = (state: WhiteboardPrimitiveState, id: string) => {
      const item = state.places[id];
      if (item?.kind === "connector") return { ...item, ...draftConnector(state, item) };
      return item && { ...item, ...draftArea(state, id) };
    };

    const addressOf = (src: string) => options().resolveImage?.(src) || null;

    let askAgain: (() => void) | undefined;
    let resolver = options().resolveImage;
    context.onOptions(({ resolveImage }) => {
      if (resolveImage === resolver) return;
      resolver = resolveImage;
      queueMicrotask(() => askAgain?.());
    });

    const bindPicture = (inks: HTMLElement) => {
      const page = inks.ownerDocument;
      const photos = new Map<string, Photo>();
      let loading: ReturnType<typeof setTimeout> | undefined;
      const paintLoaded = () => {
        loading ??= setTimeout(() => {
          loading = undefined;
          paintAgain();
        }, 50);
      };
      const photoAt = (address: string | null, before?: HTMLImageElement): Photo => {
        if (address === null) return { address };
        const image = new Image();
        image.addEventListener("load", paintLoaded);
        image.src = address;
        return { address, image, before };
      };
      const imageOf = (src: string) => {
        const photo = photos.get(src) ?? photoAt(addressOf(src));
        photos.set(src, photo);
        return isLoaded(photo.image) ? photo.image : photo.before;
      };
      const words: PictureWords = {
        known: new Map(),
        nameOf: (item) => options().name(item),
        imageOf,
      };
      let sheet: { area: WhiteboardArea; scale: number; inks: ReturnType<typeof readInks> };
      let painted: readonly unknown[] = [];
      let stacked: readonly PlacedWhiteboardItem[] = [];
      let lifted: readonly unknown[] = [];
      let settling: ReturnType<typeof setTimeout> | undefined;
      let isWaiting = false;
      let isUnbound = false;
      const paint = (isSettled = false) => {
        const state = store.get();
        const { drawing, places, view, editing } = state;
        const canvas = context.element("picture") as unknown as HTMLCanvasElement | undefined;
        if (isUnbound || !drawing || !canvas) return;
        const area = drawing.near;
        const { stack } = readWhiteboard(state.board);
        const scale = sheetScale(area, view.zoom, page.defaultView?.devicePixelRatio ?? 1);
        const ids = liftedIds(state);
        const now = [places, area, ids, editing];
        const isSharp = sheet?.scale === scale;
        const stale =
          isSharp && isSame(painted.slice(1), now.slice(1))
            ? staleAreas(stacked, stack)
            : undefined;
        if (stale) {
          painted = now;
          stacked = stack;
          lifted = [];
          const seen = stale.filter((each) => areasTouch(each, area));
          if (seen.length > 0)
            repaint(picture!.pen, area, scale, seen, (pen, isTouched) => {
              for (const item of stack)
                if (!ids.has(item.id) && isTouched(roomOf(item)))
                  paintItem(pen, item, sheet.inks, view.zoom, item.id === editing);
            });
        } else if (!isSame(painted, now) || (isSettled && !isSharp)) {
          clearTimeout(settling);
          settling = undefined;
          painted = now;
          stacked = stack;
          lifted = [];
          sheet = { area, scale, inks: readInks(inks, words) };
          const pen = startSheet(canvas, area, scale, sheet.inks.direction);
          picture = { pen, inks: sheet.inks };
          const used = new Set(stack.map((item) => item.kind === "image" && item.src));
          for (const src of photos.keys()) if (!used.has(src)) photos.delete(src);
          for (const item of stack)
            if (!ids.has(item.id) && areasTouch(roomOf(item), area))
              paintItem(pen, item, sheet.inks, view.zoom, item.id === editing);
        } else if (!isSharp) {
          clearTimeout(settling);
          settling = setTimeout(() => paint(true), 120);
        }
        const top = context.element("lifted") as unknown as HTMLCanvasElement | undefined;
        const chosen = state.lasso?.keys ?? state.selection;
        const moved = [
          ids,
          chosen,
          places,
          sheet.area,
          sheet.scale,
          state.zoom,
          state.moving,
          state.resizing,
          state.pulling,
        ];
        if (!top || isSame(lifted, moved)) return;
        lifted = moved;
        const pen = startSheet(top, sheet.area, sheet.scale, sheet.inks.direction);
        for (const { id } of ids.size > 0 ? stack : [])
          if (ids.has(id)) paintItem(pen, draftItem(state, id)!, sheet.inks, view.zoom, false);
        for (const id of chosen) {
          const item = draftItem(state, id);
          if (item) paintChosen(pen, item, sheet.inks, view.zoom, id === editing);
        }
      };
      const paintSoon = () => {
        if (isWaiting) return;
        isWaiting = true;
        queueMicrotask(() => {
          isWaiting = false;
          paint();
        });
      };
      const paintAgain = () => {
        painted = [];
        paintSoon();
      };
      const typeAgain = () => {
        words.known.clear();
        paintAgain();
      };
      let density: MediaQueryList | undefined;
      const watchDensity = () => {
        density?.removeEventListener("change", watchDensity);
        const view = page.defaultView!;
        density = view.matchMedia(`(resolution: ${view.devicePixelRatio}dppx)`);
        density.addEventListener("change", watchDensity);
        paintAgain();
      };
      askAgain = () => {
        for (const [src, { address, image, before }] of photos) {
          const next = addressOf(src);
          if (next === address) continue;
          photos.set(src, photoAt(next, isLoaded(image) ? image : before));
          paintAgain();
        }
      };
      const stop = store.subscribe(paintSoon);
      inks.addEventListener("transitionend", paintAgain);
      page.fonts.addEventListener("loadingdone", typeAgain);
      watchDensity();
      return () => {
        isUnbound = true;
        askAgain = undefined;
        clearTimeout(settling);
        clearTimeout(loading);
        picture = undefined;
        inks.removeEventListener("transitionend", paintAgain);
        page.fonts.removeEventListener("loadingdone", typeAgain);
        density?.removeEventListener("change", watchDensity);
        stop();
      };
    };

    return {
      viewport,
      selection,
      move,
      resize,
      canEdit,
      grab,
      bindPicture,
      hit,
      isGrabbed,
      add,
      addInView,
      remove,
      goTo,
      focusHere,
      focusNear,
      focusSelected,
      focusAfterMenu,
      recoverSoon,
      watchFocus,
      chooseTool,
      startEditing,
      finishEditing,
      write: (draft: string) => store.set({ draft }),
      selectedOr,
      itemOf,
      startLasso: (event: PointerEvent, el: HTMLElement) => {
        lassoStart = viewport.toCanvas(event.clientX, event.clientY);
        lasso(event, el);
      },
      startPlacing: (event: PointerEvent, el: HTMLElement) => {
        if (store.get().tool === "pen") {
          startStroke(event, el);
          return;
        }
        if (event.button !== 0 || !event.isPrimary) return;
        const at = viewport.toCanvas(event.clientX, event.clientY);
        if (store.get().tool === "connector") {
          store.set({ joining: endAt(at) });
          pull.pointerdown(event, "to", el);
          return;
        }
        resize.surfacePointerdown(event, "new", at, el);
      },
      openMenu: (event: MouseEvent) => options().onMenu?.(event),
      placeAt: (event: MouseEvent) => {
        const { tool } = store.get();
        if (tool === "select" || tool === "pen") return;
        const { x, y } = viewport.toCanvas(event.clientX, event.clientY);
        if (tool === "connector") {
          store.set({ joining: null });
          const item = itemOf(endAt({ x, y }).object ?? "");
          if (item) connectFrom(item, event);
          else connectAround({ x, y }, event);
          return;
        }
        const { width, height } = templateOf(tool) ?? smallestSize;
        add(tool, { x: x - width / 2, y: y - height / 2 }, event);
      },
      act: (action: WhiteboardMenuAction, event?: Event) => {
        const selected = store.get().selection;
        if ("x" in action)
          return action.type === "move"
            ? moveBy(selected, action.x * largeNudge, action.y * largeNudge, event)
            : resize.resizeBy("selection", "se", action.x * largeNudge, action.y * largeNudge, {
                reason: "resize-key",
                ...(event && { event }),
              });
        if (action.type === "arrange") return arrange(action.layer, event);
        if (action.type === "duplicate") return duplicate(selected, event);
        if (action.type === "group") return group(event);
        if (action.type === "ungroup") return ungroup(event);
        const { type, ...fields } = action;
        const takes = (kind: WhiteboardItem["kind"]) =>
          type === "color"
            ? coloredKinds.has(kind)
            : kind === ({ form: "shape", thickness: "stroke" }[type as string] ?? "connector");
        return changeSelected(
          (ids) =>
            ({
              type: "change",
              ids: ids.filter((id) => takes(itemOf(id)!.kind)),
              fields,
            }) as Edit,
          action.type,
          event,
        );
      },
      arrange,
      pullKey,
      pullEnd: (event: PointerEvent, side: Side, el: HTMLElement) => {
        store.set({ joining: null });
        pull.pointerdown(event, side, el);
      },
      nudge: (event: KeyboardEvent, key: string) => {
        const [, x, y] = directions[event.key]!;
        const by = event.shiftKey ? largeNudge : nudge;
        if (moveBy(selectedOr(key), x * by, y * by, event)) reveal(itemOf(key)!);
      },
      resizeKey: (event: KeyboardEvent) => {
        const direction = directions[event.key];
        if (!direction || event.altKey || event.ctrlKey || event.metaKey) return false;
        event.preventDefault();
        const [, x, y] = direction;
        const by = event.shiftKey ? largeNudge : nudge;
        resize.resizeBy("selection", "se", x * by, y * by, { reason: "resize-key", event });
        return true;
      },
      goTowards: (key: string, direction: WhiteboardDirection) => {
        const from = itemOf(key);
        const next = from && nextItem(read().reading, from, direction);
        if (next) goTo(next.id);
      },
      goToEnd: (end: "first" | "last") => {
        const { reading } = read();
        const item = end === "first" ? reading[0] : reading.at(-1);
        if (item) goTo(item.id);
      },
      pick,
      open: (id: string, event: Event) => {
        if (!pickAlone(id, event)) return startEditing(id);
        say({ type: "opened", label: labelOf(id) });
        return true;
      },
      editAlone: (id: string, event: Event) => {
        pickAlone(id, event);
        return startEditing(id);
      },
      duplicate,
      group,
      ungroup,
      watchClipboard,
      addImages,
      canAddImages,
      chooseImages,
      retryImages: () => {
        const failed = failedImages();
        leaveNotice();
        setComing(
          failed.map(({ id }) => id),
          "uploading",
        );
        uploadAll(failed);
      },
      dismissImages: () => {
        leaveNotice();
        setComing(
          failedImages().map(({ id }) => id),
          "done",
        );
      },
      goBack: (key: string, event: Event) => {
        const { opened } = store.get();
        store.set({ opened: null });
        if (opened !== null && itemOf(key)?.group === opened) pick(key, event);
        else if (store.get().selection.length > 0)
          change("selection", [], { reason: "clear-press" as never, event });
      },
      clearSelection,
      choosePen: (value: string) => {
        const { thickness, color } = store.get().pen;
        const chosen = whiteboardPenChoices.find((choice) => choice.value === value)?.pen;
        const { color: next, ...pen } = { thickness, color, ...chosen };
        store.set({ pen: { ...pen, ...(next && { color: next }) } });
      },
      undo: (event?: Event) => travel("undo", event),
      redo: (event?: Event) => travel("redo", event),
      fit: (event?: Event) => {
        const area = contentArea();
        return area ? fitTo(area, event) : false;
      },
      focusWanted: (id: string, el: HTMLElement) => {
        if (wanted?.id !== id) return;
        const { opens, from } = wanted;
        wanted = undefined;
        queueMicrotask(() => {
          const { activeElement, body } = el.ownerDocument;
          if (activeElement === from || activeElement === body) focusOn(el, id, opens);
        });
      },
      hold: (isHeld: boolean) => {
        if (store.get().isHeld !== isHeld) store.set({ isHeld });
      },
      measure,
      itemStyle: (state: WhiteboardPrimitiveState, id: string) => {
        const item = state.places[id];
        if (!item) return undefined;
        const { x, y, width, height } = item;
        return `transform:translate(${x}px,${y}px);width:var(--resize-width,${width}px);height:var(--resize-height,${height}px);z-index:${state.layers[id]};font-size:var(--resize-text,${itemTextSize(item)}px)`;
      },
      editorStyle: (state: WhiteboardPrimitiveState) => {
        const item = state.editing === null ? undefined : state.places[state.editing];
        if (!item) return undefined;
        const middle = middleOf(item);
        const { width: across, height } = isBox(item) ? item : connectorTextSize;
        const width = item.kind === "image" ? Math.max(across, connectorTextSize.width) : across;
        const x = middle.x - width / 2;
        const y = middle.y - height / 2;
        return `transform:translate(${x}px,${y}px);width:${width}px;min-height:${height}px;z-index:${state.board.objects.length + 1};--write-size:${itemTextSize({ ...item, text: state.draft })}px`;
      },
      draftStyle: (state: WhiteboardPrimitiveState, id: string) => {
        const { resizing, selection: selected } = state;
        const item = state.places[id];
        if (item?.kind === "connector") {
          const { x, y, width, height } = draftConnector(state, item);
          return x === item.x && y === item.y && width === item.width && height === item.height
            ? undefined
            : `translate:${x - item.x}px ${y - item.y}px;--resize-width:${width}px;--resize-height:${height}px`;
        }
        if (!item || resizing?.key !== "selection" || !selected.includes(id))
          return move.style(state, id);
        const from = selectedArea(state);
        if (!from || !rootsOf(selected).includes(id)) return undefined;
        const { x, y, width, height } = scaledArea(item, from, resizing.box);
        return `translate:${x - item.x}px ${y - item.y}px;--resize-width:${width}px;--resize-height:${height}px;--resize-text:${itemTextSize(item, { width, height })}px`;
      },
      selectionStyle: (state: WhiteboardPrimitiveState) => {
        const { view, moving, selection: selected } = state;
        const area = resize.box(state, "selection");
        if (!area || state.editing !== null) return "display:none";
        const isMoving = moving !== null && selected.some((id) => moving.keys.includes(id));
        const { dx, dy } = isMoving ? moving : { dx: 0, dy: 0 };
        return `transform:translate(${view.x + (area.x + dx) * view.zoom}px,${view.y + (area.y + dy) * view.zoom}px);width:${area.width * view.zoom}px;height:${area.height * view.zoom}px`;
      },
      linePath: (state: WhiteboardPrimitiveState, id: string) => {
        const item = state.places[id];
        if (item?.kind === "stroke") return strokePath(item, draftArea(state, id)!);
        if (item?.kind !== "connector") return undefined;
        const placed = draftConnector(state, item);
        return connectorPath(placed.points, item, placed);
      },
      lineStyle: (state: WhiteboardPrimitiveState, id: string) => {
        const item = state.places[id];
        return item?.kind === "stroke"
          ? `--culmen-whiteboard-thickness:${thicknessOf[item.thickness ?? "medium"]}px`
          : undefined;
      },
      newStrokePath: ({ stroke, view }: WhiteboardPrimitiveState) =>
        smoothPath(
          (stroke ?? []).map(({ x, y }) => ({
            x: view.x + x * view.zoom,
            y: view.y + y * view.zoom,
          })),
        ),
      newLinePath: (state: WhiteboardPrimitiveState) => {
        const { joining, pulling, view } = state;
        if (!joining || !pulling) return "";
        const { points } = draftConnector(state, { from: joining, to: joining });
        const origin = { x: -view.x / view.zoom, y: -view.y / view.zoom };
        return connectorPath(points, {}, origin, view.zoom);
      },
      endStyle: (state: WhiteboardPrimitiveState, side: Side) => {
        const connector = chosenConnector(state);
        if (!connector) return "display:none";
        const { points } = draftConnector(state, connector);
        const { x, y } = points.at(side === "from" ? 0 : -1)!;
        const { zoom } = state.view;
        return `transform:translate(${(x - connector.x) * zoom}px,${(y - connector.y) * zoom}px)`;
      },
      lassoStyle: ({ lasso: draft }: WhiteboardPrimitiveState) =>
        draft
          ? `left:${draft.left}px;top:${draft.top}px;width:${draft.right - draft.left}px;height:${draft.bottom - draft.top}px`
          : "display:none",
      newStyle: (state: WhiteboardPrimitiveState) => {
        const area = resize.box(state, "new");
        if (!area) return "display:none";
        const { x, y, zoom } = state.view;
        return `transform:translate(${x + area.x * zoom}px,${y + area.y * zoom}px);width:${area.width * zoom}px;height:${area.height * zoom}px`;
      },
      personStyle: (state: WhiteboardPrimitiveState, id: string) => {
        const person = state.people[id];
        if (!person) return "display:none";
        const pointer = pointerOf(person);
        if (pointer) return `transform:translate(${pointer.x}px,${pointer.y}px)`;
        const spot = nameSpot(state, person);
        if (!spot) return "display:none";
        const everyone = Object.values(state.people);
        const below = everyone.slice(0, everyone.indexOf(person)).filter((other) => {
          const place = nameSpot(state, other);
          return place?.x === spot.x && place.y === spot.y;
        });
        const lines = below.length + (spot.isFrame ? 1 : 0);
        return `transform:translate(${spot.x - 4}px,${spot.y - 4}px);--names-below:${lines}`;
      },
      outlinePath: (state: WhiteboardPrimitiveState, id: string) => {
        const areas = heldBy(state, id).map((held) => heldArea(state, held));
        const shown = areas.length > mostOutlines ? [areaAround(areas)!] : areas;
        return shown
          .map(
            ({ x, y, width, height }) =>
              `M${x - 4} ${y - 4}h${width + 8}v${height + 8}h${-width - 8}z`,
          )
          .join("");
      },
      watchPointer: (el: HTMLElement) => {
        let last: PointerEvent | null = null;
        let said: WhiteboardPoint | null = null;
        let frame = 0;
        const tell = () => {
          frame = 0;
          const place = last && viewport.toCanvas(last.clientX, last.clientY);
          const next = place && { x: Math.round(place.x), y: Math.round(place.y) };
          if (sameValue(next, said)) return;
          said = next;
          options().onPointerChange?.(next);
        };
        const tellSoon = () => {
          if (options().onPointerChange) frame ||= requestAnimationFrame(tell);
        };
        const take = (event: PointerEvent) => {
          if (!event.isPrimary) return;
          last = event;
          tellSoon();
        };
        const leave = (event: PointerEvent) => {
          if (!event.isPrimary) return;
          last = null;
          tellSoon();
        };
        const lift = (event: PointerEvent) => {
          if (event.pointerType === "touch") leave(event);
        };
        const page = el.ownerDocument;
        page.addEventListener("pointerup", lift);
        page.addEventListener("pointercancel", lift);
        el.addEventListener("pointermove", take);
        el.addEventListener("pointerdown", take);
        el.addEventListener("pointerleave", leave);
        let { view } = store.get();
        const stop = store.subscribe(() => {
          if (store.get().view === view) return;
          ({ view } = store.get());
          if (last) tellSoon();
        });
        return () => {
          cancelAnimationFrame(frame);
          stop();
          if (said) options().onPointerChange?.(null);
          page.removeEventListener("pointerup", lift);
          page.removeEventListener("pointercancel", lift);
          el.removeEventListener("pointermove", take);
          el.removeEventListener("pointerdown", take);
          el.removeEventListener("pointerleave", leave);
        };
      },
      guidesPath: (state: WhiteboardPrimitiveState) => {
        const { x, y, zoom } = state.view;
        return ((state.moving ?? state.resizing)?.guides ?? [])
          .map(
            ({ x1, y1, x2, y2 }) =>
              `M${x + x1 * zoom} ${y + y1 * zoom}L${x + x2 * zoom} ${y + y2 * zoom}`,
          )
          .join("");
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      selects: selects(unread),
      on: {
        dragover: (event, { el, api }) => {
          if (!holdsFiles(event) || !api.canAddImages()) return;
          event.preventDefault();
          event.dataTransfer!.dropEffect = "copy";
          el!.toggleAttribute("data-dropping", true);
        },
        dragleave: (event, { el }) => {
          const { relatedTarget } = event;
          if (!(relatedTarget instanceof Node && el!.contains(relatedTarget)))
            el!.toggleAttribute("data-dropping", false);
        },
        drop: (event, { el, api }) => {
          el!.toggleAttribute("data-dropping", false);
          if (!holdsFiles(event) || !api.canAddImages()) return;
          event.preventDefault();
          const at = api.viewport.toCanvas(event.clientX, event.clientY);
          void api.addImages([...event.dataTransfer!.files], at);
        },
        keydown: (event, { api, store }) => {
          if (isTyping(event.target) || isInMenu(event.target)) return;
          const key = letterOf(event);
          const isCommand = (event.ctrlKey || event.metaKey) && !event.altKey;
          if (isCommand && (key === "z" || key === "y")) {
            event.preventDefault();
            if (key === "y" || event.shiftKey) api.redo(event);
            else api.undo(event);
            return;
          }
          if (event.key === "Escape" && store.get().tool !== "select") {
            event.preventDefault();
            api.chooseTool("select", event);
            return;
          }
          const tool = toolKeys[key];
          const isPlain = !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey;
          if (key === "i" && isPlain && api.canAddImages()) {
            event.preventDefault();
            if (!event.repeat) api.chooseImages();
            return;
          }
          if (tool && isPlain) {
            event.preventDefault();
            if (!event.repeat) api.chooseTool(tool, event);
            return;
          }
          api.viewport.keydown(event);
        },
      },
    }),
    surface: slot({
      selects: selects(omitted("view", "tool", "isPicture")),
      attrs: (state) => ({
        "data-tool": state.tool,
        "data-picture": state.isPicture ? "" : undefined,
      }),
      live: live((state) => {
        const { x, y, zoom } = state.view;
        let step = 24 * zoom;
        while (step < 16) step *= 2;
        return { style: `background-position:${x}px ${y}px;background-size:${step}px ${step}px` };
      }),
      on: {
        wheel: (event, { api }) => api.viewport.wheel(event),
        pointerdown: (event, { el, api, store }) => {
          if (isControl(event.target)) return;
          if (store.get().editing !== null) api.finishEditing(event);
          if (store.get().tool !== "select") {
            api.startPlacing(event, el!);
            return;
          }
          const id = api.hit(event);
          if (id !== undefined && api.isGrabbed(event, id)) {
            if (store.get().isPicture && event.button === 0) api.grab(event, id, el!);
            return;
          }
          if (event.shiftKey) api.startLasso(event, el!);
          else api.viewport.pointerdown(event);
        },
        mousedown: (event, { api, store }) => {
          if (isControl(event.target)) return;
          if (store.get().tool === "pen") event.preventDefault();
          if (!store.get().isPicture) return;
          const id = api.hit(event);
          if (id === undefined || store.get().tool !== "select") return;
          event.preventDefault();
          api.focusHere(id);
        },
        click: (event, { api, store }) => {
          if (isControl(event.target)) return;
          if (store.get().tool !== "select") {
            api.placeAt(event);
            return;
          }
          const id = api.hit(event);
          if (id === undefined) {
            if (!event.shiftKey) api.clearSelection(event);
            return;
          }
          api.pick(id, event, event.shiftKey || event.ctrlKey || event.metaKey);
          api.goTo(id);
        },
        dblclick: (event, { api, store }) => {
          if (isControl(event.target) || store.get().tool !== "select") return;
          const id = api.hit(event);
          if (id !== undefined) api.open(id, event);
        },
        contextmenu: (event, { api, store }) => {
          if (isControl(event.target)) return;
          const id = api.hit(event);
          if (id === undefined || !api.canEdit()) return;
          event.preventDefault();
          if (!store.get().selection.includes(id)) api.pick(id, event);
          api.openMenu(event);
        },
      },
      bind: (el, { api }) => {
        const stops = [
          api.viewport.bindPan(el),
          api.watchFocus(el),
          api.watchClipboard(el),
          api.watchPointer(el),
        ];
        const stop = () => stops.forEach((each) => each());
        api.measure(el);
        if (typeof ResizeObserver === "undefined") return stop;
        const observer = new ResizeObserver(() => api.measure(el));
        observer.observe(el);
        return () => {
          observer.disconnect();
          stop();
        };
      },
    }),
    pane: slot({ bind: (el, { api }) => api.viewport.bindFindable(el) }),
    picture: slot({ selects: selects(unread) }),
    lifted: slot({ selects: selects(unread) }),
    inks: slot({
      selects: selects(unread),
      bind: (el, { api }) => api.bindPicture(el),
    }),
    world: slot({ live: live((state, { api }) => ({ style: api.viewport.style(state) })) }),
    objects: slot({
      selects: selects(unread),
      bind: (el, { api }) => {
        const enter = () => api.hold(true);
        const leave = ({ relatedTarget }: FocusEvent) => {
          if (!(relatedTarget instanceof Node && el.contains(relatedTarget))) api.hold(false);
        };
        el.addEventListener("focusin", enter);
        el.addEventListener("focusout", leave);
        return () => {
          el.removeEventListener("focusin", enter);
          el.removeEventListener("focusout", leave);
        };
      },
    }),
    object: slot<Joined>({
      props: joined,
      selects: selects({
        ...omitted(
          "places",
          "layers",
          "selection",
          "stop",
          "moving",
          "resizing",
          "lasso",
          "editing",
          "pulling",
        ),
        places: ({ key }) => [key],
        layers: ({ key }) => [key],
        selection: ({ key }) => [key],
        stop: ({ key }) => [key],
        editing: ({ key }) => [key],
        moving: ownMoving,
        resizing: ownResizing,
        pulling: ownPulling,
      }),
      attrs: (state, { api, key }) => ({
        tabindex: state.stop === key ? "0" : "-1",
        "aria-selected": String(state.selection.includes(key)),
        "data-editing": state.editing === key ? "" : undefined,
        style: api.itemStyle(state, key),
      }),
      live: live((state, { api, key }) => ({
        "data-dragging": api.move.dragging(state, key) ? "" : undefined,
        "data-touched": state.lasso?.keys.includes(key) ? "" : undefined,
        style: api.draftStyle(state, key),
      })),
      on: {
        focus: (_event, { key, store }) => {
          if (store.get().focused !== key) store.set({ focused: key });
        },
        pointerdown: (event, { el, api, key, store }) => {
          if (event.button !== 0 || store.get().tool !== "select" || !api.isGrabbed(event, key))
            return;
          api.grab(event, key, el!);
        },
        keydown: (event, { api, key, store }) => {
          const isCommand = event.ctrlKey || event.metaKey;
          const direction = directions[event.key];
          const layer = layerKeys[event.key];
          const run = () => {
            if (direction && event.altKey && !isCommand) api.nudge(event, key);
            else if (direction && !isCommand) api.goTowards(key, direction[0]);
            else if (event.key === "Home" || event.key === "End")
              api.goToEnd(event.key === "Home" ? "first" : "last");
            else if (event.key === "Delete" || event.key === "Backspace") {
              if (!event.repeat) api.remove(api.selectedOr(key), event);
            } else if (event.key === " ") api.pick(key, event, true);
            else if (event.key === "Enter") api.open(key, event);
            else if (event.key === "F2") api.editAlone(key, event);
            else if (event.key === "Escape") api.goBack(key, event);
            else if (letterOf(event) === "d" && isCommand && !event.shiftKey)
              api.duplicate(api.selectedOr(key), event);
            else if (letterOf(event) === "g" && isCommand) {
              if (event.shiftKey) api.ungroup(event);
              else api.group(event);
            } else if (letterOf(event) === "a" && isCommand)
              api.selection.toggleAll({ reason: "select-all" as never, event });
            else if (layer && !isCommand) {
              if (!store.get().selection.includes(key)) api.pick(key, event);
              api.arrange(layer, event);
            } else return false;
            return true;
          };
          if (!run()) return;
          event.preventDefault();
          if (event.key !== "Escape") event.stopPropagation();
        },
      },
      bind: (el, { api, key }) => {
        api.focusWanted(key, el);
        return api.recoverSoon;
      },
    }),
    editor: slot({
      selects: selects(omitted("places", "editing", "draft")),
      attrs: (state, { api }) => ({ style: api.editorStyle(state) }),
    }),
    field: slot({
      selects: selects(unread),
      on: {
        input: (event, { api }) => api.write((event.target as HTMLTextAreaElement).value),
        keydown: (event, { api, store }) => {
          if (isComposingKey(event)) return;
          const { editing } = store.get();
          const kind = editing === null ? undefined : api.itemOf(editing)?.kind;
          const isTitle = kind === "frame" || kind === "image";
          const isDone =
            event.key === "Escape" ||
            (event.key === "Enter" && (isTitle || event.ctrlKey || event.metaKey));
          event.stopPropagation();
          if (!isDone || editing === null) return;
          event.preventDefault();
          const place = api.itemOf(editing);
          api.finishEditing(event);
          if (api.itemOf(editing)) api.goTo(editing);
          else if (place) api.focusNear(place);
        },
        blur: (event, { api, store }) => {
          if (store.get().editing !== null) api.finishEditing(event);
        },
      },
      bind: (el, { api }) => {
        queueMicrotask(() => {
          el.focus({ preventScroll: true });
          (el as HTMLTextAreaElement).select();
        });
        return api.recoverSoon;
      },
    }),
    selection: slot({
      selects: selects(omitted("view", "places", "selection", "moving", "resizing", "editing")),
      live: live((state, { api }) => ({
        "data-dragging": state.moving || state.resizing ? "" : undefined,
        style: api.selectionStyle(state),
      })),
      bind: (_el, { api }) => api.recoverSoon,
    }),
    handle: slot<Keyed>({
      props: keyed,
      selects: selects(unread),
      on: {
        pointerdown: (event, { el, api, key }) => {
          event.stopPropagation();
          api.resize.pointerdown(event, "selection", key as ResizeHandle, el!);
        },
        keydown: (event, { api }) => {
          if (api.resizeKey(event)) event.stopPropagation();
        },
      },
    }),
    line: slot<Joined>({
      props: joined,
      selects: selects(ofConnector),
      attrs: (state, { api, key }) => ({ style: api.lineStyle(state, key) }),
      live: live((state, { api, key }) => ({ d: api.linePath(state, key) })),
    }),
    reach: slot<Joined>({
      props: joined,
      selects: selects(ofConnector),
      attrs: (state, { api, key }) => ({ style: api.lineStyle(state, key) }),
      live: live((state, { api, key }) => ({ d: api.linePath(state, key) })),
    }),
    end: slot<Keyed>({
      props: keyed,
      selects: selects(omitted("view", "places", "selection", "moving", "resizing", "pulling")),
      live: live((state, { api, key }) => ({ style: api.endStyle(state, key as Side) })),
      on: {
        pointerdown: (event, { el, api, key }) => {
          event.stopPropagation();
          api.pullEnd(event, key as Side, el!);
        },
        keydown: (event, { api, key }) => {
          if (api.pullKey(event, key as Side)) event.stopPropagation();
        },
      },
    }),
    image: slot<Keyed>({
      props: keyed,
      selects: selects(unread),
      on: {
        error: ({ target }) => {
          (target as HTMLElement).hidden = true;
        },
        load: ({ target }) => {
          (target as HTMLElement).hidden = false;
        },
      },
      bind: (el) => {
        const { complete, naturalWidth } = el as HTMLImageElement;
        if (complete && naturalWidth === 0) el.hidden = true;
      },
    }),
    addImage: slot({
      selects: selects(unread),
      on: { click: (_event, { api }) => api.chooseImages() },
    }),
    retryImages: slot({
      selects: selects(unread),
      on: { click: (_event, { api }) => api.retryImages() },
    }),
    dismissImages: slot({
      selects: selects(unread),
      on: { click: (_event, { api }) => api.dismissImages() },
    }),
    newLine: slot({
      selects: selects(omitted("view", "joining", "pulling")),
      live: live((state, { api }) => ({ d: api.newLinePath(state) })),
    }),
    newStroke: slot({
      selects: selects(omitted("view", "pen", "stroke")),
      attrs: ({ pen }) => ({ "data-color": pen.color }),
      live: live((state, { api }) => ({
        d: api.newStrokePath(state),
        style: `stroke-width:${thicknessOf[state.pen.thickness] * state.view.zoom}px`,
      })),
    }),
    pen: slot<Keyed>({
      props: keyed,
      selects: selects(omitted("pen")),
      attrs: ({ pen }, { key }) => ({
        "data-pen": "",
        "aria-pressed": String(key === (pen.color ?? "plain") || key === pen.thickness),
      }),
      on: { click: (_event, { api, key }) => api.choosePen(key) },
    }),
    new: slot({
      selects: selects(omitted("view", "resizing")),
      attrs: () => ({ "aria-hidden": "true" }),
      live: live((state, { api }) => ({ style: api.newStyle(state) })),
    }),
    lasso: slot({
      attrs: () => ({ "aria-hidden": "true" }),
      live: live((state, { api }) => ({ style: api.lassoStyle(state) })),
    }),
    person: slot<Keyed>({
      props: keyed,
      selects: selects(
        omitted("people", "places", "selection", "moving", "resizing", "pulling", "ends"),
      ),
      live: live((state, { api, key }) => ({ style: api.personStyle(state, key) })),
    }),
    outline: slot<Keyed>({
      props: keyed,
      selects: selects(ofPerson),
      live: live((state, { api, key }) => ({ d: api.outlinePath(state, key) })),
    }),
    guides: slot({
      selects: selects(omitted("view", "moving", "resizing")),
      live: live((state, { api }) => ({ d: api.guidesPath(state) })),
    }),
    tool: slot<Keyed>({
      props: keyed,
      selects: selects({ ...omitted("tool"), tool: ({ key }) => [key as WhiteboardTool] }),
      attrs: (state, { key }) => ({ "aria-pressed": String(state.tool === key) }),
      on: { click: (event, { api, key }) => api.chooseTool(key as WhiteboardTool, event) },
    }),
    undo: slot({
      selects: selects(omitted("undoable")),
      attrs: (state) => ({ "aria-disabled": state.undoable ? undefined : "true" }),
      on: { click: (event, { api }) => api.undo(event) },
    }),
    redo: slot({
      selects: selects(omitted("redoable")),
      attrs: (state) => ({ "aria-disabled": state.redoable ? undefined : "true" }),
      on: { click: (event, { api }) => api.redo(event) },
    }),
  }),
});
