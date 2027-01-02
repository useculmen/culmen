import { notificationActions } from "../engines/notifications/actions.ts";
import { defineSpec } from "../spec.ts";

const block = "culmen-notification-center";

const icon = (name: string) =>
  `<svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#${name}"></use></svg>`;

const button = (part: string, look: string, text: string, label = "") =>
  `<button${label && ` aria-label="${label}"`} type="button" class="culmen-button ${block}__${part}" data-variant="${look}" data-size="sm"><span class="culmen-button__label">${text}</span></button>`;

const avatar = (name: string, letters: string) =>
  `<span aria-hidden="true" role="img" aria-label="${name}" class="culmen-avatar ${block}__avatar" data-size="sm"><span class="culmen-avatar__fallback">${letters}</span></span>`;

const readButton = (label: string, name: string) =>
  `<button aria-label="${label}" type="button" class="culmen-button culmen-icon-button ${block}__read" data-variant="ghost" data-size="sm"><span class="culmen-button__label">${icon(name)}</span></button>`;

const time = (at: string, clock: string) =>
  `<time class="${block}__time" datetime="${at}">${clock}</time>`;

const title = (text: string) => `<span class="${block}__title">${text}</span>`;

const unread = '<span class="culmen-visually-hidden">, Unread</span>';

const dot = `<span class="${block}__dot" aria-hidden="true"></span>`;

const day = (id: string, date: string, label: string, items: string) =>
  `<div class="${block}__group"><h3 id="${id}" class="culmen-heading ${block}__day" data-size="sm"><time datetime="${date}">${label}</time></h3><ul class="${block}__list" role="list" aria-labelledby="${id}">${items}</ul></div>`;

const mention = "Omar Haddad mentioned you in Launch plan";
const invitation = "Grace Lin invited you to Design reviews";
const report = "The weekly report is ready";

const items = {
  mention: `<li class="${block}__item" data-unread>${dot}${avatar("Omar Haddad", "OH")}<div class="${block}__content"><a class="${block}__link" href="#/launch-plan">${title(mention)}${unread}</a><span class="${block}__description">Can you check the dates before we send it?</span>${time("2026-03-12T11:05:00Z", "11:05 AM")}</div>${readButton(`Mark as read: ${mention}`, "check")}</li>`,
  invitation: `<li class="${block}__item" data-unread>${dot}${avatar("Grace Lin", "GL")}<div class="${block}__content"><span class="${block}__text">${title(invitation)}${unread}</span>${time("2026-03-12T09:41:00Z", "9:41 AM")}<div class="${block}__actions">${button("action", "outline", "Join", `Join: ${invitation}`)}${button("action", "outline", "Decline", `Decline: ${invitation}`)}</div></div>${readButton(`Mark as read: ${invitation}`, "check")}</li>`,
  report: `<li class="${block}__item"><div class="${block}__content"><a class="${block}__link" href="#/weekly-report">${title(report)}</a>${time("2026-03-11T16:20:00Z", "4:20 PM")}</div>${readButton(`Mark as unread: ${report}`, "circle-dot")}</li>`,
};

