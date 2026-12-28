import type { notificationCenterMessages } from "../../messages/notification-center.ts";
import type { TranslateGroup } from "../../translate.ts";
import { timelineSections, type TimelineOptions } from "../time/timeline.ts";
import type { Refusal, RunningChange } from "./changes.ts";
import { isUnread, type NotificationItem } from "./item.ts";

export type NotificationTranslate = TranslateGroup<typeof notificationCenterMessages>;

export interface CenterState {
  reads: ReadonlyMap<string, RunningChange<boolean>>;
  actions: ReadonlyMap<string, RunningChange<string>>;
  readAll: RunningChange<ReadonlySet<string>> | undefined;
  changedSince: ReadonlySet<string>;
  held: ReadonlySet<string> | undefined;
}

export interface ItemState {
  isUnread: boolean;
  isBusy: boolean;
  running: string | undefined;
  refusal: Refusal | undefined;
}

export const notificationGroups = (
  items: readonly NotificationItem[],
  options: Omit<TimelineOptions, "groupBy">,
) => timelineSections(items, { ...options, groupBy: "day" });

export const splitArrivals = (
  items: readonly NotificationItem[],
  known: ReadonlySet<string> | undefined,
): { waiting: readonly NotificationItem[]; shown: readonly NotificationItem[] } => {
  const at = known ? items.findIndex(({ id }) => known.has(id)) : 0;
  return at <= 0
    ? { waiting: [], shown: items }
    : { waiting: items.slice(0, at), shown: items.slice(at) };
};

const readTogether = (
  items: readonly NotificationItem[],
  { readAll, changedSince }: CenterState,
) => {
  const covered = readAll?.isRunning ? readAll.value : undefined;
  const read = covered ? splitArrivals(items, covered).shown : [];
  return new Set(read.map(({ id }) => id).filter((id) => !changedSince.has(id)));
};

export const itemStates = (
  items: readonly NotificationItem[],
  state: CenterState,
): ReadonlyMap<string, ItemState> => {
  const together = readTogether(items, state);
  return new Map(
    items.map((item) => {
      const read = state.reads.get(item.id);
      const action = state.actions.get(item.id);
      return [
        item.id,
        {
          isUnread: !together.has(item.id) && (read?.value ?? isUnread(item)),
          isBusy: read?.isRunning === true || action?.isRunning === true,
          running: action?.isRunning ? action.value : undefined,
          refusal: read?.refusal ?? action?.refusal,
        },
      ];
    }),
  );
};

export const shownUnread = (
  items: readonly NotificationItem[],
  given: number | undefined,
  state: CenterState,
): number => {
  const states = itemStates(items, state);
  const before = items.filter(isUnread).length;
  const now = items.filter(({ id }) => states.get(id)!.isUnread).length;
  if (state.readAll?.isRunning) return now;
  return Math.max(given ?? before, before) - before + now;
};

export const describeTrigger = (title: string, unread: number, t: NotificationTranslate) =>
  unread > 0 ? t("notificationCenter.trigger", { title, count: unread }) : title;

export const describeArrivals = (
  arrived: readonly NotificationItem[],
  t: NotificationTranslate,
): string =>
  arrived.length === 1
    ? arrived[0]!.title
    : t("notificationCenter.arrived", { count: arrived.length });

export const refusalText = (refusal: Refusal, t: NotificationTranslate) =>
  refusal.message || t("notificationCenter.notSaved");
