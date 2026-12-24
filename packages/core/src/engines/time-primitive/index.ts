import {
  announce,
  bindDrag,
  createAutoScroll,
  createRovingFocus,
  definePrimitive,
  dragThreshold,
  isRTL,
  settleDraft,
} from "@ui-sdk/core";
import { createChange, type ChangeDetails, type ChangeSource } from "../../change.ts";

export * from "./arrange-resources.ts";
export * from "./arrange.ts";
export * from "./draw-guard.ts";
export * from "./kept-focus.ts";
export * from "./plan-resources.ts";
export * from "./plan-schedule.ts";
export * from "./span-plan.ts";
export { announce, keepFocus } from "@ui-sdk/core";

export interface SpanLayer {
  axis: "x" | "y";
  tracks: readonly string[];
  length: number;
  step: number;
  wraps?: boolean;
}

export interface SpanShift {
  across: number;
  start: number;
  end: number;
}

export interface MovingSpan {
  id: string;
  layer: string;
  shift: SpanShift;
  by: "pointer" | "key";
  dropped: boolean;
}

export interface DrawnSpan {
  layer: string;
  track: string;
  start: number;
  end: number;
}

export interface TimePrimitiveOptions {
  layers: Readonly<Record<string, SpanLayer>>;
  layerOf: (id: string) => string | undefined;
  fit: (
    id: string,
    shift: SpanShift,
    from: SpanShift,
    by: MovingSpan["by"],
  ) => SpanShift | undefined;
  shift: (id: string, shift: SpanShift, details: ChangeDetails) => boolean | "asks";
  draw?: ((drawn: DrawnSpan, details: ChangeDetails) => void) | undefined;
  beside?: ((id: string, key: string) => string | undefined) | undefined;
  message: (type: "grab" | "move" | "drop" | "cancel", id: string, shift: SpanShift) => string;
  landed?: (() => string | undefined) | undefined;
  settled: unknown;
}

export interface TimeState {
  moving: MovingSpan | null;
  drawn: DrawnSpan | null;
  settled: unknown;
  focused: string | null;
}

interface Keyed {
  value: string;
}

const keyed = { value: "string" } as const;

const spaceUsed = new WeakMap<Element, boolean>();

const still: SpanShift = { across: 0, start: 0, end: 0 };

const same = (one: SpanShift, other: SpanShift) =>
  one.across === other.across && one.start === other.start && one.end === other.end;

const mirrored: Readonly<Record<string, string>> = {
  ArrowLeft: "ArrowRight",
  ArrowRight: "ArrowLeft",
};

const sourceOf = ({ pointerType }: PointerEvent): ChangeSource =>
  pointerType === "touch" || pointerType === "pen" ? pointerType : "mouse";

export const trackKey = (layer: string, track: string) => `${layer} ${track}`;

