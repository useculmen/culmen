import type { NotificationItem } from "@culmen/core/engines/notifications";
import { createSignal } from "solid-js";
import { packers, sampleOrders } from "./sample.ts";

const about = [
  { title: "has a payment that failed", description: "The card has expired.", unread: true },
  { title: "was sent back", description: "The parcel was damaged.", unread: true },
  { title: "is late to ship" },
  { title: "was moved to you" },
];

const hour = 3_600_000;

const sampleNotifications = (orders = sampleOrders()): NotificationItem[] =>
  about.map(({ title, ...more }, at) => {
    const { id } = orders[at * 3]!;
    return {
      ...more,
      id,
      title: `${id} ${title}`,
      time: new Date(Date.now() - (at * at + 1) * 5 * hour).toISOString(),
      href: `?page=order/${id}`,
      ...(at === 3 && { by: { kind: "person", id: packers[0], name: packers[0] } }),
    };
  });

export const createNotifications = () => {
  const [items, setItems] = createSignal<readonly NotificationItem[]>(sampleNotifications());
  return {
    items,
    mark: (id: string, isUnread: boolean) =>
      void setItems((all) =>
        all.map((item) => (item.id === id ? { ...item, unread: isUnread } : item)),
      ),
    readAll: () => void setItems((all) => all.map((item) => ({ ...item, unread: false }))),
  };
};
