import {
  announce,
  createChange,
  createConnect,
  createLasso,
  createMove,
  createRovingFocus,
  createSelection,
  createViewport,
  definePrimitive,
  live,
  selects,
  spatialMove,
  type ChangeDetails,
  type ConnectDraft,
  type LassoDraft,
  type MoveDraft,
  type MovePoint,
  type Viewport,
} from "@ui-sdk/core";
import {
  addEdits,
  boxAround,
  boxOf,
  changedPart,
  createFlowHistory,
  editFlow,
  expectedLayout,
  flowKindOf,
  flowLinkEnds,
  flowStep,
  linkMiddle,
  linkPath,
  linkProblem,
  linkTargets,
  portKeyOf,
  portOfKey,
  readableStart,
  sameValue,
  type AddRequest,
  type Flow,
  type FlowChange,
  type FlowConnection,
  type FlowEdit,
  type FlowEditResult,
  type FlowKind,
  type FlowLink,
  type FlowNode,
  type FlowPoint,
  type FlowRules,
  type NodeLayout,
} from "../canvas/index.ts";
import { createPendingEdits } from "../../pending-edits.ts";

export type FlowView = Viewport;

export type FlowAnnouncement =
  | { type: "moved" | "removed" | "selected"; count: number; label: string }
  | { type: "added"; label: string }
  | { type: "connecting" | "cancelled"; from: string }
  | { type: "target" | "connected"; from: string; to: string }
  | { type: "disconnected"; from: string; to: string }
  | { type: "undone" | "redone" }
  | { type: "zoom"; zoom: number };

export interface FlowEditDetails extends ChangeDetails {
  change: FlowChange<never>;
}

export interface LooseEnd extends FlowPoint {
  node: string;
  output: string;
  event: PointerEvent;
}

export interface FlowPrimitiveOptions {
  flow: Flow<never>;
  rules: FlowRules;
  readOnly?: boolean | undefined;
  onFlowChange?: (flow: Flow<never>, details: FlowEditDetails) => void;
  selection?: readonly string[] | undefined;
  defaultSelection?: readonly string[] | undefined;
  onSelectionChange?: (selection: string[], details: ChangeDetails) => void;
  view?: FlowView | undefined;
  defaultView?: FlowView | undefined;
  onViewChange?: (view: FlowView, details: ChangeDetails) => void;
  createNode?: ((node: FlowNode) => FlowNode) | undefined;
  onLooseEnd?: (end: LooseEnd) => void;
  message: (announcement: FlowAnnouncement) => string;
}

export interface FlowPrimitiveState {
  places: Record<string, MovePoint>;
  layouts: Record<string, NodeLayout>;
  flow: Flow;
  selection: string[];
  view: FlowView;
  moving: MoveDraft | null;
  connecting: ConnectDraft | null;
  lasso: LassoDraft | null;
  focused: string | null;
  undoable: boolean;
  redoable: boolean;
  zoom: number;
}

interface Keyed {
  value: string;
}

interface LinkProps extends Keyed {
  link: FlowLink;
}

const keyed = { value: "string" } as const;

const roomForTools = { top: 32, right: 32, bottom: 72, left: 32 };

const leastReadableZoom = 0.75;

const roomIn = (size: number, start: keyof typeof roomForTools, end: keyof typeof roomForTools) =>
  (size - roomForTools[start] - roomForTools[end]) / leastReadableZoom;

const placesOf = ({ nodes }: Flow): Record<string, MovePoint> =>
  Object.fromEntries(nodes.map((node) => [node.id, node]));

const firstView = ({ nodes }: Flow): FlowView => {
  const { left, top } = boxAround(nodes.map((node) => boxOf(node, { width: 0, height: 0 }))) ?? {
    left: 0,
    top: 0,
  };
  return { x: roomForTools.left - left, y: roomForTools.top - top, zoom: 1 };
};

const nothing = () => [];

