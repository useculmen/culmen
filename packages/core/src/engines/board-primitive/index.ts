import {
  createChange,
  createRovingFocus,
  createTransfer,
  definePrimitive,
  type ChangeDetails,
  type TransferDraft,
  type TransferLists,
  type TransferMessage,
} from "@ui-sdk/core";
import type { MoveRequest } from "../board/index.ts";

export type BoardAnnouncement = TransferMessage;

export interface BoardListsDetails extends ChangeDetails {
  key: string;
  to: string;
  index: number;
}

export interface BoardPrimitiveOptions {
  lists: TransferLists;
  order: string[];
  opens: boolean;
  onListsChange?: (lists: TransferLists, details: BoardListsDetails) => void;
  accepts?: ((card: string, column: string) => boolean) | undefined;
  cardLabel: (card: string) => string | undefined;
  columnLabel: (column: string) => string | undefined;
  message: (announcement: BoardAnnouncement) => string;
}

export interface BoardState {
  lists: TransferLists;
  moving: TransferDraft | null;
  focused: string | null;
}

interface Keyed {
  value: string;
}

const keyed = { value: "string" } as const;

const columnOf = (lists: TransferLists, card: string) =>
  Object.keys(lists).find((column) => lists[column]!.includes(card));

export const boardPrimitive = definePrimitive({
  name: "board",
  options: {
    lists: "value",
    order: "value",
    opens: "boolean",
    onListsChange: "callback",
    accepts: "value",
    cardLabel: "value",
    columnLabel: "value",
    message: "value",
  },
  controlled: ["lists"],
  state: (options: BoardPrimitiveOptions): BoardState => ({
    lists: options.lists,
    moving: null,
    focused: null,
  }),
  sync: (options) => ({ lists: options.lists }),
  api: (context) => {
    const change = createChange(context);
    let press: Event | undefined;

    const transfer = createTransfer<BoardState>(context, {
      key: "lists",
      draft: "moving",
      set: (lists, details) =>
        change("lists", lists, {
          ...details,
          ...(press && { reason: "item-press", event: press }),
        }),
      order: () => context.options().order,
      accepts: (card, column) => context.options().accepts?.(card, column) ?? true,
      label: (card) => context.options().cardLabel(card),
      listLabel: (column) => context.options().columnLabel(column),
      message: (message) => context.options().message(message),
    });

    const roving = createRovingFocus<BoardState, Keyed>(context, {
      slot: "handle",
      key: "focused",
      move: (event, { from, rtl }) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return undefined;
        const { lists } = context.store.get();
        const column = columnOf(lists, from.key);
        if (column === undefined) return undefined;
        const cards = lists[column]!;
        const at = cards.indexOf(from.key);
        if (event.key === "ArrowDown") return cards[at + 1] ?? from.key;
        if (event.key === "ArrowUp") return cards[at - 1] ?? from.key;
        if (event.key === "Home") return cards[0];
        if (event.key === "End") return cards.at(-1);
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return undefined;
        const { order } = context.options();
        const step = (event.key === "ArrowRight") === rtl ? -1 : 1;
        for (let next = order.indexOf(column) + step; order[next] !== undefined; next += step) {
          const others = lists[order[next]!] ?? [];
          if (others.length > 0) return others[Math.min(at, others.length - 1)];
        }
        return from.key;
      },
    });

    return {
      options: context.options,
      transfer,
      roving,
      move: ({ card, column, index, before, after }: MoveRequest, event?: Event) => {
        const { lists } = context.store.get();
        const others = lists[column]?.filter((key) => key !== card);
        if (!others) return false;
        const neighbor = before ?? after;
        const found = neighbor === undefined ? 0 : others.indexOf(neighbor);
        if (found < 0) return false;
        const at =
          before !== undefined ? found : after !== undefined ? found + 1 : (index ?? others.length);
        press = event;
        try {
          return transfer.move(card, column, Math.min(Math.max(at, 0), others.length));
        } finally {
          press = undefined;
        }
      },
    };
  },
  slots: (slot) => ({
    root: slot({}),
    column: slot<Keyed>({
      props: keyed,
      bind: (el, { api, key }) => api.transfer.bindList(el, key),
    }),
    card: slot<Keyed>({
      props: keyed,
      attrs: (state, { api, key }) => ({
        "data-moving": api.transfer.moving(state, key) ? "" : undefined,
        "data-dragging": api.transfer.dragging(state, key) ? "" : undefined,
      }),
      on: {
        focusin: (_event, { api, key }) => api.roving.remember(key),
        pointerdown: (event, { api, key }) => {
          if (event.pointerType !== "touch") api.transfer.pointerdown(event, key);
        },
      },
      bind: (el, { api, key }) => api.transfer.bindItem(el, key),
    }),
    handle: slot<Keyed>({
      props: keyed,
      attrs: (state, part) => ({ tabindex: part.api.roving.tabIndex(state, part) }),
      on: {
        keydown: (event, { el, api, key, store }) => {
          const opens = event.key === "Enter" && api.options().opens && !store.get().moving;
          if (opens || api.transfer.keydown(event, key)) return;
          api.roving.keydown(event, el!);
        },
        keyup: (event) => {
          if (event.key === " ") event.preventDefault();
        },
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    menu: slot<Keyed>({
      props: keyed,
      attrs: (state, part) => ({ tabindex: part.api.roving.tabIndex(state, part) }),
    }),
  }),
  agent: { actions: ["move"] },
});
