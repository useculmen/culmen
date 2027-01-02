import { timelineData } from "../engines/time/events.ts";
import { defineSpec } from "../spec.ts";

const event = (tone: string, title: string, time: string, clock: string, description?: string) =>
  `<li class="culmen-timeline__event" data-tone="${tone}"><span class="culmen-timeline__marker" aria-hidden="true"></span><span class="culmen-timeline__title">${title}</span><time class="culmen-timeline__time" datetime="${time}">${clock}</time>${description ? `<span class="culmen-timeline__description">${description}</span>` : ""}</li>`;

const group = (id: string, date: string, label: string, events: string) =>
  `<div class="culmen-timeline__group"><time class="culmen-timeline__heading" id="${id}" datetime="${date}">${label}</time><ol class="culmen-timeline__events" role="list" aria-labelledby="${id}">${events}</ol></div>`;

export default defineSpec({
  name: "Timeline",
  category: "data-display",
  status: "beta",
  since: "0.4",
  summary:
    "The dated events of one record, such as an order or a contract, in a list grouped by day or month.",
  behavior: [
    "Events keep the order they are given in, so an app chooses newest or oldest first",
    "Dates follow timeZone, which is UTC unless it is set, so a server and a browser show the same day",
    "An event with a date and no time shows no clock time. Text that is not a date is shown as it is",
  ],
  parts: {
    root: { element: "div" },
    group: { element: "div" },
    heading: { element: "time" },
    events: { element: "ol" },
    event: { element: "li" },
    marker: { element: "span" },
    title: { element: "span" },
    time: { element: "time" },
    description: { element: "span" },
  },
  props: {
    groupBy: { type: ["day", "month", "none"], default: "day" },
  },
  data: {
    ...timelineData,
    timeZone: {
      type: "string",
      holds: "The time zone of the days and clock times, such as Europe/Berlin",
    },
  },
  markup: {
    html: `<div class="culmen-timeline" role="group">${group("day-2", "2026-08-20", "Thursday, August 20, 2026", event("success", "Delivered", "2026-08-20T14:05Z", "2:05 PM", "Signed for at the front desk") + event("danger", "Delivery failed", "2026-08-20T09:40Z", "9:40 AM", "Nobody was at the address"))}${group("day-1", "2026-08-19", "Wednesday, August 19, 2026", event("neutral", "Order placed", "2026-08-19T16:30Z", "4:30 PM"))}</div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-tone"],
  cssVars: ["--culmen-timeline-marker-size", "--culmen-timeline-rail"],
  keyboard: {},
  a11y: { role: "group", wcag: ["1.3.1", "1.3.2", "1.4.1", "1.4.3", "1.4.11"] },
  searchWords: ["event history", "history", "milestones"],
  useWhen: [
    "The history of one record: what happened to an order, a contract or a customer, and when",
    "Dated events still to come beside past ones, such as the milestones of a project",
  ],
  doNotUseWhen: [
    "Showing which fields of a record changed, by whom and from what to what: use ChangeHistory",
    "Showing what an agent is doing now, with new entries announced: use ActivityLog",
    "Showing where a person is in a process with a fixed number of steps: use Stepper",
    "Comparing or sorting events by their fields: use DataTable",
  ],
});