const unread = {
  flow: nothing,
  places: nothing,
  layouts: nothing,
  selection: nothing,
  view: nothing,
  moving: nothing,
  connecting: nothing,
  lasso: nothing,
  focused: nothing,
  undoable: nothing,
  redoable: nothing,
  zoom: nothing,
};

const omitted = (read: keyof typeof unread) => {
  const { [read]: _, ...others } = unread;
  return others;
};

const movingOf = <Part>(values: (part: Part) => readonly string[]) => ({
  values,
  moved: (previous: MoveDraft | null, next: MoveDraft | null, notify: (name: string) => void) => {
    for (const key of new Set([...(previous?.keys ?? []), ...(next?.keys ?? [])])) notify(key);
  },
});

const linkedNodes = ({ props }: { props: LinkProps }) => [props.link.from, props.link.to];

const connectingPorts = {
  values: ({ key }: { key: string }) => [key],
  moved: (
    previous: ConnectDraft | null,
    next: ConnectDraft | null,
    notify: (name: string) => void,
  ) => {
    if (previous?.from !== next?.from) return true;
    if (previous?.to === next?.to) return false;
    for (const key of [previous?.to, next?.to]) if (key) notify(key);
    return false;
  },
};

const connection = (one: string, other: string): FlowConnection | undefined => {
  const [a, b] = [portOfKey(one), portOfKey(other)];
  if (a.side === b.side) return undefined;
  const [from, to] = a.side === "output" ? [a, b] : [b, a];
  return { from: from.node, output: from.port, to: to.node, input: to.port };
};

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches("input, textarea, select"));

const isOwnControl = (target: EventTarget | null, node: Element | undefined) => {
  const control =
    target instanceof Element && target.closest("a, button, input, select, textarea, label");
  return Boolean(control) && control !== node?.querySelector("[data-slot$='handle']");
};

