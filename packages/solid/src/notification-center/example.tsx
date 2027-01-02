import "@culmen/css/notification-center.css";
import type { NotificationItem } from "@culmen/core/engines/notifications";
import { createSignal } from "solid-js";
import { NotificationCenter } from "./notification-center.tsx";

export function Example() {
  const [items, setItems] = createSignal<readonly NotificationItem[]>([
    {
      id: "mention",
      title: "Omar mentioned you in Launch plan",
      time: "2026-03-12T11:05:00Z",
      unread: true,
      href: "/plans/launch",
    },
  ]);

  const saveRead = async (id: string, isUnread: boolean) => {
    const answer = await fetch(`/notifications/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ unread: isUnread }),
      keepalive: true,
    });
    if (!answer.ok) return { error: "The server did not save this." };
    setItems((all) => all.map((item) => (item.id === id ? { ...item, unread: isUnread } : item)));
  };

  return <NotificationCenter items={items()} onReadChange={saveRead} />;
}
