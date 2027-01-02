import type {
  NotificationChoiceChange,
  NotificationTopic,
  NotificationWay,
} from "@culmen/core/engines/notifications";

export const notificationWays: readonly NotificationWay[] = [
  { value: "app", label: "In app" },
  { value: "email", label: "Email" },
  { value: "push", label: "Push" },
];

export const notificationTopics: readonly NotificationTopic[] = [
  {
    id: "mentions",
    label: "Mentions",
    description: "Someone writes your name or replies to you.",
    group: "Work",
    choices: [
      { way: "app", isOn: true },
      { way: "email", isOn: true },
      { way: "push", isOn: true },
    ],
  },
  {
    id: "reviews",
    label: "Review requests",
    description: "Someone asks you to look at a change.",
    group: "Work",
    choices: [
      { way: "app", isOn: true },
      { way: "email", isOn: true },
      { way: "push", isOn: false },
    ],
  },
  {
    id: "agents",
    label: "Agent runs",
    description: "An agent finishes or waits for your answer.",
    group: "Work",
    choices: [
      { way: "app", isOn: true },
      { way: "email", isOn: false },
      { way: "push", isOn: false },
    ],
  },
  {
    id: "sign-ins",
    label: "New sign-ins",
    description: "Your account is opened on a new device.",
    group: "Account",
    choices: [
      { way: "app", isOn: true },
      { way: "email", isOn: true, fixed: "Email about sign-ins is always on." },
      { way: "push", isOn: false },
    ],
  },
  {
    id: "news",
    label: "Product news",
    description: "About one message each month.",
    group: "Account",
    choices: [{ way: "email", isOn: false }],
  },
];

export const longNotificationWays: readonly NotificationWay[] = [
  { value: "app", label: "In app" },
  { value: "email", label: "Email" },
  { value: "push", label: "Push on your phone" },
  { value: "team", label: "Microsoft Teams" },
];

export const longNotificationTopics: readonly NotificationTopic[] = [
  {
    id: "invoices",
    label: "Invoices from suppliers that are more than thirty days late",
    description:
      "Sent each morning at eight for every supplier in the countries that you look after.",
    choices: longNotificationWays.map(({ value }) => ({ way: value, isOn: value !== "push" })),
  },
  {
    id: "stock",
    label: "Low stock",
    choices: longNotificationWays.map(({ value }) => ({ way: value, isOn: value === "app" })),
  },
];

export const withChoice = (
  topics: readonly NotificationTopic[],
  { topic, way, isOn }: NotificationChoiceChange,
): readonly NotificationTopic[] =>
  topics.map((given) =>
    given.id === topic
      ? {
          ...given,
          choices: given.choices.map((choice) =>
            choice.way === way ? { ...choice, isOn } : choice,
          ),
        }
      : given,
  );