export const timePrimitive = definePrimitive({
  name: "time-spans",
  options: {
    layers: "value",
    layerOf: "value",
    fit: "value",
    shift: "value",
    draw: "value",
    beside: "value",
    message: "value",
    landed: "value",
    settled: "value",
  },
  controlled: ["settled"],
  state: (options: TimePrimitiveOptions): TimeState => ({
    moving: null,
    drawn: null,
    settled: options.settled,
    focused: null,
  }),
  sync: (options) => ({ settled: options.settled }),
  api: (context) => {
    const { store } = context;
    const elements = new Map<string, HTMLElement>();
    const tracks = new Map<string, HTMLElement>();
    let stopDrag: (() => void) | undefined;
    let stopWaiting: (() => void) | undefined;
    context.onDestroy(() => {
      stopDrag?.();
      stopWaiting?.();
    });

    const layerAt = (name: string) => context.options().layers[name]!;
    const say = (type: "grab" | "move" | "drop" | "cancel", id: string, shift: SpanShift) =>
      announce(context.options().message(type, id, shift), { priority: "assertive" });

    const pointIn = (name: string, x: number, y: number) => {
      const { axis, tracks: names, length } = layerAt(name);
      let best: { track: number; distance: number; along: number } | undefined;
      names.forEach((track, index) => {
        const el = tracks.get(trackKey(name, track));
        if (!el) return;
        const box = el.getBoundingClientRect();
        const [at, from, to] = axis === "y" ? [x, box.left, box.right] : [y, box.top, box.bottom];
        const distance = Math.max(from - at, at - to, 0);
        if (best && best.distance <= distance) return;
        const part = axis === "y" ? (y - box.top) / box.height : (x - box.left) / box.width;
        const along = Math.min(Math.max(axis === "x" && isRTL(el) ? 1 - part : part, 0), 1);
        best = { track: index, distance, along: along * length };
      });
      return best;
    };

    const commit = (moving: MovingSpan, details: ChangeDetails) => {
      const { id, shift } = moving;
      if (same(shift, still)) {
        store.set({ moving: null });
        say("cancel", id, still);
        return;
      }
      const dropped = context.options().message("drop", id, shift);
      const before = store.get().settled;
      let answer: boolean | "asks" | undefined;
      try {
        answer = context.options().shift(id, shift, details);
      } finally {
        if (answer === undefined) store.set({ moving: null });
      }
      if (answer !== true) {
        store.set({ moving: null });
        if (answer === false) say("cancel", id, still);
        return;
      }
      queueMicrotask(() =>
        announce(context.options().landed?.() ?? dropped, { priority: "assertive" }),
      );
      const waiting = { ...moving, dropped: true };
      stopWaiting?.();
      store.set({ moving: waiting });
      stopWaiting = settleDraft(
        store,
        () => store.get().settled,
        before,
        () => {
          if (store.get().moving === waiting) store.set({ moving: null });
        },
      );
    };

    const isBusy = () => store.get().moving?.dropped === false;
    const isSettling = (id: string) => {
      const { moving } = store.get();
      return moving !== null && moving.dropped && moving.id === id;
    };

    const hold = (id: string): boolean => {
      if (isSettling(id)) return true;
      const layer = context.options().layerOf(id);
      if (layer === undefined || isBusy() || !context.options().fit(id, still, still, "key"))
        return false;
      store.set({ moving: { id, layer, shift: still, by: "key", dropped: false } });
      say("grab", id, still);
      return true;
    };

    const shifted = ({ layer, shift }: MovingSpan, key: string, resize: boolean) => {
      const { axis, step } = layerAt(layer);
      const [back, forward, before, after] =
        axis === "x"
          ? ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]
          : ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
      const along = key === forward ? step : key === back ? -step : 0;
      const across = key === after ? 1 : key === before ? -1 : 0;
      if (resize) return { ...shift, end: shift.end + along };
      return { across: shift.across + across, start: shift.start + along, end: shift.end + along };
    };

    const roving = createRovingFocus<TimeState, Keyed>(context, {
      slot: "span",
      key: "focused",
      move: (event, { from, rtl }) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return undefined;
        const key = rtl ? (mirrored[event.key] ?? event.key) : event.key;
        return context.options().beside?.(from.key, key);
      },
    });

    const drag = (
      el: HTMLElement,
      down: PointerEvent,
      steps: {
        start?: () => boolean;
        move: (x: number, y: number) => void;
        end: (event: PointerEvent, canceled: boolean, dragged: boolean) => void;
      },
    ) => {
      let dragged = false;
      let point = { x: down.clientX, y: down.clientY };
      const scroller = createAutoScroll({
        ignore: () => (steps.start ? el : null),
        onScroll: () => steps.move(point.x, point.y),
      });
      const stop = bindDrag(el, down, {
        threshold: dragThreshold,
        cancelOnEscape: true,
        onStart: () => {
          if (steps.start?.() === false) {
            stopDrag = undefined;
            return false;
          }
          dragged = true;
          return true;
        },
        onMove: ({ x, y, event }) => {
          event.preventDefault();
          point = { x, y };
          scroller.update(x, y);
          steps.move(x, y);
        },
        onEnd: (event, canceled) => {
          scroller.stop();
          stopDrag = undefined;
          steps.end(event, canceled, dragged);
        },
      });
      stopDrag = () => {
        scroller.stop();
        stop();
      };
    };

    const pressable = (event: PointerEvent) =>
      event.button === 0 && event.isPrimary && event.pointerType !== "touch" && !stopDrag;

    return {
      roving,
      hold,
      release: () => {
        const { moving } = store.get();
        if (!moving || moving.by !== "key" || moving.dropped) return;
        store.set({ moving: null });
        say("cancel", moving.id, still);
      },
      cancel: () => {
        const { moving } = store.get();
        if (!moving || moving.dropped) return;
        stopDrag?.();
        stopDrag = undefined;
        store.set({ moving: null });
        say("cancel", moving.id, still);
      },
      bindSpan: (el: HTMLElement, id: string) => {
        elements.set(id, el);
        return () => {
          if (elements.get(id) === el) elements.delete(id);
        };
      },
      bindTrack: (el: HTMLElement, key: string) => {
        tracks.set(key, el);
        return () => {
          if (tracks.get(key) === el) tracks.delete(key);
        };
      },
      element: (id: string) => elements.get(id),
      pressSpan: (event: PointerEvent, el: HTMLElement, id: string) => {
        const layer = context.options().layerOf(id);
        if (
          layer === undefined ||
          !pressable(event) ||
          !context.options().fit(id, still, still, "pointer")
        )
          return;
        const edge =
          event.target instanceof Element
            ? event.target.closest<HTMLElement>("[data-span-edge]")?.dataset["spanEdge"]
            : undefined;
        let from: ReturnType<typeof pointIn>;
        const current = () => {
          const { moving } = store.get();
          return moving?.id === id && moving.by === "pointer" && !moving.dropped
            ? moving
            : undefined;
        };
        drag(el, event, {
          start: () => {
            from = pointIn(layer, event.clientX, event.clientY);
            if (!from || isBusy() || isSettling(id)) return false;
            store.set({ moving: { id, layer, shift: still, by: "pointer", dropped: false } });
            return true;
          },
          move: (x, y) => {
            const moving = current();
            const to = pointIn(layer, x, y);
            if (!moving || !to || !from) return;
            const { wraps, length, step } = layerAt(layer);
            const along = Math.round((to.along - from.along) / step) * step;
            const across = to.track - from.track;
            const by = along + (wraps ? across * length : 0);
            const shift =
              edge === "start"
                ? { across: 0, start: by, end: 0 }
                : edge === "end"
                  ? { across: 0, start: 0, end: by }
                  : { across, start: along, end: along };
            const fitted = context.options().fit(id, shift, moving.shift, "pointer");
            if (fitted && !same(fitted, moving.shift))
              store.set({ moving: { ...moving, shift: fitted } });
          },
          end: (up, canceled, dragged) => {
            const moving = current();
            if (!dragged || !moving) return;
            if (!canceled)
              return commit(moving, createChange("drag", { source: sourceOf(up), event: up }));
            store.set({ moving: null });
            say("cancel", id, still);
          },
        });
      },
      pressTrack: (event: PointerEvent, el: HTMLElement, key: string) => {
        const { draw, layers } = context.options();
        const name = Object.keys(layers).find((layer) =>
          layers[layer]!.tracks.some((entry) => trackKey(layer, entry) === key),
        );
        if (!draw || name === undefined || !pressable(event)) return;
        const { tracks: names, step, length } = layers[name]!;
        const at = pointIn(name, event.clientX, event.clientY);
        if (!at) return;
        const track = names.find((entry) => trackKey(name, entry) === key)!;
        const first = Math.min(Math.floor(at.along / step) * step, length - step);
        const pressed = { layer: name, track, start: first, end: first + step };
        event.preventDefault();
        drag(el, event, {
          move: (x, y) => {
            const to = pointIn(name, x, y);
            if (!to) return;
            if (to.track !== names.indexOf(track) && layers[name]!.axis === "x") return;
            const cell = Math.min(Math.floor(to.along / step) * step, length - step);
            store.set({
              drawn: {
                ...pressed,
                start: Math.min(first, cell),
                end: Math.max(first, cell) + step,
              },
            });
          },
          end: (up, canceled) => {
            const drawn = store.get().drawn ?? pressed;
            store.set({ drawn: null });
            if (!canceled)
              context
                .options()
                .draw?.(drawn, createChange("slot-press", { source: sourceOf(up), event: up }));
          },
        });
      },
      keydown: (event: KeyboardEvent, id: string, el: Element): boolean => {
        const { moving } = store.get();
        if (!moving || moving.id !== id || moving.by !== "key" || moving.dropped) return false;
        if (event.key === "Escape") {
          store.set({ moving: null });
          say("cancel", id, still);
        } else if (event.key === " " || event.key === "Enter")
          commit(moving, createChange("move-key", { source: "keyboard", event }));
        else if (event.key.startsWith("Arrow")) {
          const key = isRTL(el) ? (mirrored[event.key] ?? event.key) : event.key;
          const next = shifted(moving, key, event.shiftKey);
          const shift = same(next, moving.shift)
            ? undefined
            : context.options().fit(id, next, moving.shift, "key");
          if (shift) {
            store.set({ moving: { ...moving, shift } });
            say("move", id, shift);
          }
        } else return false;
        event.preventDefault();
        event.stopPropagation();
        return true;
      },
    };
  },
  slots: (slot) => ({
    track: slot<Keyed>({
      props: keyed,
      on: {
        pointerdown: (event, { el, api, key }) => api.pressTrack(event, el! as HTMLElement, key),
      },
      bind: (el, { api, key }) => api.bindTrack(el as HTMLElement, key),
    }),
    bar: slot<Keyed>({
      props: keyed,
      attrs: (state, { key }) => ({
        "data-moving": state.moving?.id === key && !state.moving.dropped ? "" : undefined,
      }),
      on: {
        pointerdown: (event, { el, api, key }) => api.pressSpan(event, el! as HTMLElement, key),
      },
      bind: (el, { api, key }) => api.bindSpan(el as HTMLElement, key),
    }),
    span: slot<Keyed>({
      props: keyed,
      attrs: (state, part) => ({
        tabindex: part.api.roving.tabIndex(state, part),
        "data-span-id": part.key,
        "data-moving": state.moving?.id === part.key && !state.moving.dropped ? "" : undefined,
      }),
      on: {
        pointerdown: (event, { el, api, key }) => api.pressSpan(event, el! as HTMLElement, key),
        focusin: (_event, { api, key }) => api.roving.remember(key),
        focusout: (_event, { api, key, store }) => {
          if (store.get().moving?.id === key) api.release();
        },
        keydown: (event, { el, api, key }) => {
          if (event.repeat && (event.key === " " || event.key === "Enter")) {
            event.preventDefault();
            return;
          }
          const held = api.keydown(event, key, el!);
          if (event.key === " ") spaceUsed.set(el!, held || api.hold(key));
          if (held) return;
          if (event.key === " ") {
            if (spaceUsed.get(el!)) event.preventDefault();
            return;
          }
          api.roving.keydown(event, el!);
        },
        keyup: (event, { el }) => {
          if (event.key !== " " || !spaceUsed.get(el!)) return;
          spaceUsed.delete(el!);
          event.preventDefault();
        },
      },
      bind: (el, part) => {
        const leave = part.api.roving.bind(el, part);
        const unbind = part.api.bindSpan(el as HTMLElement, part.key);
        return () => {
          leave();
          unbind();
        };
      },
    }),
  }),
});
