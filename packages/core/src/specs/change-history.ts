import { defineSpec } from "../spec.ts";

const avatar = (letters: string, name: string) =>
  `<span class="culmen-avatar culmen-change-history__avatar" data-size="sm" aria-hidden="true" role="img" aria-label="${name}"><span class="culmen-avatar__fallback">${letters}</span></span>`;

const time = (at: string, title: string, clock: string) =>
  `<time title="${title}" class="culmen-time culmen-change-history__time" datetime="${at}">${clock}</time>`;

const button = (part: string, id: string, label: string, attributes: string) =>
  `<button${attributes} id="${id}-${part}" aria-labelledby="${id}-${part} ${id}-header" type="button" class="culmen-button culmen-change-history__${part}" data-variant="ghost" data-size="sm"><span class="culmen-button__label">${label}</span></button>`;

const change = (kind: string, sentence: string, label: string, values: string) =>
  `<li class="culmen-change-history__change" data-kind="${kind}"><span class="culmen-visually-hidden">${sentence}</span><span class="culmen-change-history__label" aria-hidden="true">${label}</span><span class="culmen-change-history__values" aria-hidden="true">${values}</span></li>`;

const changes = (html: string) =>
  `<ul class="culmen-change-history__changes" role="list">${html}</ul>`;

const values = (label: string, before: string, after: string) =>
  change(
    "values",
    `${label} changed from ${before} to ${after}`,
    label,
    `<span class="culmen-change-history__before">${before}</span><svg class="culmen-icon culmen-change-history__arrow" data-size="sm" aria-hidden="true"><use href="#arrow-right"></use></svg><span class="culmen-change-history__after">${after}</span>`,
  );

const group = (id: string, date: string, label: string, entries: string) =>
  `<div class="culmen-change-history__group"><h3 class="culmen-heading culmen-change-history__heading" id="${id}" data-size="sm"><time datetime="${date}">${label}</time></h3><ol class="culmen-change-history__entries" role="list" aria-labelledby="${id}">${entries}</ol></div>`;

const entry = (id: string, html: string) =>
  `<li class="culmen-change-history__entry" data-entry="${id}">${html}</li>`;

const first = entry(
  "sent",
  `${avatar("AO", "Ada Okafor")}<p class="culmen-change-history__header" id="sent-header"><span class="culmen-change-history__by">Ada Okafor</span> ${time("2026-03-12T11:05:00.000Z", "Thursday, March 12, 2026 at 11:05 AM", "11:05 AM")}</p>${button("restore", "sent", "Restore", ' aria-haspopup="dialog" aria-expanded="false"')}${changes(values("Status", "Packed", "Shipped"))}`,
);

const second = entry(
  "address",
  `${avatar("P", "Planner")}<p class="culmen-change-history__header" id="address-header"><span class="culmen-change-history__by">Planner</span> <span class="culmen-badge culmen-change-history__kind" data-variant="neutral">Agent</span> ${time("2026-03-11T14:20:00.000Z", "Wednesday, March 11, 2026 at 2:20 PM", "2:20 PM")}</p>${button("restore", "address", "Restore", ' aria-haspopup="dialog" aria-expanded="false"')}<p class="culmen-change-history__summary">Read the reply of the customer</p>${changes(
    change(
      "words",
      "Note changed from …the parcel at the front desk, and take a picture of… to …the parcel at the side door, and take a picture of…",
      "Note",
      '…the parcel at the <del class="culmen-change-history__before">front desk</del><ins class="culmen-change-history__after">side door</ins>, and take a picture of…',
    ) +
      change(
        "items",
        "Tags changed: removed Late, added Fragile",
        "Tags",
        '<del class="culmen-change-history__before">Late</del><ins class="culmen-change-history__after">Fragile</ins>',
      ) +
      change(
        "unknown",
        "Door code changed",
        "Door code",
        '<span class="culmen-change-history__blank">Changed</span>',
      ),
  )}${button("more", "address", "Show full text", ' aria-expanded="false"')}`,
);

const third = entry(
  "paid",
  `<span class="culmen-change-history__marker" aria-hidden="true"></span><p class="culmen-change-history__header" id="paid-header"><span class="culmen-change-history__summary">Payment received</span> ${time("2026-03-11T09:43:00.000Z", "Wednesday, March 11, 2026 at 9:43 AM", "9:43 AM")}</p>`,
);

