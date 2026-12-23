import {
  announce,
  createAutoScroll,
  createChange,
  createMove,
  definePrimitive,
  live,
  selects,
  type ChangeDetails,
  type MoveDraft,
  type MovePoint,
} from "@ui-sdk/core";
import {
  moveTile,
  moveTileInOrder,
  readingOrder,
  removeTile,
  repeatTileEdit,
  resizeTile,
  stackedTops,
  stepTile,
  stepTileSize,
  tileLimits,
  tileRows,
  type DashboardChange,
  type DashboardTile,
  type TilePlace,
  type TileStep,
} from "../dashboard/index.ts";
import { createPendingEdits } from "../../pending-edits.ts";

export type DashboardAnnouncement =
  | { type: "moved"; label: string; column: number; row: number }
  | { type: "reordered"; label: string; position: number; total: number }
  | { type: "resized"; label: string; width: number; height: number }
  | { type: "resizedHeight"; label: string; height: number }
  | { type: "removed" | "unchanged"; label: string };

export interface DashboardEditDetails extends ChangeDetails {
  change: DashboardChange<never>;
}

export interface DashboardPrimitiveOptions {
  tiles: readonly DashboardTile[];
  columns: number;
  readOnly?: boolean | undefined;
  onTilesChange?: (tiles: readonly never[], details: DashboardEditDetails) => void;
  message: (announcement: DashboardAnnouncement) => string;
}

interface Drawing {
  grid: string;
  styles: Record<string, string>;
}

interface Preview extends Drawing {
  target: string;
  landing: string;
}

export interface DashboardPrimitiveState extends Drawing {
  tiles: readonly DashboardTile[];
  offsets: Record<string, MovePoint>;
  moving: MoveDraft | null;
  preview: Preview | null;
}

interface Drag {
  kind: "move" | "resize";
  tile: DashboardTile;
  top: number;
  isStacked: boolean;
  isRtl: boolean;
  column: number;
  row: number;
  gap: number;
  from: DOMRect;
  shift: MovePoint;
}

interface Keyed {
  value: string;
}

const keyed = { value: "string" } as const;

const property = (name: string, value: number) => `--culmen-dashboard-grid-${name}:${value}`;

const placeStyle = ({ x, y, width, height }: TilePlace, top: number) =>
  [
    property("x", x),
    property("y", y),
    property("width", width),
    property("height", height),
    property("top", top),
  ].join(";");

const draw = (tiles: readonly DashboardTile[], columns: number): Drawing => {
  const tops = stackedTops(tiles);
  return {
    grid: [
      property("columns", columns),
      property("rows", tileRows(tiles)),
      property(
        "stacked-rows",
        tiles.reduce((rows, { height }) => rows + height, 0),
      ),
    ].join(";"),
    styles: Object.fromEntries(
      tiles.map((tile) => [tile.id, placeStyle(tile, tops.get(tile.id)!)]),
    ),
  };
};

const nothing = () => [];

const unread = {
  tiles: nothing,
  offsets: nothing,
  grid: nothing,
  styles: nothing,
  moving: nothing,
  preview: nothing,
};

const omitted = (...reads: (keyof typeof unread)[]) =>
  Object.fromEntries(
    Object.entries(unread).filter(([name]) => !reads.includes(name as keyof typeof unread)),
  );

const movingTile = {
  values: ({ key }: { key: string }) => [key],
  moved: (previous: MoveDraft | null, next: MoveDraft | null, notify: (key: string) => void) => {
    for (const key of next?.keys ?? previous?.keys ?? []) notify(key);
  },
};

const previewedTiles = {
  values: ({ key }: { key: string }) => [key],
  moved: (previous: Preview | null, next: Preview | null, notify: (key: string) => void) => {
    const [before, after] = [previous?.styles ?? {}, next?.styles ?? {}];
    for (const key of Object.keys({ ...before, ...after }))
      if (before[key] !== after[key]) notify(key);
  },
};

const arrows: Record<string, readonly [TileStep, TileStep]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

