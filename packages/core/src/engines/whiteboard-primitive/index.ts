import {
  announce,
  createChange,
  createLasso,
  createMove,
  createResize,
  createSelection,
  createViewport,
  definePrimitive,
  live,
  selects,
  type ChangeDetails,
  type LassoDraft,
  type MoveDraft,
  type ResizeDraft,
  type ResizeHandle,
  type Viewport,
} from "@ui-sdk/core";
import { createNewIds } from "../../new-ids.ts";
import { createPendingEdits } from "../../pending-edits.ts";
import { freePlace, readableStart } from "../canvas/place.ts";
import {
  areaAround,
  areasTouch,
  areaWith,
  changedPart,
  createWhiteboardHistory,
  editWhiteboard,
  frameAt,
  isAreaInside,
  itemTextSize,
  nextItem,
  sameValue,
  scaledArea,
  snapToItems,
  whiteboardChildren,
  whiteboardReadingOrder,
  whiteboardStack,
  withDescendants,
  type NewWhiteboardObject,
  type WhiteboardAddTool,
  type WhiteboardArea,
  type WhiteboardChange,
  type WhiteboardColor,
  type WhiteboardContent,
  type WhiteboardDirection,
  type WhiteboardEdit,
  type WhiteboardEditResult,
  type WhiteboardForm,
  type WhiteboardItem,
  type WhiteboardLayer,
  type WhiteboardMenuAction,
  type WhiteboardPoint,
  type WhiteboardSize,
  type WhiteboardTool,
} from "../whiteboard/index.ts";

export type WhiteboardView = Viewport;

type Board = WhiteboardContent<WhiteboardItem>;
type Edit = WhiteboardEdit<WhiteboardItem>;

export type WhiteboardAnnouncement =
  | {
      type: "moved" | "resized" | "removed" | "selected" | "changed";
      count: number;
      label: string;
    }
  | { type: "added"; label: string }
  | { type: "placing"; tool: WhiteboardAddTool }
  | { type: "undone" | "redone" }
  | { type: "zoom"; zoom: number };

export interface WhiteboardChangeDetails extends ChangeDetails {
  change: WhiteboardChange<WhiteboardItem>;
}

export interface WhiteboardPrimitiveOptions {
  board: Board;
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
  onMenu?: (event: MouseEvent) => void;
  label: (item: WhiteboardItem) => string;
  message: (announcement: WhiteboardAnnouncement) => string;
}

interface Drawing {
  places: Record<string, WhiteboardItem>;
  focused: string | null;
  near: WhiteboardArea;
}

export interface WhiteboardPrimitiveState {
  board: Board;
  places: Record<string, WhiteboardItem>;
  layers: Record<string, number>;
  selection: string[];
  view: WhiteboardView;
  tool: WhiteboardTool;
  size: WhiteboardSize;
  drawn: string[];
  drawing: Drawing | null;
  stop: string | null;
  focused: string | null;
  isHeld: boolean;
  editing: string | null;
  draft: string;
  moving: MoveDraft | null;
  resizing: ResizeDraft | null;
  lasso: LassoDraft | null;
  undoable: boolean;
  redoable: boolean;
  zoom: number;
}

interface Keyed {
  value: string;
}

const keyed = { value: "string" } as const;

export const whiteboardHandles = ["nw", "n", "ne", "w", "e", "sw", "s", "se"] as const;

const leastReadableZoom = 0.5;
const roomForTools = { top: 48, right: 32, bottom: 72, left: 72 };
const roomToRead = { top: 48, right: 16, bottom: 64, left: 64 };
const expectedSize: WhiteboardSize = { width: 1280, height: 800 };
const nudge = 8;
const largeNudge = 5 * nudge;
const smallestSize = { width: 16, height: 16 };

const templates: Record<
  WhiteboardAddTool,
  WhiteboardSize & { kind: WhiteboardItem["kind"]; form?: WhiteboardForm; color?: WhiteboardColor }
