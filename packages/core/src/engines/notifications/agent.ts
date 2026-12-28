import type { LoadStatus } from "../../load-state.ts";
import { safeUrl } from "../../message-files.ts";
import { defineAction, type OfferedAction } from "../bridge/offers.ts";
import { mostRead, notificationActions, notificationSettingsActions } from "./actions.ts";
import { isRefusal, type ChangeOutcome, type RunningChange } from "./changes.ts";
import type { NotificationItem } from "./item.ts";
import { choiceKey, type NotificationTopic, type NotificationWay } from "./settings.ts";
import type { NotificationSession } from "./session.ts";

const toolNoun = (noun: string) =>
  noun
    .split(/[^A-Za-z0-9]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

export interface NotificationAccess {
  items: readonly NotificationItem[];
  unread: number | undefined;
  status: LoadStatus | undefined;
  hasMore: boolean | undefined;
  setUnread: ((id: string, isUnread: boolean) => Promise<ChangeOutcome>) | undefined;
}

const unreadLabel = "Unread notifications";

export const notificationOffers = (
  label: string,
  session: NotificationSession,
  read: () => NotificationAccess,
  { noun = "Notifications", canMark }: { noun?: string | undefined; canMark: boolean },
): Record<string, OfferedAction> => {
  const about = toolNoun(noun);
  const unreadOf = (ids: readonly string[]) => {
    const states = session.itemStates(read().items);
    return ids.filter((id) => states.get(id)?.isUnread);
  };
  return {
    [`read${about}`]: defineAction(
      {
        ...notificationActions.readNotifications,
        summary: `${label}: ${notificationActions.readNotifications.summary}`,
      },
      ({ unreadOnly }) => {
        const { items, unread, status = "done", hasMore } = read();
        const states = session.itemStates(items);
        const found = items.filter(({ id }) => !unreadOnly || states.get(id)!.isUnread);
        return {
          ...(status !== "done" && { status }),
          unread: session.unread(items, unread),
          notifications: found
            .slice(0, mostRead)
            .map(({ id, title, detail, time, href, by, actions = [] }) => ({
              id,
              title,
              ...(detail && { detail }),
              time,
              isUnread: states.get(id)!.isUnread,
              ...(safeUrl(href) && { href }),
              ...(by && { by: { kind: by.kind, id: by.id, ...(by.name && { name: by.name }) } }),
              ...(actions.length > 0 && { actions: actions.map(({ label: name }) => name) }),
            })),
          ...((found.length > mostRead || hasMore) && { hasMore: true }),
        };
      },
    ),
    ...(canMark && {
      [`mark${about}Read`]: defineAction(
        {
          ...notificationActions.markNotificationsRead,
          summary: `${label}: ${notificationActions.markNotificationsRead.summary}`,
        },
        async ({ ids }, { change }) => {
          if (ids.length > mostRead) throw new Error(`Mark at most ${mostRead} at a time.`);
          const known = new Set(read().items.map(({ id }) => id));
          const missing = ids.filter((id) => !known.has(id));
          if (missing.length > 0) throw new Error(`There is no ${missing.join(", ")} in the list.`);
          const marked = unreadOf([...new Set(ids)]);
          if (marked.length === 0) return { marked: 0 };
          await change<readonly string[]>(
            {
              key: `${about}.${JSON.stringify(marked)}`,
              label: unreadLabel,
              read: () => unreadOf(marked),
              write: async (next) => {
                const now = new Set(unreadOf(marked));
                const changed = marked.filter((id) => now.has(id) !== next.includes(id));
                const outcomes = await Promise.all(
                  changed.map((id) => read().setUnread?.(id, next.includes(id))),
                );
                const refused = outcomes.find(
                  (outcome) => outcome && (outcome === "canceled" || isRefusal(outcome)),
                );
                if (!refused) return;
                await Promise.all(
                  changed
                    .filter((_, index) => outcomes[index] === "saved")
                    .map((id) => read().setUnread?.(id, now.has(id))),
                );
                throw new Error(
                  (isRefusal(refused) && refused.message) || "The app refused this change.",
                );
              },
              text: (value) => String(value.length),
            },
            [],
          );
          return { marked: marked.length };
        },
      ),
    }),
  };
};

export interface NotificationSettingsAccess {
  ways: readonly NotificationWay[];
  topics: readonly NotificationTopic[];
  status: LoadStatus | undefined;
  changes: ReadonlyMap<string, RunningChange<boolean>>;
}

export const notificationSettingsOffers = (
  label: string,
  read: () => NotificationSettingsAccess,
  noun = "Notification",
): Record<string, OfferedAction> => ({
  [`read${toolNoun(noun)}Settings`]: defineAction(
    {
      ...notificationSettingsActions.readNotificationSettings,
      summary: `${label}: ${notificationSettingsActions.readNotificationSettings.summary}`,
    },
    () => {
      const { ways, topics, status = "done", changes } = read();
      const labels = new Map(ways.map(({ value, label: name }) => [value, name]));
      return {
        ...(status !== "done" && { status }),
        topics: topics.map(({ id, label: name, detail, group, choices }) => ({
          id,
          label: name,
          ...(detail && { detail }),
          ...(group && { group }),
          ways: choices
            .filter(({ way }) => labels.has(way))
            .map(({ way, isOn, fixed }) => ({
              way,
              label: labels.get(way),
              isOn: changes.get(choiceKey(id, way))?.value ?? isOn,
              ...(fixed && { fixed }),
            })),
        })),
      };
    },
  ),
});
