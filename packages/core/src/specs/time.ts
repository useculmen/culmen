import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Time",
  category: "data-display",
  status: "beta",
  since: "0.7",
  summary:
    "A date or a time in the person's language and time zone, or how long ago it was, with the full form as its title.",
  behavior: [
    "A value written as YYYY-MM-DD is a calendar day. It reads the same in every time zone, and `time` and `date-time` show its date alone.",
    "`relative` and `day` follow the clock of the browser on one shared timer, which stops while the tab is hidden. The change is never announced.",
    "A server render and the first paint of a hydrated page show the absolute form, in UTC when no `timeZone` is given.",
    "A value that is no date draws nothing.",
    "`useFormat` writes in the time zone of the machine it runs on. Pass `timeZone` to it for a text that a server also renders.",
  ],
  parts: { root: { element: "time" } },
  props: {
    format: {
      type: ["date", "date-long", "time", "date-time", "day", "relative"],
      default: "date",
    },
  },
  data: {
    value: {
      type: "string",
      required: true,
      holds: "The moment as an ISO 8601 date and time with its offset, or a day as YYYY-MM-DD",
    },
    format: {
      type: "option",
      options: ["date", "date-long", "time", "date-time", "day", "relative"],
      holds: "How the person reads it",
    },
    timeZone: {
      type: "string",
      holds: "An IANA time zone, such as Europe/Paris, in place of the person's own",
    },
  },
  markup: {
    html: '<time class="culmen-time" datetime="2027-01-14" title="Thursday, January 14, 2027">Jan 14, 2027</time>',
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: [],
  keyboard: {},
  a11y: { role: "time", wcag: ["1.3.1", "1.4.3", "3.1.2"] },
  useWhen: [
    "Showing when something happened or is due, in running text, a table or a list",
    "Showing how long ago it happened: set format to relative",
  ],
  doNotUseWhen: [
    "The person picks a date: use DatePicker or TimeField",
    "A history of events in order: use Timeline",
    "Formatting a date inside other text or an attribute: use useFormat",
  ],
});
