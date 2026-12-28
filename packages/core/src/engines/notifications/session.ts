import type { LoadStatus } from "../../load-state.ts";
import { createChanges, type Refusal, type Send } from "./changes.ts";
import { isUnread, type NotificationItem } from "./item.ts";
import { itemStates, shownUnread, splitArrivals, type CenterState } from "./view.ts";

const all = "all";

const after =
  (earlier: readonly (Promise<unknown> | undefined)[], send: Send): Send =>
  async () => {
    await Promise.all(earlier);
    return send();
  };

export const createNotificationSession = (onRefused: (refusal: Refusal) => void) => {
  const reads = createChanges<boolean>(onRefused);
  const actions = createChanges<string>(onRefused);
  const readAll = createChanges<ReadonlySet<string>>(onRefused);
  const listeners = new Set<() => void>();
  let seen: Set<string> | undefined;
  let readAllEnded: Promise<unknown> | undefined;
  let state: CenterState = {
    reads: reads.read(),
    actions: actions.read(),
    readAll: undefined,
    changedSince: new Set(),
    held: undefined,
  };

  const set = (next: Partial<CenterState>) => {
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  };
  reads.subscribe(() => set({ reads: reads.read() }));
  actions.subscribe(() => set({ actions: actions.read() }));
  readAll.subscribe(() => set({ readAll: readAll.read().get(all) }));

  const hold = (items: readonly NotificationItem[]) => {
    const { held } = state;
    if (held?.size === items.length && items.every(({ id }) => held.has(id))) return;
    set({ held: new Set(items.map(({ id }) => id)) });
  };

  return {
    read: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    hold,
    release: () => {
      if (state.held) set({ held: undefined });
    },
    follow: (
      items: readonly NotificationItem[],
      status: LoadStatus = "done",
    ): readonly NotificationItem[] => {
      const ids = items.map(({ id }) => id);
      reads.keepOnly(ids);
      actions.keepOnly(ids);
      if (!items.some(isUnread)) readAll.forget(all);
      if (state.held) hold(splitArrivals(items, state.held).shown);
      if (!seen && items.length === 0 && status !== "done") return [];
      const before = seen;
      seen = new Set([...(before ?? []), ...ids]);
      if (!before) return [];
      const at = ids.findIndex((id) => before.has(id));
      return (at === -1 ? items : items.slice(0, at)).filter(isUnread);
    },
    setUnread: (id: string, next: boolean, send: Send) => {
      actions.forget(id);
      if (!state.readAll?.isRunning) return reads.run(id, next, send);
      set({ changedSince: new Set([...state.changedSince, id]) });
      return reads.run(id, next, after([readAllEnded], send));
    },
    act: (id: string, action: string, send: Send) => {
      if (state.actions.get(id)?.isRunning) return;
      reads.forget(id);
      void actions.run(id, action, send);
    },
    readAll: (items: readonly NotificationItem[], send: Send) => {
      if (state.readAll?.isRunning) return undefined;
      const ids = items.map(({ id }) => id);
      const running = reads.onlyRunning(ids);
      set({ changedSince: new Set() });
      const outcome = readAll.run(
        all,
        new Set(ids),
        running.length > 0 ? after(running, send) : send,
      );
      readAllEnded = outcome;
      void outcome.then((saved) => {
        if (saved === "saved") for (const id of ids) reads.forget(id);
      });
      return outcome;
    },
    itemStates: (items: readonly NotificationItem[], from: CenterState = state) =>
      itemStates(items, from),
    unread: (items: readonly NotificationItem[], given?: number, from: CenterState = state) =>
      shownUnread(items, given, from),
  };
};

export type NotificationSession = ReturnType<typeof createNotificationSession>;