export default defineSpec({
  name: "ChangeHistory",
  category: "data-display",
  status: "beta",
  since: "0.7",
  summary:
    "Who changed which field of a record, from what to what and when, in a list grouped by day. A person can take a change back.",
  behavior: [
    "The app passes values and never writes a sentence. Give it the same `fields` as the form of the record, and it shows the label of an option, a date and a number the way the form does. A field that is no longer in `fields` shows the `label` of the change, or its name.",
    "An empty value reads Empty. A list shows what was removed and added. A change of nothing is left out. When the values are not known, or have no text of their own, it says Changed.",
    "A change with `isSecret`, or of a password field in `fields`, says Changed and never shows its value, on the page, in speech or to an agent. Set `isSecret` when the password field leaves `fields`, because nothing else tells it apart.",
    "A text of more than 80 characters shows only its changed words, and a button shows it whole. Above 2,000 characters no words are marked. An entry shows five changes, and a button shows the others.",
    "Entries keep the order they are given in. Dates, and the times of values, follow timeZone, which is UTC unless it is set, so a server and a browser show the same day. An entry with a date and no time shows no clock time.",
    "With `onRestore`, each entry that can still be taken back has a Restore button, which shows on hover, on focus and on a touch screen. It asks first, and says which fields go back and which stay because they were changed again later. A secret stays. An entry with `canRestore` false has no button.",
    "`onRestore` gets the id of the entry, and the app writes. `restorePreview(entries, id, fields)` from `@culmen/core/engines/history` gives the changes to write and to log. Return `{ error }`, or a promise of it, when the server refuses. The values then stay as they are, and the reason is shown and said at once.",
    "Give the entry that a restore adds the id of the old one as `restoredFrom`, and it says which change it took back.",
    "New entries are not announced. While older entries load, the ones on the page stay with the focus. Show earlier changes stands above the entries when the oldest is first.",
    "With `operator`, an agent can read the history with the tool readHistory, by field, by who and since when, the newest 50 at most. It cannot restore. Two histories with one operator need different `actionNoun`s.",
  ],
  parts: {
    root: { element: "div" },
    group: { element: "div" },
    heading: { element: "h3" },
    entries: { element: "ol" },
    entry: { element: "li" },
    avatar: { element: "span" },
    marker: { element: "span" },
    header: { element: "p" },
    by: { element: "span" },
    kind: { element: "span" },
    time: { element: "time" },
    summary: { element: "p" },
    changes: { element: "ul" },
    change: { element: "li" },
    label: { element: "span" },
    values: { element: "span" },
    before: { element: "span" },
    after: { element: "span" },
    arrow: { element: "svg" },
    blank: { element: "span" },
    more: { element: "button" },
    note: { element: "p" },
    restore: { element: "button" },
    loadMore: { element: "button" },
    empty: { element: "p" },
    line: { element: "span" },
  },
  props: {
    groupBy: { type: ["day", "month", "none"], default: "day" },
  },
  data: {
    label: { type: "string", required: true, holds: "The name of the list, such as Order history" },
    entries: {
      type: "list",
      required: true,
      of: {
        id: { type: "string", required: true, holds: "A name for the entry that no other has" },
        time: {
          type: "string",
          required: true,
          holds: "When it was changed, as YYYY-MM-DD or an ISO date and time",
        },
        summary: { type: "string", holds: "Why, or what happened besides the changed fields" },
        canRestore: { type: "boolean", holds: "False when this entry cannot be taken back" },
        restoredFrom: { type: "string", holds: "The id of the entry that this one took back" },
      },
      holds: "The entries, in the order they are shown",
    },
    timeZone: {
      type: "string",
      holds: "The time zone of the days and clock times, such as Europe/Berlin",
    },
    hasMore: { type: "boolean", holds: "Whether older entries can be loaded" },
  },
  needsApp: true,
  state: {
    expanded: { type: "readonly string[]", holds: "The ids of the entries shown whole" },
  },
  other: {
    fields:
      "The fields of the record, as its form has them, which give each value its label and format",
    status:
      "Whether the entries are loading, failed or done; default done. Entries on the page stay while it is running",
    onLoadMore:
      "Adds a button for earlier entries while hasMore is true, and runs when it is pressed",
    onRestore:
      "Adds Restore to each entry that can be taken back, and runs with its id once the person agrees. Return `{ error }`, or a promise of it, when the server refuses",
    operator: "The operator through which agents read the history",
    actionNoun:
      "What the history is called in the name of the agent's tool, such as OrderHistory; default History",
  },
  spoken: {
    "A change was taken back": {
      says: "changeHistory.restored",
      priority: "next",
      level: "quiet",
    },
    "A change was not taken back": {
      says: { holds: "The reason the app gives, or that it was not restored" },
      priority: "now",
      level: "quiet",
    },
  },
  markup: {
    html: `<div class="culmen-load-state culmen-change-history" role="region" aria-label="Order history" tabindex="-1" data-view="content"><div class="culmen-load-state__content">${group("day-2", "2026-03-12", "Thursday, March 12, 2026", first)}${group("day-1", "2026-03-11", "Wednesday, March 11, 2026", second + third)}</div></div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-kind", "data-long", "data-problem", "data-entry"],
  cssVars: [
    "--culmen-change-history-gap",
    "--culmen-change-history-removed",
    "--culmen-change-history-added",
  ],
  keyboard: {
    Tab: "move between the buttons",
    "Enter / Space": "show an entry whole, or ask before its values go back",
  },
  a11y: {
    role: "region",
    wcag: ["1.3.1", "1.3.2", "1.4.1", "1.4.3", "2.1.1", "2.4.3", "2.4.6", "4.1.2", "4.1.3"],
  },
  searchWords: [
    "audit log",
    "field history",
    "record history",
    "versions",
    "restore",
    "who changed",
  ],
  useWhen: [
    "The fields of a record change over time and people ask who changed one, when and from what",
    "People may take back a change that somebody made to a record",
  ],
  doNotUseWhen: [
    "Showing what an agent did, with new entries announced and an undo that runs out: use ActivityLog",
    "Showing events that change no field, such as a delivery or a milestone: use Timeline",
    "Keeping or undoing what an agent just changed: use ChangeReview",
    "Comparing two versions of a text or a file: use DiffView",
  ],
});
