import {
  announce,
  createChange,
  createReorder,
  definePrimitive,
  keepFocus,
  selects,
  type ChangeDetails,
  type ReorderDraft,
  type ReorderMessage,
} from "@ui-sdk/core";
import { createPendingEdits } from "../../pending-edits.ts";
import type { ListMove, ListMoveRequest, MoveOrigin, MoveReason } from "../reorder/contract.ts";
import { moveItem } from "../reorder/list.ts";

export type ReorderAnnouncement =
  | ReorderMessage
  | (Omit<ReorderMessage, "type"> & { type: "unchanged" });

export interface ReorderOrderDetails extends ChangeDetails {
  move: ListMove;
}

export interface ReorderPrimitiveOptions {
  order: string[];
  readOnly?: boolean | undefined;
  preview?: boolean | undefined;
  onOrderChange?: (order: string[], details: ReorderOrderDetails) => void;
  itemLabel: (id: string) => string | undefined;
  message: (announcement: ReorderAnnouncement) => string;
}

export interface ReorderPrimitiveState {
  order: string[];
  moving: ReorderDraft | null;
}

interface Keyed {
  value: string;
}

const keyed = { value: "string" } as const;

const nothing = () => [];

const heldItem = (moving: ReorderDraft | null) => moving?.keys[0];

const heldItems = {
  values: ({ key }: { key: string }) => [key],
  moved: (
    before: ReorderDraft | null,
    after: ReorderDraft | null,
    notify: (key: string) => void,
  ) => {
    const [from, to] = [heldItem(before), heldItem(after)];
    if (from === to) return;
    if (from !== undefined) notify(from);
    if (to !== undefined) notify(to);
  },
};

const arrange = (order: readonly string[], request: ListMoveRequest) =>
  moveItem(
    order.map((id) => ({ id })),
    request,
  );

const steps: Record<string, -1 | 1> = { ArrowUp: -1, ArrowDown: 1 };

export const reorderPrimitive = definePrimitive({
  name: "reorder",
  options: {
    order: "value",
    readOnly: "boolean",
    preview: "boolean",
    onOrderChange: "callback",
    itemLabel: "value",
    message: "value",
  },
  controlled: ["order"],
  state: (options: ReorderPrimitiveOptions): ReorderPrimitiveState => ({
    order: options.order,
    moving: null,
  }),
  sync: (options) => ({ order: options.order }),
  api: (context) => {
    const { store, options } = context;
    const pending = createPendingEdits((): string[] => options().order);
    const orderNow = pending.value;
    context.onDestroy(store.subscribe(() => void orderNow()));
    const change = createChange({
      ...context,
      store: { ...store, get: () => ({ ...store.get(), order: orderNow() }) },
    });

    const commit = (request: ListMoveRequest, reason: MoveReason, event?: Event) => {
      const result = arrange(orderNow(), request);
      if (!result) return "unchanged";
      const { item, after } = result.move;
      const order = result.items.map(({ id }) => id);
      const isAccepted = change("order", order, {
        reason: reason as never,
        event,
        move: result.move,
      });
      if (!isAccepted) return "cancel";
      pending.add(order, {
        replay: (now) =>
          arrange(now, after === undefined ? { item, index: 0 } : { item, after })?.items.map(
            ({ id }) => id,
          ),
        part: (now) => {
          const at = now.indexOf(item);
          return at < 0 ? null : [now[at - 1], now[at + 1]];
        },
      });
      return "drop";
    };

    const say = (type: ReorderAnnouncement["type"], key: string, event?: Event) => {
      const order = orderNow();
      announce(
        options().message({
          type,
          key,
          label: options().itemLabel(key) ?? key,
          count: 1,
          position: order.indexOf(key) + 1,
          total: order.length,
        }),
        { priority: event ? "assertive" : "polite" },
      );
    };

    const reorder = createReorder<ReorderPrimitiveState>(context, {
      slot: "item",
      key: "order",
      draft: "moving",
      get preview() {
        return options().preview ?? false;
      },
      disabled: () => options().readOnly ?? false,
      set: (order, { event }) => {
        if (options().readOnly) return false;
        const item = store.get().moving!.key;
        const after = order[order.indexOf(item) - 1];
        const request = after === undefined ? { item, index: 0 } : { item, after };
        return commit(request, "drag", event) === "drop";
      },
      label: (id) => options().itemLabel(id),
      message: (message) => options().message(message),
    });

    const focusedIn = (id: string) => {
      const element = context.element("item", id);
      const active = element?.ownerDocument.activeElement;
      return active && element.contains(active) ? (active as HTMLElement) : undefined;
    };

    const move = (request: ListMoveRequest, origin?: MoveOrigin) => {
      const { item } = request;
      const isMoving = heldItem(store.get().moving) !== undefined;
      if (options().readOnly || isMoving || !orderNow().includes(item)) return false;
      const focused = focusedIn(item);
      const result = commit(request, origin?.reason ?? "imperative", origin?.event);
      if (origin || result === "drop") say(result, item, origin?.event);
      if (result !== "drop") return false;
      if (focused) keepFocus(() => focused);
      if (origin)
        requestAnimationFrame(() =>
          context.element("item", item)?.scrollIntoView({ block: "nearest" }),
        );
      return true;
    };

    return {
      options,
      reorder,
      move,
      step: (item: string, by: -1 | 1, origin: MoveOrigin) =>
        move({ item, index: orderNow().indexOf(item) + by }, origin),
    };
  },
  slots: (slot) => ({
    item: slot<Keyed>({
      props: keyed,
      selects: selects({ order: nothing, moving: heldItems }),
      attrs: (state, { api, key }) => ({
        "data-dragging": api.reorder.dragging(state, key) ? "" : undefined,
      }),
      bind: (el, part) => part.api.reorder.bind(el, part),
    }),
    handle: slot<Keyed>({
      props: keyed,
      selects: selects({ order: nothing, moving: nothing }),
      on: {
        pointerdown: (event, { api, key }) => api.reorder.pointerdown(event, key),
        keydown: (event, { api, key }) => {
          const by = steps[event.key];
          const { altKey, ctrlKey, metaKey, shiftKey } = event;
          if (!by || !altKey || ctrlKey || metaKey || shiftKey) return;
          event.preventDefault();
          api.step(key, by, { reason: "move-key", event });
        },
      },
    }),
  }),
  agent: { actions: ["move"] },
});