export const dashboardPrimitive = definePrimitive({
  name: "dashboard-grid",
  options: {
    tiles: "value",
    columns: "number",
    readOnly: "boolean",
    onTilesChange: "callback",
    message: "value",
  },
  controlled: ["tiles"],
  live: ["moving", "preview"],
  state: (options: DashboardPrimitiveOptions): DashboardPrimitiveState => ({
    tiles: options.tiles,
    offsets: {},
    moving: null,
    preview: null,
    ...draw(options.tiles, options.columns),
  }),
  sync: (options) => ({ tiles: options.tiles, ...draw(options.tiles, options.columns) }),
  api: (context) => {
    const change = createChange(context);
    const { store, options } = context;
    const canEdit = () => !options().readOnly;

    const pending = createPendingEdits((): readonly DashboardTile[] => options().tiles);
    const tilesNow = pending.value;
    const tileOf = (id: string, tiles = tilesNow()) => tiles.find((tile) => tile.id === id);

    const isStacked = () => {
      const list = context.element("grid");
      return (
        list !== undefined &&
        getComputedStyle(list).getPropertyValue("--culmen-dashboard-grid-stacked").trim() === "1"
      );
    };
    const isRtl = () => {
      const list = context.element("grid");
      return list !== undefined && getComputedStyle(list).direction === "rtl";
    };

    const across = (x: TileStep) => (isRtl() ? (-x as TileStep) : x);

    const say = (announcement: DashboardAnnouncement, event?: Event) =>
      announce(options().message(announcement), { priority: event ? "assertive" : "polite" });

    const result = (type: DashboardChange["type"], tile: DashboardTile): DashboardAnnouncement => {
      const { id, label } = tile;
      if (type === "remove") return { type: "removed", label };
      const tiles = tilesNow();
      const { x, y, width, height } = tileOf(id, tiles) ?? tile;
      if (type === "resize")
        return isStacked()
          ? { type: "resizedHeight", label, height }
          : { type: "resized", label, width, height };
      return isStacked()
        ? {
            type: "reordered",
            label,
            position: readingOrder(tiles).findIndex((entry) => entry.id === id) + 1,
            total: tiles.length,
          }
        : { type: "moved", label, column: x + 1, row: y + 1 };
    };

    const edit = (
      type: DashboardChange["type"],
      id: string,
      next: (tiles: readonly DashboardTile[]) => readonly DashboardTile[],
      reason: string,
      event?: Event,
    ) => {
      const before = tilesNow();
      const tile = tileOf(id, before);
      if (!tile || !canEdit()) return false;
      const tiles = next(before);
      if (tiles === before) {
        if (event && reason !== "drag") say({ type: "unchanged", label: tile.label }, event);
        return false;
      }
      const made: DashboardChange = { type, tile: id, before };
      const accepted = change("tiles", tiles, {
        reason: reason as never,
        event,
        change: made as DashboardChange<never>,
      });
      if (!accepted) return false;
      const wasStacked = isStacked();
      pending.add(tiles, {
        replay: (now) =>
          repeatTileEdit(now, options().columns, made as DashboardChange<never>, tiles, wasStacked),
        part: (now) => {
          const current = tileOf(id, now);
          if (!current || type === "remove") return current !== undefined;
          return type === "move" ? [current.x, current.y] : [current.width, current.height];
        },
      });
      if (reason !== "drag") say(result(type, tile), event);
      return true;
    };

    const showTile = (id: string) =>
      requestAnimationFrame(() =>
        context.element("tile", id)?.scrollIntoView({ block: "nearest" }),
      );

    const step = (id: string, x: TileStep, y: TileStep, reason: string, event: Event) => {
      const columns = options().columns;
      const isMoved = edit(
        "move",
        id,
        (tiles) => {
          if (!isStacked()) return stepTile(tiles, columns, { tile: id, x: across(x), y });
          const index = readingOrder(tiles).findIndex((tile) => tile.id === id) + y;
          return y === 0 || index < 0
            ? tiles
            : moveTileInOrder(tiles, columns, { tile: id, index });
        },
        reason,
        event,
      );
      if (isMoved) showTile(id);
    };

    const stepSize = (
      id: string,
      width: TileStep,
      height: TileStep,
      reason: string,
      event: Event,
    ) => {
      const isResized = edit(
        "resize",
        id,
        (tiles) =>
          width !== 0 && isStacked()
            ? tiles
            : stepTileSize(tiles, options().columns, { tile: id, width, height }),
        reason,
        event,
      );
      if (isResized) showTile(id);
    };

    let pressed: Drag["kind"] = "move";
    let drag: Drag | undefined;
    let pointer = { x: 0, y: 0 };

    const startDrag = (id: string) => {
      drag = undefined;
      const list = context.element("grid");
      const item = context.element("tile", id);
      const tile = tileOf(id, options().tiles);
      if (!list || !item || !tile) return;
      const from = list.getBoundingClientRect();
      const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
      drag = {
        kind: pressed,
        tile,
        top: stackedTops(options().tiles).get(id)!,
        isStacked: isStacked(),
        isRtl: isRtl(),
        column: (from.width + gap) / options().columns,
        row: (item.offsetHeight + gap) / tile.height,
        gap,
        from,
        shift: { x: 0, y: 0 },
      };
    };

    const scrolled = () => {
      const now = context.element("grid")?.getBoundingClientRect();
      if (!now || !drag) return { x: 0, y: 0 };
      const { from, shift } = drag;
      return { x: from.x - now.x - shift.x, y: from.y - now.y - shift.y };
    };

    const target = (
      { kind, tile, top, isStacked: stacked, isRtl: rtl, column, row }: Drag,
      { dx, dy }: Pick<MoveDraft, "dx" | "dy">,
    ) => {
      const columns = options().columns;
      const right = Math.round((rtl ? -dx : dx) / column);
      const down = Math.round(dy / row);
      if (kind === "resize") {
        const { minWidth } = tileLimits(tile, columns);
        const width = stacked
          ? tile.width
          : Math.min(columns - tile.x, Math.max(minWidth, tile.width + right));
        const height = Math.max(1, tile.height + down);
        return {
          name: `${width} ${height}`,
          edit: (tiles: readonly DashboardTile[]) =>
            resizeTile(tiles, columns, { tile: tile.id, width, height }),
        };
      }
      if (!stacked) {
        const [x, y] = [tile.x + right, tile.y + down];
        return {
          name: `${x} ${y}`,
          edit: (tiles: readonly DashboardTile[]) =>
            moveTile(tiles, columns, { tile: tile.id, x, y }),
        };
      }
      const at = top + dy / row;
      const tops = stackedTops(options().tiles);
      const index = options().tiles.filter((other) => {
        if (other.id === tile.id) return false;
        const start = tops.get(other.id)!;
        return start + other.height / 2 < (start < top ? at : at + tile.height);
      }).length;
      return {
        name: String(index),
        edit: (tiles: readonly DashboardTile[]) =>
          moveTileInOrder(tiles, columns, { tile: tile.id, index }),
      };
    };

    const autoScroll = createAutoScroll({
      ignore: () => context.element("grid"),
      onScroll: () => {
        const { moving } = store.get();
        if (!moving || !drag) return;
        const { x, y } = scrolled();
        showDrag({ ...moving, dx: pointer.x + x, dy: pointer.y + y });
      },
    });
    context.onDestroy(() => autoScroll.stop());

    const showDrag = (moving: MoveDraft) => {
      if (!drag) return;
      const { id } = drag.tile;
      const { name, edit: plan } = target(drag, moving);
      const { preview } = store.get();
      if (preview?.target === name) {
        store.set({ moving });
        return;
      }
      const { tiles, columns } = options();
      const now = store.get().styles;
      const { grid, styles } = draw(plan(tiles), columns);
      const touched = Object.entries(styles).filter(([key, style]) => style !== now[key]);
      store.set({
        moving,
        preview: {
          target: name,
          landing: styles[id] ?? "",
          grid,
          styles: Object.fromEntries(touched),
        },
      });
    };

    const followTiles = () => {
      const { moving, tiles } = store.get();
      if (!moving || !drag) return;
      const tile = tileOf(drag.tile.id, tiles);
      if (tile) {
        const { tile: before, top: topBefore, kind, column, row, shift } = drag;
        const top = stackedTops(tiles).get(tile.id)!;
        const isResize = kind === "resize";
        const columns = drag.isStacked
          ? 0
          : tile.x - before.x + (isResize ? tile.width - before.width : 0);
        const rows =
          (drag.isStacked ? top - topBefore : tile.y - before.y) +
          (isResize ? tile.height - before.height : 0);
        const x = (drag.isRtl ? -columns : columns) * column;
        const y = rows * row;
        drag = { ...drag, tile, top, shift: { x: shift.x + x, y: shift.y + y } };
        store.set({ preview: null });
        showDrag({ ...moving, dx: moving.dx - x, dy: moving.dy - y });
      } else {
        autoScroll.stop();
        store.set({ moving: null, preview: null });
      }
    };

    const move = createMove<DashboardPrimitiveState>(context, {
      key: "offsets",
      draft: "moving",
      disabled: () => !canEdit(),
      snap: ({ dx, dy }) => {
        pointer = { x: dx, y: dy };
        const { x, y } = scrolled();
        return { dx: dx + x, dy: dy + y };
      },
      onDraftChange: (draft, { event }) => {
        if (draft) {
          if (!store.get().preview) startDrag(draft.keys[0]!);
          showDrag(draft);
          autoScroll.update(event.clientX, event.clientY);
        } else {
          autoScroll.stop();
          store.set({ preview: null });
        }
      },
      set: (offsets, { event }) => {
        if (!drag) return false;
        const { kind, tile } = drag;
        const { x: dx, y: dy } = offsets[tile.id]!;
        return edit(kind, tile.id, target(drag, { dx, dy }).edit, "drag", event);
      },
      message: () => (drag ? options().message(result(drag.kind, drag.tile)) : ""),
    });

    const focusTarget = (id: string) => {
      const button = context.element("menu", id);
      const item = context.element("tile", id);
      if (!button) item?.setAttribute("tabindex", "-1");
      return button ?? item ?? null;
    };

    let shown = options().tiles;
    let shownBefore = shown;
    context.onDestroy(
      store.subscribe(() => {
        const { tiles } = store.get();
        if (tiles === shown) return;
        shownBefore = shown;
        shown = tiles;
        tilesNow();
        followTiles();
      }),
    );

    const targetFor = (id: string) => {
      const { tiles } = store.get();
      const left = new Set(tiles.map((tile) => tile.id));
      const isLeft = (tile: DashboardTile) => left.has(tile.id);
      const earlier = readingOrder(shownBefore);
      const at = earlier.findIndex((tile) => tile.id === id);
      const next = left.has(id)
        ? id
        : (
            earlier.slice(at + 1).find(isLeft) ??
            earlier.slice(0, at + 1).findLast(isLeft) ??
            readingOrder(tiles)[0]
          )?.id;
      return next === undefined ? (context.element("empty") ?? null) : focusTarget(next);
    };

    return {
      options,
      canEdit,
      isStacked,
      across,
      step,
      stepSize,
      move: ({ tile, x, y }: { tile: string; x: number; y: number }) =>
        edit(
          "move",
          tile,
          (tiles) => moveTile(tiles, options().columns, { tile, x, y }),
          "imperative",
        ),
      resize: ({ tile, width, height }: { tile: string; width: number; height: number }) =>
        edit(
          "resize",
          tile,
          (tiles) => resizeTile(tiles, options().columns, { tile, width, height }),
          "imperative",
        ),
      remove: ({ tile }: { tile: string }, event?: Event) => {
        return edit(
          "remove",
          tile,
          (tiles) => removeTile(tiles, options().columns, { tile }),
          event ? "remove" : "imperative",
          event,
        );
      },
      targetFor,
      keepFocus: (id: string, el: HTMLElement) => {
        const { ownerDocument: page } = el;
        if (!el.contains(page.activeElement)) return;
        queueMicrotask(() => {
          if (context.element("root")?.isConnected && page.activeElement === page.body)
            targetFor(id)?.focus();
        });
      },
      drag: (kind: Drag["kind"], event: PointerEvent, id: string, el: HTMLElement) => {
        if (!event.isPrimary) return;
        pressed = kind;
        move.pointerdown(event, id, el);
      },
      dragStyle: ({ moving }: DashboardPrimitiveState, id: string) => {
        if (!drag || !moving?.keys.includes(id)) return undefined;
        const { dx, dy } = moving;
        if (drag.kind === "move") return `translate:${dx}px ${dy}px`;
        const { tile, column, row, gap } = drag;
        const columns = options().columns;
        const { minWidth, minHeight, maxWidth, maxHeight } = tileLimits(tile, columns);
        const size = (cells: number, by: number, cell: number, least: number, most: number) =>
          Math.min(most * cell, Math.max(least * cell, cells * cell + by)) - gap;
        const width = size(
          tile.width,
          drag.isRtl ? -dx : dx,
          column,
          minWidth,
          Math.min(maxWidth, columns - tile.x),
        );
        const height = size(tile.height, dy, row, minHeight, maxHeight);
        return `${drag.isStacked ? "" : `inline-size:${width}px;`}block-size:${height}px`;
      },
      dragKind: ({ moving }: DashboardPrimitiveState, id?: string) =>
        moving && (id === undefined || moving.keys.includes(id)) ? drag?.kind : undefined,
    };
  },
  slots: (slot) => ({
    root: slot({
      selects: selects(omitted("moving")),
      live: live((state, { api }) => ({ "data-dragging": api.dragKind(state) })),
    }),
    grid: slot({
      selects: selects(omitted("grid", "preview")),
      attrs: (state) => ({ style: state.grid }),
      live: live((state) => ({ style: (state.preview ?? state).grid })),
    }),
    landing: slot({
      selects: selects(omitted("preview")),
      attrs: () => ({ "aria-hidden": "true", style: "display:none" }),
      live: live(({ preview }) => ({
        style: preview ? `display:block;${preview.landing}` : "display:none",
      })),
    }),
    tile: slot<Keyed>({
      props: keyed,
      selects: selects({
        ...unread,
        styles: ({ key }) => [key],
        moving: movingTile,
        preview: previewedTiles,
      }),
      attrs: (state, { key }) => ({ style: state.styles[key] }),
      live: live((state, { api, key }) => {
        const kind = api.dragKind(state, key);
        const place = (!kind && state.preview?.styles[key]) || state.styles[key];
        return {
          "data-dragging": kind,
          style: [place, api.dragStyle(state, key)].filter(Boolean).join(";"),
        };
      }),
      bind:
        (el, { api, key }) =>
        () =>
          api.keepFocus(key, el),
    }),
    header: slot<Keyed>({
      props: keyed,
      selects: selects(unread),
      on: {
        pointerdown: (event, { el, api, key }) => {
          const on = event.target instanceof Element ? event.target : undefined;
          if (on?.closest("button")) return;
          if (event.pointerType === "touch" && !on?.closest("[data-grip]")) return;
          api.drag("move", event, key, el!);
        },
      },
    }),
    corner: slot<Keyed>({
      props: keyed,
      selects: selects(unread),
      attrs: () => ({ "aria-hidden": "true" }),
      on: { pointerdown: (event, { el, api, key }) => api.drag("resize", event, key, el!) },
    }),
    menu: slot<Keyed>({
      props: keyed,
      selects: selects(unread),
      on: {
        keydown: (event, { api, key }) => {
          const { altKey, ctrlKey, metaKey, shiftKey } = event;
          if (ctrlKey || metaKey) return;
          const arrow = arrows[event.key];
          if (arrow && altKey) {
            event.preventDefault();
            const [x, y] = arrow;
            if (shiftKey) api.stepSize(key, api.across(x), y, "resize-key", event);
            else api.step(key, x, y, "move-key", event);
          } else if (!altKey && (event.key === "Delete" || event.key === "Backspace")) {
            event.preventDefault();
            if (!event.repeat) api.remove({ tile: key }, event);
          }
        },
      },
    }),
    empty: slot({ selects: selects(unread), attrs: () => ({ tabindex: "-1" }) }),
  }),
  agent: { actions: ["move", "resize", "remove"] },
});
