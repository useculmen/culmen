import { defineSpec } from "../spec.ts";

const box = (label: string, attributes = "") =>
  `<label class="culmen-checkbox culmen-notification-settings__way"><input type="checkbox" class="culmen-checkbox__input"${attributes} aria-invalid="false"><span class="culmen-checkbox__label">${label}</span></label>`;

const none = '<span class="culmen-notification-settings__none" aria-hidden="true">–</span>';

const topic = (id: string, label: string, description: string, html: string) =>
  `<li class="culmen-notification-settings__topic"><div class="culmen-notification-settings__row" role="group" aria-labelledby="${id}-label" aria-describedby="${id}-description"><div class="culmen-notification-settings__text"><span class="culmen-notification-settings__label" id="${id}-label">${label}</span><span class="culmen-notification-settings__description" id="${id}-description">${description}</span></div>${html}</div></li>`;

const mentions = topic(
  "mentions",
  "Mentions",
  "Someone writes your name.",
  box("In app") + box("Email"),
);

const signIns = topic(
  "sign-ins",
  "New sign-ins",
  "Your account opens on a new device.",
  `${none}${box("Email", ' aria-disabled="true" aria-describedby="sign-ins-reason"')}<p class="culmen-notification-settings__reason" id="sign-ins-reason">Email is off for your organization.</p>`,
);

export default defineSpec({
  name: "NotificationSettings",
  category: "forms",
  status: "beta",
  since: "0.8",
  summary:
    "Lets a person choose which notifications reach them and how, with a checkbox for each way, such as email, beside each topic, such as mentions.",
  behavior: [
    "The app holds the values and changes `topics`. A choice shows at once and is sent through `onChoiceChange`, so there is no Save button.",
    "`onChoiceChange` can return `{ error }`, or a promise of it. While the promise runs, the new choice stays and its row is busy. Change `topics` before the promise resolves. After an error, a throw or a rejection the old choice returns, and the reason shows in the row and is said at once. Focus stays on the checkbox.",
    "One change of a checkbox runs at a time. Of the presses made meanwhile, only the newest is sent.",
    "The app checks and saves every change on the server. The list protects nothing.",
    "A choice with `fixed` keeps its place in the tab order but cannot be changed, and the reason shows in the row. Use it for what a person must get, such as mail about security.",
    "A way that a topic has no choice for is not available. It shows a dash, or nothing in a narrow list.",
    "Topics with the same `group` stand together under its name. Put the topics that have no group first, because nothing separates them from the group above.",
    "In a narrow space the names of the ways move from the head of the list to the checkboxes. Two to four ways with short names fit best.",
    "Without `onChoiceChange` the list only shows what is set.",
    "With `operator`, an agent can read the settings with the tool readNotificationSettings. Only the person can change them. Two lists with one operator need different `actionNoun`s.",
  ],
  parts: {
    root: { element: "div" },
    header: { element: "div" },
    column: { element: "span" },
    group: { element: "div" },
    heading: { element: "h3" },
    list: { element: "ul" },
    topic: { element: "li" },
    row: { element: "div" },
    text: { element: "div" },
    label: { element: "span" },
    description: { element: "span" },
    way: { element: "label" },
    none: { element: "span" },
    reason: { element: "p" },
    problem: { element: "p" },
    empty: { element: "p" },
  },
  props: {},
  needsApp: true,
  data: {
    label: { type: "string", required: true, holds: "The name of the list, such as Notifications" },
    ways: {
      type: "list",
      required: true,
      of: {
        value: { type: "string", required: true, holds: "What tells the way apart" },
        label: { type: "string", required: true, holds: "The name of the way, such as Email" },
      },
      holds: "The ways a notification can reach the person, in the order of the columns",
    },
    topics: {
      type: "list",
      required: true,
      of: {
        id: { type: "string", required: true, holds: "What tells the topic apart" },
        label: { type: "string", required: true, holds: "The name of the topic" },
        description: { type: "string", holds: "When a notification of this topic is sent" },
        group: { type: "string", holds: "The name of the group the topic stands in" },
        choices: {
          type: "list",
          required: true,
          of: {
            way: { type: "string", required: true, holds: "The value of the way" },
            isOn: {
              type: "boolean",
              required: true,
              holds: "Whether the topic reaches the person this way",
            },
            fixed: { type: "string", holds: "Why the person cannot change this choice" },
          },
          holds: "One choice for each way that the topic can use",
        },
      },
      holds: "What the person can be told about, in the order they are shown",
    },
  },
  other: {
    status: "Where the load of the topics stands: running, failed or done, which is the default",
    onChoiceChange:
      "Lets the person change a choice, and runs with the topic, the way and whether it is on now; the app updates topics, or returns an error or a promise of one",
    operator: "Lets an agent read the settings, which only the person changes",
    actionNoun:
      "What the agent's tool calls these settings, such as TeamNotification; needed when two lists share an operator",
  },
  spoken: {
    "A change is refused": {
      says: { holds: "The reason the app gave, or that it was not saved" },
      priority: "now",
      level: "brief",
    },
  },
  markup: {
    html: `<div class="culmen-load-state culmen-notification-settings" role="region" aria-label="Notifications" tabindex="-1" data-view="content"><div class="culmen-load-state__content"><div class="culmen-notification-settings__header" aria-hidden="true"><span class="culmen-notification-settings__column">In app</span><span class="culmen-notification-settings__column">Email</span></div><div class="culmen-notification-settings__group"><ul class="culmen-notification-settings__list" role="list">${mentions}</ul></div><div class="culmen-notification-settings__group"><h3 class="culmen-heading culmen-notification-settings__heading" id="account" data-size="sm">Account</h3><ul class="culmen-notification-settings__list" role="list" aria-labelledby="account">${signIns}</ul></div></div></div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-notification-settings-gap", "--culmen-notification-settings-column"],
  keyboard: { Tab: "move from checkbox to checkbox, row by row", Space: "turn a choice on or off" },
  a11y: {
    role: "region",
    wcag: [
      "1.3.1",
      "1.3.2",
      "1.4.3",
      "1.4.10",
      "2.1.1",
      "2.4.3",
      "2.4.6",
      "2.4.7",
      "2.5.8",
      "3.3.1",
      "4.1.2",
      "4.1.3",
    ],
  },
  searchWords: ["notification preferences", "email preferences", "alerts", "subscriptions"],
  useWhen: [
    "A settings page lets people choose what they are told about, and whether in the app, by email or by push",
    "Some notifications have to stay on, and people should see why",
  ],
  doNotUseWhen: [
    "Turning one plain setting on or off: use Switch",
    "Rules of what an agent may do: use PermissionRules",
    "Showing the notifications themselves: use NotificationCenter",
  ],
});