export const canvasPrimitive = definePrimitive({
  name: "flow-canvas",
  options: {
    flow: "value",
    rules: "value",
    readOnly: "boolean",
    onFlowChange: "callback",
    selection: "value",
    defaultSelection: "value",
    onSelectionChange: "callback",
    view: "value",
    defaultView: "value",
    onViewChange: "callback",
    createNode: "value",
    onLooseEnd: "callback",
    message: "value",
  },
  controlled: ["flow", "selection", "view"],
  live: ["view", "moving", "connecting", "lasso"],
  state: (options: FlowPrimitiveOptions): FlowPrimitiveState => {
    const view = options.view ?? options.defaultView ?? firstView(options.flow);
    return {
      flow: options.flow,
      places: placesOf(options.flow),
      layouts: {},
      selection: [...(options.selection ?? options.defaultSelection ?? [])],
      view,
      moving: null,
      connecting: null,
      lasso: null,
      focused: null,
      undoable: false,
      redoable: false,
      zoom: view.zoom,
    };
  },
  sync: (options) => ({
    flow: options.flow,
    places: placesOf(options.flow),
    ...(options.selection && { selection: [...options.selection] }),
    ...(options.view && { view: options.view, zoom: options.view.zoom }),
  }),
  api: (context) => {
    const change = createChange(context);
    const { store, options } = context;
    const rules = () => options().rules;
    const canEdit = () => !options().readOnly;
    const say = (announcement: FlowAnnouncement) =>
      announce(options().message(announcement), { priority: "assertive" });

    const pending = createPendingEdits((): Flow => options().flow);
    const flowNow = pending.value;
    context.onDestroy(store.subscribe(() => void flowNow()));
    const nodeOf = (id: string) => flowNow().nodes.find((node) => node.id === id);
    const labelOf = (id: string) => nodeOf(id)?.label ?? id;
    const portLabel = (key: string) => {
      const { side, node, port } = portOfKey(key);
      const kind = flowKindOf(rules(), flowNow(), node);
      const ports = (side === "output" ? kind?.outputs : kind?.inputs) ?? [];
      const label = ports.find(({ id }) => id === port)?.label;
      return ports.length > 1 && label ? `${labelOf(node)}, ${label}` : labelOf(node);
    };
    const layoutOf = (node: FlowNode): NodeLayout =>
      store.get().layouts[node.id] ??
      expectedLayout(
        node.id,
        rules().kinds.find(({ id }) => id === node.kind),
      );

    const history = createFlowHistory<FlowNode>(rules);
    const showHistory = () =>
      store.set({ undoable: history.has("undo"), redoable: history.has("redo") });

    let isPlaced = false;
    const write = (
      next: Flow,
      made: FlowChange,
      replay: (flow: Flow) => FlowEditResult,
      reason: string,
      event?: Event,
    ) => {
      const accepted = change("flow", next, {
        reason: reason as never,
        event,
        change: made,
      });
      if (accepted) {
        pending.add(next, {
          replay: (flow) => {
            const result = replay(flow);
            return "problem" in result ? undefined : result.flow;
          },
          part: (flow) => changedPart(flow, made),
        });
        isPlaced = true;
      }
      return accepted;
    };

    const edit = (
      edits: FlowEdit | readonly FlowEdit[],
      reason: string,
      event?: Event,
      series?: string,
    ) => {
      if (!canEdit()) return false;
      const before = flowNow();
      const make = (flow: Flow) => editFlow(flow, rules(), edits);
      const result = make(before);
      if ("problem" in result || !write(result.flow, result.change, make, reason, event))
        return false;
      history.record(before, result.flow, result.change, series);
      showHistory();
      return true;
    };

    const travel = (way: "undo" | "redo", event?: Event) => {
      if (!canEdit()) return false;
      const reason = event?.type === "click" ? `${way}-press` : way;
      const done = history.step(way, flowNow(), (next, made, replay) =>
        write(next, made, replay, reason, event),
      );
      showHistory();
      if (done) say({ type: way === "undo" ? "undone" : "redone" });
      return done;
    };

    const viewport = createViewport<FlowPrimitiveState>(context, {
      key: "view",
      surface: () => context.element("surface"),
      set: (view, details) => {
        const accepted = change("view", view, details as never);
        if (accepted && view.zoom !== store.get().zoom) store.set({ zoom: view.zoom });
        return accepted;
      },
      minZoom: () => 0.2,
      maxZoom: () => 2,
      message: (zoom) => options().message({ type: "zoom", zoom }),
    });

    const selection = createSelection(context, {
      key: "selection",
      set: (value, details) => change("selection", value, details as never),
      order: () => flowNow().nodes.map(({ id }) => id),
      multiple: () => true,
    });

    const group = (key: string) => {
      const { selection: selected } = store.get();
      if (!selected.includes(key)) return [key];
      return selected.filter((id) => nodeOf(id));
    };

    const move = createMove<FlowPrimitiveState>(context, {
      key: "places",
      draft: "moving",
      set: (places, details) => {
        const now = store.get().places;
        const moved = (id: string, dx: number, dy: number) => {
          const { x, y } = nodeOf(id) ?? now[id]!;
          return { id, x: x + dx, y: y + dy };
        };
        const nodes = Object.entries(places).flatMap(([id, place]) =>
          place === now[id] ? [] : [moved(id, place.x - now[id]!.x, place.y - now[id]!.y)],
        );
        const series =
          details.reason === "drag" ? undefined : `move ${nodes.map(({ id }) => id).join(" ")}`;
        return edit({ type: "move", nodes }, details.reason, details.event, series);
      },
      group,
      step: () => flowStep,
      largeStep: () => 5 * flowStep,
      scale: () => store.get().view.zoom,
      disabled: () => !canEdit(),
      label: labelOf,
      message: ({ keys, label }) => options().message({ type: "moved", count: keys.length, label }),
    });

    let known: { flow: Flow; rules: FlowRules; from: string; fits: Map<string, boolean> };
    const canConnect = (from: string, to: string) => {
      const flow = flowNow();
      if (known?.flow !== flow || known.from !== from || !sameValue(known.rules, rules()))
        known = { flow, rules: rules(), from, fits: new Map() };
      const { fits } = known;
      if (!fits.has(to)) {
        const link = connection(from, to);
        fits.set(to, link !== undefined && !linkProblem(flow, rules(), link));
      }
      return fits.get(to)!;
    };

    const connect = createConnect<FlowPrimitiveState>(context, {
      slot: "port",
      draft: "connecting",
      canConnect,
      point: (x, y) => viewport.toCanvas(x, y),
      connect: (from, to, { reason, event }) =>
        edit({ type: "connect", link: connection(from, to)! }, reason, event),
      label: portLabel,
      message: ({ type, ...ends }, label) =>
        options().message({
          type: (
            {
              start: "connecting",
              target: "target",
              connect: "connected",
              cancel: "cancelled",
            } as const
          )[type],
          from: label(ends.from),
          to: "to" in ends ? label(ends.to) : "",
        }),
    });

    const lasso = createLasso<FlowPrimitiveState>(context, {
      slot: "node",
      draft: "lasso",
      selected: () => store.get().selection,
      set: (keys, details) => change("selection", keys, details as never),
      message: (count) => options().message({ type: "selected", count, label: "" }),
    });

    const roving = createRovingFocus<FlowPrimitiveState, Keyed>(context, {
      slot: "handle",
      key: "focused",
      move: spatialMove({
        rect: (el) => (el.closest("[data-node]") ?? el).getBoundingClientRect(),
      }),
    });

    let wanted: string | undefined;
    let arriving: string | undefined;
    let successor: string | undefined;
    const elementToFocus = (id: string | undefined) =>
      (id === undefined ? context.element("first") : context.element("handle", id)) ?? null;
    const nearestTo = ({ x, y }: FlowPoint) =>
      flowNow()
        .nodes.map((node) => ({ id: node.id, away: Math.hypot(node.x - x, node.y - y) }))
        .toSorted((a, b) => a.away - b.away)[0]?.id;
    const keepFocus = (id: string, el: HTMLElement) => {
      const { ownerDocument: page } = el;
      if (!el.contains(page.activeElement)) return;
      const { m41: x, m42: y } = new DOMMatrixReadOnly(el.style.transform);
      queueMicrotask(() => {
        if (!context.element("root")?.isConnected || page.activeElement !== page.body) return;
        const next = successor !== undefined && nodeOf(successor) ? successor : undefined;
        elementToFocus(nodeOf(id) ? id : (next ?? nearestTo({ x, y })))?.focus();
      });
    };

    const nearest = (gone: ReadonlySet<string>) => {
      const { nodes, links } = flowNow();
      const link = links.find(({ from, to }) => gone.has(to) && !gone.has(from));
      return link?.from ?? nodes.find(({ id }) => !gone.has(id))?.id;
    };

    const removeNodes = (ids: readonly string[], event?: Event) => {
      successor = nearest(new Set(ids));
      const label = labelOf(ids[0] ?? "");
      arriving = successor;
      if (!edit({ type: "remove", nodes: ids }, "remove", event)) return false;
      const left = store.get().selection.filter((id) => !ids.includes(id));
      if (left.length !== store.get().selection.length)
        change("selection", left, { reason: "remove" as never, event });
      say({ type: "removed", count: ids.length, label });
      return true;
    };

    const removeLink = (id: string, event?: Event) => {
      const link = flowNow().links.find((entry) => entry.id === id);
      if (!link || !edit({ type: "remove", links: [id] }, "disconnect", event)) return false;
      say({ type: "disconnected", from: labelOf(link.from), to: labelOf(link.to) });
      return true;
    };

    const plan = (
      request: AddRequest,
      create: (node: FlowNode) => FlowNode = (node) => options().createNode?.(node) ?? node,
    ) =>
      addEdits<FlowNode>(flowNow(), rules(), request, {
        layoutOf,
        middle: () => {
          const { left, top, right, bottom } = viewport.visible();
          return { x: (left + right) / 2, y: (top + bottom) / 2 };
        },
        create,
      });

    const add = (request: AddRequest, event?: Event) => {
      const planned = plan(request);
      if ("problem" in planned) return false;
      const { id, edits } = planned;
      if (!edit(edits, "add", event)) return false;
      if (event) {
        wanted = id;
        arriving = id;
        selection.choose(id, { reason: "add" as never, event });
      }
      say({ type: "added", label: labelOf(id) });
      return true;
    };

    const contentBox = () => boxAround(flowNow().nodes.map((node) => boxOf(node, layoutOf(node))));

    const fitAtFirst = () => {
      isPlaced = true;
      const { view, defaultView } = options();
      const box = contentBox();
      const [first] = flowNow().nodes;
      if (view || defaultView || !box || !first) return;
      const shown = viewport.visible();
      if (
        box.left < shown.left ||
        box.top < shown.top ||
        box.right > shown.right ||
        box.bottom > shown.bottom
      )
        viewport.fit(
          readableStart(box, boxOf(first, layoutOf(first)), {
            width: roomIn(shown.right - shown.left, "left", "right"),
            height: roomIn(shown.bottom - shown.top, "top", "bottom"),
          }),
          { padding: roomForTools, maxZoom: 1 },
        );
    };

    const measure = (elements: readonly HTMLElement[]) => {
      const layouts = { ...store.get().layouts };
      let isNew = false;
      for (const el of elements) {
        const id = el.dataset["node"]!;
        if (!el.isConnected || el.offsetWidth === 0) continue;
        const ports: Record<string, FlowPoint> = {};
        for (const port of el.querySelectorAll<HTMLElement>("[data-port]")) {
          let x = port.offsetWidth / 2;
          let y = port.offsetHeight / 2;
          for (
            let at: HTMLElement | null = port;
            at && at !== el;
            at = at.offsetParent as HTMLElement | null
          ) {
            x += at.offsetLeft + at.clientLeft;
            y += at.offsetTop + at.clientTop;
          }
          ports[port.dataset["port"]!] = { x: x + el.clientLeft, y: y + el.clientTop };
        }
        const next = { width: el.offsetWidth, height: el.offsetHeight, ports };
        if (JSON.stringify(next) === JSON.stringify(layouts[id])) continue;
        layouts[id] = next;
        isNew = true;
      }
      if (!isNew) return;
      store.set({ layouts });
      if (!isPlaced) fitAtFirst();
    };
    const observer =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver((entries) =>
            measure(entries.map(({ target }) => target as HTMLElement)),
          );
    context.onDestroy(() => observer?.disconnect());

    const portPoint = (state: FlowPrimitiveState, node: string, port: string): FlowPoint => {
      const place = state.places[node] ?? { x: 0, y: 0 };
      const layout = state.layouts[node];
      const own = layout?.ports[port] ??
        expectedLayout(node, flowKindOf(rules(), state.flow, node)).ports[port] ?? { x: 0, y: 0 };
      const { moving } = state;
      const away = moving?.keys.includes(node) ? moving : { dx: 0, dy: 0 };
      return { x: place.x + own.x + away.dx, y: place.y + own.y + away.dy };
    };

    const endsOf = (state: FlowPrimitiveState, link: FlowLink) => {
      const ends = flowLinkEnds(state.flow, rules(), link);
      return (
        ends && {
          from: portPoint(state, link.from, portKeyOf(link.from, "output", ends.output.id)),
          to: portPoint(state, link.to, portKeyOf(link.to, "input", ends.input.id)),
        }
      );
    };

    const startFrom = (node: string, output?: string) => {
      if (!canEdit()) return false;
      const outputs = flowKindOf(rules(), flowNow(), node)?.outputs ?? [];
      const port = outputs.find(
        ({ id }) =>
          (output === undefined || id === output) &&
          linkTargets(flowNow(), rules(), node, id).length > 0,
      );
      return port !== undefined && connect.start(portKeyOf(node, "output", port.id));
    };

    return {
      options,
      viewport,
      selection,
      move: Object.assign(
        ({ node, x, y }: { node: string; x: number; y: number }) =>
          edit({ type: "move", nodes: [{ id: node, x, y }] }, "imperative"),
        { items: move },
      ),
      connecting: connect,
      lasso,
      roving,
      canEdit,
      add,
      kindsFor: (target: Omit<AddRequest, "kind">): FlowKind[] =>
        rules().kinds.filter(({ id }) => {
          const planned = plan({ ...target, kind: id }, (node) => node);
          return (
            !("problem" in planned) && !("problem" in editFlow(flowNow(), rules(), planned.edits))
          );
        }),
      targetsFrom: (node: string, output: string) => linkTargets(flowNow(), rules(), node, output),
      connect: (link: FlowConnection, event?: Event) =>
        edit({ type: "connect", link }, "connect", event),
      disconnect: ({ link }: { link: string }, event?: Event) => removeLink(link, event),
      remove: ({ node }: { node: string }, event?: Event) => removeNodes([node], event),
      removeNodes,
      moveBy: (node: string, dx: number, dy: number, event?: Event) =>
        move.moveBy(group(node), dx, dy, {
          reason: "imperative",
          ...(event && { event }),
        }),
      clearSelection: (event: Event) => {
        if (store.get().selection.length > 0)
          change("selection", [], { reason: "clear-press" as never, event });
      },
      startFrom,
      undo: (event?: Event) => travel("undo", event),
      redo: (event?: Event) => travel("redo", event),
      group,
      keepFocus,
      focusAfterMenu: () => elementToFocus(arriving),
      stopConnecting: () => {
        const draft = store.get().connecting;
        connect.cancel();
        if (draft) elementToFocus(portOfKey(draft.from).node)?.focus();
      },
      takesFocus: (id: string) => {
        if (wanted !== id) return false;
        wanted = undefined;
        return true;
      },
      fit: (event?: Event) => {
        const box = contentBox();
        return box
          ? viewport.fit(
              box,
              { padding: roomForTools },
              { reason: "imperative", ...(event && { event }) },
            )
          : false;
      },
      observe: (el: HTMLElement) => {
        observer?.observe(el);
        return () => observer?.unobserve(el);
      },
      endsOf,
      pathOf: (state: FlowPrimitiveState, link: FlowLink) => {
        const ends = endsOf(state, link);
        return ends && linkPath(ends.from, ends.to);
      },
      middleOf: (state: FlowPrimitiveState, link: FlowLink) => {
        const ends = endsOf(state, link);
        if (!ends) return { x: undefined, y: undefined };
        const { x, y } = linkMiddle(ends.from, ends.to);
        return { x: String(x), y: String(y) };
      },
      loosePath: (state: FlowPrimitiveState) => {
        const draft = state.connecting;
        if (!draft) return "";
        const from = portOfKey(draft.from);
        const start = portPoint(state, from.node, draft.from);
        const end = draft.to ? portPoint(state, portOfKey(draft.to).node, draft.to) : draft;
        return from.side === "output" ? linkPath(start, end) : linkPath(end, start);
      },
      landOn: (node: string, event: Event) => {
        const draft = store.get().connecting;
        if (!draft) return false;
        const { side } = portOfKey(draft.from);
        const kind = flowKindOf(rules(), flowNow(), node);
        const port = ((side === "output" ? kind?.inputs : kind?.outputs) ?? [])
          .map(({ id }) => portKeyOf(node, side === "output" ? "input" : "output", id))
          .find((key) => canConnect(draft.from, key));
        if (port === undefined) return false;
        connect.target(port);
        return connect.commit({ reason: "connect-key", event });
      },
      watchLooseEnd: (event: PointerEvent, el: HTMLElement) => {
        const view = el.ownerDocument.defaultView!;
        view.addEventListener(
          "pointerup",
          (up) => {
            const draft = store.get().connecting;
            const isFar = Math.hypot(up.clientX - event.clientX, up.clientY - event.clientY) > 28;
            if (!draft || draft.to || draft.keyboard || !isFar) return;
            const { side, node, port } = portOfKey(draft.from);
            const over = el.ownerDocument.elementFromPoint(up.clientX, up.clientY);
            const surface = context.element("surface");
            if (side === "input" || !surface?.contains(over) || over?.closest("[data-node]"))
              return;
            options().onLooseEnd?.({
              node,
              output: port,
              ...viewport.toCanvas(up.clientX, up.clientY),
              event: up,
            });
          },
          { capture: true, once: true },
        );
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      selects: selects(unread),
      on: {
        keydown: (event, { api }) => {
          if (isTyping(event.target)) return;
          const key = event.key.toLowerCase();
          if ((event.ctrlKey || event.metaKey) && !event.altKey && (key === "z" || key === "y")) {
            event.preventDefault();
            if (key === "y" || event.shiftKey) api.redo(event);
            else api.undo(event);
            return;
          }
          api.viewport.keydown(event);
        },
      },
    }),
    surface: slot({
      selects: selects(omitted("view")),
      live: live((state) => {
        const { x, y, zoom } = state.view;
        let step = flowStep * zoom;
        while (step < 12) step *= 2;
        return { style: `background-position:${x}px ${y}px;background-size:${step}px ${step}px` };
      }),
      on: {
        wheel: (event, { api }) => api.viewport.wheel(event),
        pointerdown: (event, { el, api }) => {
          if (event.target instanceof Element && event.target.closest("[data-node], [data-link]"))
            return;
          if (event.shiftKey) api.lasso.pointerdown(event, el!);
          else api.viewport.pointerdown(event);
        },
        click: (event, { api }) => {
          if (event.target instanceof Element && event.target.closest("[data-node], [data-link]"))
            return;
          if (api.connecting.active()) api.connecting.cancel();
          else if (!event.shiftKey) api.clearSelection(event);
        },
      },
      bind: (el, { api }) => {
        return api.viewport.bindPan(el);
      },
    }),
    pane: slot({ bind: (el, { api }) => api.viewport.bindFindable(el) }),
    world: slot({ live: live((state, { api }) => ({ style: api.viewport.style(state) })) }),
    lasso: slot({
      attrs: () => ({ "aria-hidden": "true" }),
      live: live((state, { api }) => ({ style: api.lasso.style(state) })),
    }),
    loose: slot({ live: live((state, { api }) => ({ d: api.loosePath(state) })) }),
    link: slot<LinkProps>({
      props: { value: "string", link: "value" },
      selects: selects({
        ...unread,
        places: linkedNodes,
        layouts: linkedNodes,
        moving: movingOf(linkedNodes),
      }),
      attrs: (state, { api, props }) => ({ d: api.pathOf({ ...state, moving: null }, props.link) }),
      live: live((state, { api, props }) => ({ d: api.pathOf(state, props.link) })),
    }),
    "link-label": slot<LinkProps>({
      props: { value: "string", link: "value" },
      selects: selects({
        ...unread,
        places: linkedNodes,
        layouts: linkedNodes,
        moving: movingOf(linkedNodes),
      }),
      attrs: (state, { api, props }) => api.middleOf({ ...state, moving: null }, props.link),
      live: live((state, { api, props }) => api.middleOf(state, props.link)),
    }),
    node: slot<Keyed>({
      props: keyed,
      selects: selects({
        ...omitted("lasso"),
        places: ({ key }) => [key],
        selection: ({ key }) => [key],
        moving: movingOf(({ key }: { key: string }) => [key]),
      }),
      attrs: (state, { key }) => ({
        "data-selected": state.selection.includes(key) ? "" : undefined,
        style: `transform:translate(${state.places[key]?.x ?? 0}px,${state.places[key]?.y ?? 0}px)`,
      }),
      live: live((state, { api, key }) => ({
        "data-dragging": api.move.items.dragging(state, key) ? "" : undefined,
        "data-touched": api.lasso.touches(state, key) ? "" : undefined,
        style: api.move.items.style(state, key),
      })),
      on: {
        pointerdown: (event, { el, api, key, store }) => {
          if (event.button !== 0 || isOwnControl(event.target, el)) return;
          if (store.get().connecting?.keyboard) return;
          const isAdding = event.shiftKey || event.ctrlKey || event.metaKey;
          if (!isAdding && !store.get().selection.includes(key))
            api.selection.choose(key, { reason: "item-press" as never, event });
          api.move.items.pointerdown(event, key, el!);
        },
        click: (event, { el, api, key, store }) => {
          if (isOwnControl(event.target, el)) return;
          if (store.get().connecting) {
            api.landOn(key, event);
            return;
          }
          const why = { reason: "item-press" as never, event };
          if (event.shiftKey || event.ctrlKey || event.metaKey) api.selection.toggle(key, why);
          else api.selection.choose(key, why);
        },
      },
      bind: (el, { api, key }) => {
        const stop = api.observe(el);
        return () => {
          stop();
          api.keepFocus(key, el);
        };
      },
    }),
    handle: slot<Keyed>({
      props: keyed,
      selects: selects({
        ...unread,
        selection: ({ key }) => [key],
        focused: ({ key }) => [key, null],
      }),
      attrs: (state, part) => ({
        tabindex: part.api.roving.tabIndex(state, part),
        "aria-pressed": String(state.selection.includes(part.key)),
      }),
      on: {
        keydown: (event, { el, api, key }) => {
          if (api.connecting.keydown(event)) {
            event.stopPropagation();
            return;
          }
          const isPlain = !event.ctrlKey && !event.metaKey && !event.altKey;
          if (event.key === "Delete" || event.key === "Backspace") {
            event.preventDefault();
            if (!event.repeat) api.removeNodes(api.group(key), event);
          } else if (event.key.toLowerCase() === "c" && isPlain && !event.shiftKey) {
            event.preventDefault();
            api.startFrom(key);
          } else if (event.key.toLowerCase() === "a" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            api.selection.toggleAll({ reason: "select-all" as never, event });
          } else if (!api.move.items.keydown(event, key)) api.roving.keydown(event, el!);
        },
      },
      bind: (el, part) => {
        const stop = part.api.roving.bind(el, part);
        if (part.api.takesFocus(part.key)) queueMicrotask(() => el.focus());
        return stop;
      },
    }),
    menu: slot<Keyed>({
      props: keyed,
      selects: selects({ ...unread, focused: ({ key }) => [key, null] }),
      attrs: (state, part) => ({ tabindex: part.api.roving.tabIndex(state, part) }),
    }),
    port: slot<Keyed>({
      props: keyed,
      selects: selects({ ...unread, connecting: connectingPorts }),
      live: live((state, { api, key }) => ({
        "data-connect": api.connecting.role(state, key),
      })),
      on: {
        pointerdown: (event, { el, api, key }) => {
          if (!api.canEdit() || event.button !== 0) return;
          event.stopPropagation();
          if (api.connecting.active()) return;
          api.watchLooseEnd(event, el!);
          api.connecting.pointerdown(event, key, el!);
        },
        click: (event, { api, key }) => {
          if (!api.canEdit()) return;
          event.stopPropagation();
          if (!api.connecting.active()) api.connecting.start(key);
          else if (api.connecting.target(key))
            api.connecting.commit({ reason: "connect-key", event });
          else api.connecting.cancel();
        },
      },
    }),
    first: slot({ selects: selects(unread) }),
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
  agent: { actions: ["add", "connect", "disconnect", "move", "remove"] },
});
