import type { NotificationItem } from "@culmen/core/engines/notifications";

export const notifications: readonly NotificationItem[] = [
  {
    id: "mention",
    title: "Omar Haddad mentioned you in Launch plan",
    description: "Can you check the dates before we send it?",
    time: "2026-03-12T11:05:00Z",
    isUnread: true,
    href: "#/launch-plan",
    by: { kind: "person", id: "omar", name: "Omar Haddad" },
  },
  {
    id: "invitation",
    title: "Grace Lin invited you to Design reviews",
    time: "2026-03-12T09:41:00Z",
    isUnread: true,
    by: { kind: "person", id: "grace", name: "Grace Lin" },
    actions: [
      { id: "join", label: "Join" },
      { id: "decline", label: "Decline" },
    ],
  },
  {
    id: "report",
    title: "The weekly report is ready",
    time: "2026-03-11T16:20:00Z",
    href: "#/weekly-report",
  },
  {
    id: "reply",
    title: "Ada Okafor replied to your comment",
    description: "Agreed, let us take the second version.",
    time: "2026-03-11T10:12:00Z",
    href: "#/comment",
    by: { kind: "person", id: "ada", name: "Ada Okafor" },
  },
];

export const newNotifications: readonly NotificationItem[] = [
  {
    id: "payment",
    title: "The payment of Harbor Foods failed",
    description: "The card has expired.",
    time: "2026-03-12T11:32:00Z",
    isUnread: true,
    href: "#/payment",
  },
  {
    id: "review",
    title: "Ada Okafor asked you for a review",
    time: "2026-03-12T11:20:00Z",
    isUnread: true,
    href: "#/review",
    by: { kind: "person", id: "ada", name: "Ada Okafor" },
  },
];

export const manyNotifications: readonly NotificationItem[] = Array.from(
  { length: 24 },
  (_, index): NotificationItem => ({
    id: `order-${index}`,
    title: `Order ${1048 - index} was packed`,
    time: new Date(Date.UTC(2026, 2, 12, 12) - index * 3 * 3_600_000).toISOString(),
    isUnread: index < 9,
    href: `#/order-${1048 - index}`,
  }),
);