> = {
  note: { kind: "note", color: "yellow", width: 192, height: 192 },
  text: { kind: "text", width: 192, height: 32 },
  rectangle: { kind: "shape", form: "rectangle", width: 160, height: 96 },
  ellipse: { kind: "shape", form: "ellipse", width: 160, height: 96 },
  diamond: { kind: "shape", form: "diamond", width: 160, height: 160 },
  frame: { kind: "frame", width: 480, height: 320 },
};

const toolKeys: Record<string, WhiteboardTool> = {
  v: "select",
  n: "note",
  t: "text",
  r: "rectangle",
  o: "ellipse",
  d: "diamond",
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

const readBoard = (board: Board) => {
  const children = whiteboardChildren(board);
  const stack = whiteboardStack(board);
  return {
    children,
    stack,
    reading: whiteboardReadingOrder(children),
    places: Object.fromEntries(board.objects.map((item) => [item.id, item])),
    layers: Object.fromEntries(stack.map(({ id }, index) => [id, index + 1])),
  };
};

const boards = new WeakMap<Board, ReturnType<typeof readBoard>>();

export const readWhiteboard = (board: Board) => {
  const known = boards.get(board);
  if (known) return known;
  const read = readBoard(board);
  boards.set(board, read);
  return read;
};

const firstView = ({ objects }: Board): WhiteboardView => {
  const { x, y } = areaAround(objects) ?? { x: 0, y: 0 };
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
  "board" | "view" | "size" | "focused" | "isHeld" | "moving" | "drawn" | "drawing"
>;

const redraw = (state: DrawingState) => {
  const { drawing, focused, moving, drawn } = state;
  const { places, reading } = readWhiteboard(state.board);
  const seen = seenArea(state);
  const isNear =
    drawing !== null && isAreaInside(seen, drawing.near) && drawing.near.width <= 4 * seen.width;
  if (isNear && drawing.places === places && drawing.focused === focused) return undefined;
  const near = isNear ? drawing.near : areaWith(seen, 0.5);
  const moved = new Set(moving?.keys);
  const ids = reading
    .filter((item) => {
      if (item.id === focused || areasTouch(item, near)) return true;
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
    drawing: { places, focused, near },
    drawn: sameValue(next, drawn) ? drawn : next,
    stop: focused !== null && places[focused] ? focused : (next[0] ?? null),
  };
};

const boardState = (board: Board) => {
  const { places, layers } = readWhiteboard(board);
  return { board, places, layers };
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
  drawing: nothing,
  stop: nothing,
  focused: nothing,
  isHeld: nothing,
  editing: nothing,
  draft: nothing,
  moving: nothing,
  resizing: nothing,
  lasso: nothing,
  undoable: nothing,
  redoable: nothing,
  zoom: nothing,
};

const omitted = (...read: (keyof typeof unread)[]) =>
  Object.fromEntries(
    Object.entries(unread).filter(([name]) => !(read as string[]).includes(name)),
  ) as Partial<typeof unread>;

const ownMoving = {
  values: ({ key }: { key: string }) => [key],
  moved: (previous: MoveDraft | null, next: MoveDraft | null, notify: (name: string) => void) => {
    for (const key of new Set([...(previous?.keys ?? []), ...(next?.keys ?? [])])) notify(key);
  },
};

const ownResizing = {
  values: ({ key }: { key: string }) => [key],
  moved: (previous: ResizeDraft | null, next: ResizeDraft | null) =>
    previous?.key === "selection" || next?.key === "selection",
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
    onMenu: "callback",
    label: "value",
    message: "value",
  },
  controlled: ["board", "selection", "view", "tool"],
  live: ["view", "moving", "resizing", "lasso", "drawing"],
  state: (options: WhiteboardPrimitiveOptions): WhiteboardPrimitiveState => {
    const view = options.view ?? options.defaultView ?? firstView(options.board);
    const state = {
      ...boardState(options.board),
      selection: [...(options.selection ?? options.defaultSelection ?? [])],
      view,
      tool: options.tool ?? options.defaultTool ?? ("select" as const),
      size: { width: 0, height: 0 },
      drawn: [],
      drawing: null,
      stop: null,
      focused: null,
      isHeld: false,
      editing: null,
      draft: "",
      moving: null,
      resizing: null,
      lasso: null,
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
    const itemOf = (id: string): WhiteboardItem | undefined => read().places[id];
    const labelOf = (id: string) => {
      const item = itemOf(id);
      return item ? options().label(item) : id;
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

    const selectedOr = (key: string) => {
      const { selection: selected } = store.get();
      return selected.includes(key) ? selected.filter((id) => itemOf(id)) : [key];
    };

    const wholeOf = (ids: readonly string[]) =>
      withDescendants(
        read().children,
        ids.flatMap((id) => itemOf(id) ?? []),
      );

    const others = (() => {
      let known:
        | { keys: readonly string[]; board: Board; view: WhiteboardView; items: WhiteboardItem[] }
        | undefined;
      return (keys: readonly string[]) => {
        const board = boardNow();
        const { view } = store.get();
        if (known?.keys !== keys || known.board !== board || known.view !== view) {
          const moved = new Set(keys);
          const seen = seenArea(store.get());
          const items = board.objects.filter(
            (item) => !moved.has(item.id) && areasTouch(item, seen),
          );
          known = { keys, board, view, items };
        }
        return known!.items;
      };
    })();
    const reach = () => 6 / store.get().view.zoom;

    const intoFrames = (ids: readonly string[], by: WhiteboardPoint): Edit[] => {
      const { stack, places } = read();
      const moved = new Set(wholeOf(ids).map(({ id }) => id));
      const going = ids.flatMap((id) => {
        const item = places[id]!;
        const parent = item.parent === undefined ? undefined : places[item.parent];
        if (parent && parent.kind !== "frame") return [];
        const middle = {
          x: item.x + by.x + item.width / 2,
          y: item.y + by.y + item.height / 2,
        };
        const frame = frameAt(stack, middle, moved)?.id;
        return frame === parent?.id ? [] : [{ id, frame }];
      });
      return [...Map.groupBy(going, ({ frame }) => frame)].map(([parent, items]) => ({
        type: "put",
        ids: items.map(({ id }) => id),
        ...(parent !== undefined && { parent }),
      }));
    };

    const move = createMove<WhiteboardPrimitiveState>(context, {
      key: "places",
      draft: "moving",
      set: (places, details) => {
        const now = store.get().places;
        const ids = rootsOf(Object.keys(places).filter((id) => places[id] !== now[id]));
        const [first] = ids;
        if (first === undefined) return false;
        const by = {
          x: places[first]!.x - now[first]!.x,
          y: places[first]!.y - now[first]!.y,
        };
        const series = details.reason === "drag" ? undefined : `move ${ids.join(" ")}`;
        return edit(
          [{ type: "move", ids, by }, ...intoFrames(ids, by)],
          details.reason,
          details.event,
          series,
        );
      },
      group: (key) => wholeOf(rootsOf(selectedOr(key))).map(({ id }) => id),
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
      move.moveBy(
        wholeOf(rootsOf(ids)).map(({ id }) => id),
        x,
        y,
        { reason: "move-key", ...(event && { event }) },
      );

    const selectedArea = (state: WhiteboardPrimitiveState) =>
      areaAround(state.selection.flatMap((id) => state.places[id] ?? []));

    const reveal = (area: WhiteboardArea) =>
      viewport.reveal(sidesOf(area), { padding: roomToRead });

    let wanted: string | undefined;
    const goTo = (id: string) => {
      const item = itemOf(id);
      if (!item) return;
      store.set({ focused: id });
      reveal(item);
      const el = context.element("object", id);
      if (el) el.focus({ preventScroll: true });
      else wanted = id;
    };

    const focusSelected = () => {
      const first = store.get().selection.find((id) => itemOf(id));
      if (first !== undefined) context.element("object", first)?.focus({ preventScroll: true });
    };

    const focusAfterMenu = () => {
      const { selection: selected, focused } = store.get();
      const id = [...selected, focused ?? ""].find((entry) => itemOf(entry));
      return (
        (id === undefined ? undefined : context.element("object", id)) ??
        context.element("tool", "select") ??
        null
      );
    };

    const nearestTo = ({ x, y }: WhiteboardPoint, gone: ReadonlySet<string> = new Set()) =>
      boardNow()
        .objects.filter(({ id }) => !gone.has(id))
        .map((item) => ({ id: item.id, away: Math.hypot(item.x - x, item.y - y) }))
        .toSorted((a, b) => a.away - b.away)[0]?.id;

    const focusNear = (point: WhiteboardPoint) => {
      const next = nearestTo(point);
      if (next === undefined) context.element("tool", "select")?.focus();
      else goTo(next);
    };

    let textBefore = "";
    let newText: string | undefined;
    let near: WhiteboardItem | undefined;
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
    const follow = () => {
      const { editing } = store.get();
      if (editing !== null && !itemOf(editing)) store.set({ editing: null, draft: "" });
      if (near && !itemOf(near.id)) recoverSoon();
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

    const startEditing = (id: string) => {
      const item = itemOf(id);
      if (!item || !canEdit()) return false;
      textBefore = item.text ?? "";
      store.set({ focused: id, editing: id, draft: textBefore });
      reveal(item);
      return true;
    };

    const finishEditing = (event?: Event) => {
      const { editing, draft } = store.get();
      const item = editing === null ? undefined : itemOf(editing);
      const editor = context.element("editor");
      editor?.style.setProperty("font-size", "var(--write-size)");
      const needed = editor?.offsetHeight ?? 0;
      store.set({ editing: null, draft: "" });
      if (!item) return;
      const text = draft.trim() === "" ? undefined : draft;
      if (item.kind === "text" && text === undefined) {
        const isNew = newText === item.id && history.forgetNew(item.id);
        edit({ type: "remove", ids: [item.id] }, "edit-text", event, undefined, !isNew);
        return;
      }
      if (draft === textBefore || text === item.text) return;
      const height = item.kind === "frame" ? item.height : Math.max(item.height, needed);
      edit(
        { type: "change", ids: [item.id], fields: { text, width: item.width, height } } as Edit,
        "edit-text",
        event,
      );
    };

    const newIds = createNewIds();
    const add = (
      tool: WhiteboardAddTool,
      place: WhiteboardPoint & Partial<WhiteboardSize>,
      event?: Event,
    ) => {
      const { stack, children } = read();
      const template = templates[tool];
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
      change("tool", "select", { reason: "add" as never, event });
      selection.choose(id, { reason: "add" as never, ...(event && { event }) });
      say({ type: "added", label: labelOf(id) });
      newText = id;
      if (tool === "frame") goTo(id);
      else startEditing(id);
      return true;
    };

    const addInView = (tool: WhiteboardAddTool, event?: Event) => {
      const { width, height } = templates[tool];
      const seen = seenArea(store.get());
      const at = freePlace(
        { x: seen.x + (seen.width - width) / 2, y: seen.y + (seen.height - height) / 2 },
        { width, height },
        boardNow()
          .objects.filter(({ kind }) => tool === "frame" || kind !== "frame")
          .map(sidesOf),
      );
      return add(tool, at, event);
    };

    const resizeSelection = (to: WhiteboardArea, reason: string, event?: Event) => {
      const from = selectedArea(store.get());
      if (!from) return false;
      return edit(
        rootsOf(store.get().selection).map((id) => ({
          type: "change",
          ids: [id],
          fields: scaledArea(itemOf(id)!, from, to),
        })),
        reason,
        event,
        reason === "drag" ? undefined : `resize ${store.get().selection.join(" ")}`,
      );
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
        return tool === "select" ? false : add(tool, drawn, event);
      },
      min: () => smallestSize,
      scale: () => store.get().view.zoom,
      disabled: () => !canEdit(),
      snap: (box, { key, handle, event }) => {
        if (event.altKey || event.shiftKey) return box;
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
          ? options().message({ type: "added", label })
          : options().message({ type: "resized", count: store.get().selection.length, label }),
    });

    let lassoStart: WhiteboardPoint = { x: 0, y: 0 };
    const lasso = createLasso<WhiteboardPrimitiveState>(context, {
      slot: "object",
      draft: "lasso",
      selected: () => store.get().selection,
      selectable: (id) => {
        const item = itemOf(id);
        return item !== undefined && (item.kind !== "frame" || !frameAt([item], lassoStart));
      },
      set: (keys, details) => {
        const done = change("selection", keys, details as never);
        if (done) focusSelected();
        return done;
      },
      message: (count) => options().message({ type: "selected", count, label: "" }),
    });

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

    const contentArea = () => areaAround(boardNow().objects);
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

    const hit = ({ target, clientX, clientY }: MouseEvent) => {
      const direct = target instanceof Element && target.closest<HTMLElement>("[data-object]");
      const el =
        direct ||
        context
          .element("surface")
          ?.ownerDocument.elementFromPoint(clientX, clientY)
          ?.closest<HTMLElement>("[data-object]");
      const id = el ? el.dataset["object"] : undefined;
      return id !== undefined && context.element("object", id) === el ? id : undefined;
    };

    const isGrabbed = (event: PointerEvent, id: string) => {
      if (!canEdit()) return false;
      const isTitle =
        event.target instanceof Element && event.target.closest("[data-title]") !== null;
      return itemOf(id)?.kind !== "frame" || isTitle || store.get().selection.includes(id);
    };

    const chooseTool = (tool: WhiteboardTool, event: Event) => {
      if (tool !== "select" && !canEdit()) return;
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

    return {
      viewport,
      selection,
      move,
      resize,
      lasso,
      canEdit,
      hit,
      isGrabbed,
      add,
      addInView,
      remove,
      goTo,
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
        lasso.pointerdown(event, el);
      },
      startPlacing: (event: PointerEvent, el: HTMLElement) => {
        if (event.button !== 0) return;
        const at = viewport.toCanvas(event.clientX, event.clientY);
        resize.surfacePointerdown(event, "new", at, el);
      },
      openMenu: (event: MouseEvent) => options().onMenu?.(event),
      placeAt: (event: MouseEvent) => {
        const { tool } = store.get();
        if (tool === "select") return;
        const { width, height } = templates[tool];
        const { x, y } = viewport.toCanvas(event.clientX, event.clientY);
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
        const kinds = action.type === "color" ? ["note", "shape"] : ["shape"];
        const fields = action.type === "color" ? { color: action.color } : { form: action.form };
        return changeSelected(
          (ids) =>
            ({
              type: "change",
              ids: ids.filter((id) => kinds.includes(itemOf(id)!.kind)),
              fields,
            }) as Edit,
          action.type,
          event,
        );
      },
      arrange,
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
      clearSelection: (event: Event) => {
        if (store.get().selection.length > 0)
          change("selection", [], { reason: "clear-press" as never, event });
      },
      undo: (event?: Event) => travel("undo", event),
      redo: (event?: Event) => travel("redo", event),
      fit: (event?: Event) => {
        const area = contentArea();
        return area ? fitTo(area, event) : false;
      },
      takesFocus: (id: string) => {
        if (wanted !== id) return false;
        wanted = undefined;
        return true;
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
        const { x, y, width, height } = item;
        return `transform:translate(${x}px,${y}px);width:${width}px;min-height:${height}px;z-index:${state.board.objects.length + 1};--write-size:${itemTextSize({ ...item, text: state.draft })}px`;
      },
      draftStyle: (state: WhiteboardPrimitiveState, id: string) => {
        const { resizing, selection: selected } = state;
        const item = state.places[id];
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
      newStyle: (state: WhiteboardPrimitiveState) => {
        const area = resize.box(state, "new");
        if (!area) return "display:none";
        const { x, y, zoom } = state.view;
        return `transform:translate(${x + area.x * zoom}px,${y + area.y * zoom}px);width:${area.width * zoom}px;height:${area.height * zoom}px`;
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
        keydown: (event, { api, store }) => {
          if (isTyping(event.target) || isInMenu(event.target)) return;
          const key = event.key.toLowerCase();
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
          if (tool && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
            event.preventDefault();
            if (!event.repeat) api.chooseTool(tool, event);
            return;
          }
          api.viewport.keydown(event);
        },
      },
    }),
    surface: slot({
      selects: selects(omitted("view", "tool")),
      attrs: (state) => ({ "data-tool": state.tool }),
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
          if (id !== undefined && api.isGrabbed(event, id)) return;
          if (event.shiftKey) api.startLasso(event, el!);
          else api.viewport.pointerdown(event);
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
          const why = { reason: "item-press" as never, event };
          if (event.shiftKey || event.ctrlKey || event.metaKey) api.selection.toggle(id, why);
          else api.selection.choose(id, why);
          api.goTo(id);
        },
        dblclick: (event, { api, store }) => {
          if (isControl(event.target) || store.get().tool !== "select") return;
          const id = api.hit(event);
          if (id !== undefined) api.startEditing(id);
        },
        contextmenu: (event, { api, store }) => {
          if (isControl(event.target)) return;
          const id = api.hit(event);
          if (id === undefined || !api.canEdit()) return;
          event.preventDefault();
          if (!store.get().selection.includes(id))
            api.selection.choose(id, { reason: "item-press" as never, event });
          api.openMenu(event);
        },
      },
      bind: (el, { api }) => {
        const stops = [api.viewport.bindPan(el), api.watchFocus(el)];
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
    object: slot<Keyed>({
      props: keyed,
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
        ),
        places: ({ key }) => [key],
        layers: ({ key }) => [key],
        selection: ({ key }) => [key],
        stop: ({ key }) => [key],
        editing: ({ key }) => [key],
        moving: ownMoving,
        resizing: ownResizing,
      }),
      attrs: (state, { api, key }) => ({
        tabindex: state.stop === key ? "0" : "-1",
        "aria-selected": String(state.selection.includes(key)),
        "data-editing": state.editing === key ? "" : undefined,
        style: api.itemStyle(state, key),
      }),
      live: live((state, { api, key }) => ({
        "data-dragging": api.move.dragging(state, key) ? "" : undefined,
        "data-touched": api.lasso.touches(state, key) ? "" : undefined,
        style: api.draftStyle(state, key),
      })),
      on: {
        focus: (_event, { key, store }) => {
          if (store.get().focused !== key) store.set({ focused: key });
        },
        pointerdown: (event, { el, api, key, store }) => {
          if (event.button !== 0 || store.get().tool !== "select" || !api.isGrabbed(event, key))
            return;
          const isAdding = event.shiftKey || event.ctrlKey || event.metaKey;
          if (!isAdding && !store.get().selection.includes(key))
            api.selection.choose(key, { reason: "item-press" as never, event });
          api.move.pointerdown(event, key, el!);
        },
        keydown: (event, { api, key }) => {
          const isCommand = event.ctrlKey || event.metaKey;
          const direction = directions[event.key];
          const layer = layerKeys[event.key];
          const why = { reason: "item-press" as never, event };
          const run = () => {
            if (direction && event.altKey && !isCommand) api.nudge(event, key);
            else if (direction && !isCommand) api.goTowards(key, direction[0]);
            else if (event.key === "Home" || event.key === "End")
              api.goToEnd(event.key === "Home" ? "first" : "last");
            else if (event.key === "Delete" || event.key === "Backspace") {
              if (!event.repeat) api.remove(api.selectedOr(key), event);
            } else if (event.key === " ") api.selection.toggle(key, why);
            else if (event.key === "Enter" || event.key === "F2") {
              api.selection.choose(key, why);
              api.startEditing(key);
            } else if (event.key === "Escape") api.clearSelection(event);
            else if (event.key.toLowerCase() === "a" && isCommand)
              api.selection.toggleAll({ reason: "select-all" as never, event });
            else if (layer && !isCommand) {
              if (!api.selectedOr(key).includes(key) || api.selectedOr(key).length === 1)
                api.selection.choose(key, why);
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
        if (api.takesFocus(key)) queueMicrotask(() => el.focus({ preventScroll: true }));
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
          if (event.isComposing) return;
          const { editing } = store.get();
          const isTitle = editing !== null && api.itemOf(editing)?.kind === "frame";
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
    new: slot({
      selects: selects(omitted("view", "resizing")),
      attrs: () => ({ "aria-hidden": "true" }),
      live: live((state, { api }) => ({ style: api.newStyle(state) })),
    }),
    lasso: slot({
      attrs: () => ({ "aria-hidden": "true" }),
      live: live((state, { api }) => ({ style: api.lasso.style(state) })),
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