export default defineSpec({
  name: "NotificationCenter",
  category: "feedback",
  status: "beta",
  since: "0.8",
  summary:
    "A bell in the header that counts the unread notifications and opens a list of them, grouped by day. A person can go to what happened, mark notifications as read and answer them.",
  behavior: [
    "The app owns the notifications. It passes `items`, the newest first, changes them when a callback runs, and saves every change on the server. A part whose callback is left out is not drawn.",
    "`NotificationCenter.List` shows the same list in the page, without a button. Name each of two lists on one page with `label`.",
    "Opening the list marks nothing as read. Following a link does, also in a new tab, and so do Mark as read, which shows on hover, on focus and on a touch screen, and Mark all as read.",
    "`onReadChange`, `onReadAll` and `onAction` can return `{ error }`, or a promise of it. The new state shows while the promise runs, so change `items` before it resolves. After an error, a throw or a rejection the old state returns with the reason. Changes of one notification are sent one after the other, and of those that wait only the newest. An action that is pressed while another of its row runs is ignored, and so is a second Mark all as read.",
    "`onReadAll` gets the id of the newest notification that shows. Mark that one and all older ones, so what arrived since stays unread.",
    "The button counts every unread notification that the app has. Give `unread` when not all of them are loaded. Above 99 it shows 99+, and its name says the exact number.",
    "While the list shows, what arrives waits behind a button that says how many there are, so no row moves under the pointer. Older ones from `onLoadMore` join at the end.",
    "An unread notification that arrives is announced by its title, and several that come together by how many. Do not add a toast for it.",
    "A link is a real link. In an app with a router, call `details.event.preventDefault()` in `onOpen` and go to the page. When a link loads a new page, send the change with `keepalive`, so that it is not lost.",
    "`details.cancel()` in `onOpen` stops the link and leaves the notification unread.",
    "Up to two `actions` show in a row, such as Join and Decline. Remove them from the notification once it is answered.",
    "Days and clock times follow `timeZone`, which is UTC unless it is set, so a server and a browser show the same day.",
    "With `operator`, an agent can read the notifications and mark some as read, which the person can undo. It cannot mark all of them or press an action. Two lists with one operator need different `actionNoun`s.",
  ],
  parts: {
    root: { element: "div" },
    trigger: { element: "button" },
    count: { element: "span" },
    header: { element: "div" },
    name: { element: "h2" },
    readAll: { element: "button" },
    settings: { element: "a" },
    new: { element: "button" },
    body: { element: "div" },
    group: { element: "div" },
    day: { element: "h3" },
    list: { element: "ul" },
    item: { element: "li" },
    dot: { element: "span" },
    avatar: { element: "span" },
    content: { element: "div" },
    link: { element: "a" },
    text: { element: "span" },
    title: { element: "span" },
    description: { element: "span" },
    time: { element: "time" },
    problem: { element: "p" },
    actions: { element: "div" },
    action: { element: "button" },
    read: { element: "button" },
    loadMore: { element: "button" },
    empty: { element: "p" },
  },
  props: {},
  needsApp: true,
  data: {
    items: {
      type: "list",
      required: true,
      of: {
        id: { type: "string", required: true, holds: "What tells the notification apart" },
        title: {
          type: "string",
          required: true,
          holds: "What happened, in a sentence that makes sense alone, because it is announced",
        },
        description: { type: "string", holds: "More about it, such as the start of a message" },
        time: {
          type: "string",
          required: true,
          holds: "When it happened, as YYYY-MM-DD or an ISO date and time",
        },
        isUnread: { type: "boolean", holds: "Whether the person has not read it" },
        href: { type: "url", holds: "Where it happened" },
        actions: {
          type: "list",
          of: {
            id: { type: "string", required: true, holds: "What onAction gets" },
            label: { type: "string", required: true, holds: "The text of the button" },
          },
          holds: "Up to two answers a person can give in the list",
        },
      },
      holds: "The notifications, the newest first",
    },
    unread: {
      type: "number",
      holds: "How many are unread, when that is more than the unread ones in items",
    },
    hasMore: { type: "boolean", holds: "Whether older notifications can be loaded" },
    settingsHref: {
      type: "url",
      holds: "The page with the settings; adds a link to it",
    },
    label: { type: "string", holds: "The heading and the name of the button" },
    empty: { type: "content", holds: "Shown when there is no notification" },
    timeZone: {
      type: "string",
      holds: "The time zone of the days and clock times, such as Europe/Berlin",
    },
  },
  state: {
    open: { type: "boolean", holds: "Whether the list is open" },
  },
  actions: notificationActions,
  other: {
    status:
      "Whether the notifications are loading, failed or done; default done. Those in the list stay while it is running",
    onRetry: "Adds a retry button to a failed load and runs when it is pressed",
    onLoadMore:
      "Adds a button for earlier notifications while hasMore is true, and runs when it is pressed",
    onOpen: "Runs with the id of a notification when its link is pressed",
    onReadChange:
      "Adds the button that marks a notification as read or unread, and runs with its id and whether it is unread now, also when its link is pressed. Can return an error",
    onReadAll:
      "Adds Mark all as read, and runs with the id of the newest notification that shows. Can return an error",
    onAction:
      "Draws the actions of the notifications, and runs with the id of the notification and of the action. Can return an error",
    headingLevel: "The heading level of the title; default 2. The days are one level below",
    operator: "The operator through which agents read the notifications and mark some as read",
    actionNoun:
      "What the notifications are called in the names of the agent's tools, such as Mentions; default Notifications",
  },
  spoken: {
    "A notification arrives": {
      says: { holds: "Its title" },
      priority: "whenever",
      level: "brief",
    },
    "Several arrive together": {
      says: "notificationCenter.arrived",
      priority: "whenever",
      level: "brief",
    },
    "All are marked as read": {
      says: "notificationCenter.allRead",
      priority: "next",
      level: "quiet",
    },
    "A change is refused": {
      says: { holds: "The reason the app gives, or that it was not saved" },
      priority: "now",
      level: "brief",
    },
  },
  markup: {
    html: `<div class="${block}"><div class="${block}__header"><h2 id="title" tabindex="-1" class="culmen-heading ${block}__name" data-size="sm">Notifications</h2>${button("read-all", "ghost", "Mark all as read")}<a class="culmen-button culmen-icon-button ${block}__settings" data-variant="ghost" data-size="sm" href="#settings" title="Notification settings" aria-label="Notification settings">${icon("settings")}</a></div><div class="culmen-load-state ${block}__body" role="region" aria-label="Notifications" tabindex="-1" data-view="content"><div class="culmen-load-state__content">${day("day-2", "2026-03-12", "Thursday, March 12, 2026", items.mention + items.invitation)}${day("day-1", "2026-03-11", "Wednesday, March 11, 2026", items.report)}${button("load-more", "outline", "Show earlier notifications")}</div></div></div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-unread"],
  cssVars: [
    "--culmen-notification-center-gap",
    "--culmen-notification-center-list-size",
    "--culmen-notification-center-unread",
  ],
  keyboard: {
    Enter: "open the list, follow the focused link or press the focused button",
    Space: "open the list, or press the focused button",
    Tab: "move through the links and buttons",
    Escape: "close the list and return focus to the button",
  },
  a11y: {
    role: "region",
    wcag: [
      "1.3.1",
      "1.4.1",
      "1.4.3",
      "2.1.1",
      "2.4.3",
      "2.4.4",
      "2.4.6",
      "2.4.7",
      "2.5.8",
      "4.1.2",
      "4.1.3",
    ],
  },
  searchWords: ["bell", "notifications", "alerts", "inbox", "activity feed", "unread", "mentions"],
  useWhen: [
    "Things happen while a person is elsewhere, such as a mention or a failed payment, and they should find them later",
    "A page lists what happened to a person or what they were mentioned in",
  ],
  doNotUseWhen: [
    "Confirming what the person just did: use Toast",
    "Showing the progress of work the app does in the background: use JobTray",
    "Listing what agents wait for a person to approve or answer: use RequestInbox",
    "Showing what an agent did: use ActivityLog",
    "Showing who changed a record: use ChangeHistory",
    "Choosing which notifications a person gets: use NotificationSettings",
  ],
});
