import { fieldData, nameData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "RepeatField",
  category: "forms",
  status: "beta",
  since: "0.7",
  summary:
    "A field for how often something repeats, such as every second Tuesday until June. It says the rule in words and submits it as RRULE text.",
  behavior: [
    "The value is a rule of RFC 5545 without the prefix, such as FREQ=WEEKLY;INTERVAL=2;BYDAY=TU, or nothing when it does not repeat. It covers days, weeks, months and years, one place in the month such as day 12 or the second Tuesday, and an end by date or by count.",
    "A rule with other parts shows as Custom. It stays exactly as it is until the person picks something else.",
    "Give it start, the date or time of the first occurrence. Months and years then offer what is true of that day, and the rule leaves out what the start already says, so it follows when the start changes. Without start it begins with today and writes every part out.",
    "The start is always the first occurrence, also when the rule names other days.",
    "An end date is written as a date when start is a date, and as the end of that day in timeZone when start has a time. timeZone is the time zone of the browser unless it is set, and UTC for a start that ends in Z.",
    "It holds no time of day. Put a TimeField beside it when the time matters.",
    "At least one weekday stays pressed. An emptied number or end date goes back to the last one.",
  ],
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    control: { element: "div" },
    row: { element: "div" },
    weekdays: { element: "div" },
    summary: { element: "output" },
    description: { element: "p" },
    error: { element: "p" },
  },
  props: {
    size: { type: ["sm", "md", "lg"], default: "md" },
    required: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: {
    ...fieldData,
    ...nameData,
    start: {
      type: "string",
      holds: "When it first happens, as YYYY-MM-DD or an ISO date and time",
    },
    timeZone: { type: "string", holds: "The time zone it repeats in, such as Europe/Berlin" },
  },
  state: {
    value: {
      type: "string | null",
      holds: "The rule, such as FREQ=WEEKLY;BYDAY=TU, or nothing when it does not repeat",
    },
  },
  actions: {
    setValue: {
      summary:
        "Picks how often it repeats. The interval, the days and the end have their own controls",
      inputs: {
        value: {
          type: "option",
          options: ["", "day", "week", "month", "year"],
          required: true,
          holds: "The unit it repeats by. Empty text stops the repeat",
        },
      },
      effect: "change",
    },
  },
  other: {
    locale:
      "The locale of the words, dates and numbers, such as de-DE; default LocaleProvider's, then the browser's",
    weekStartsOn: "The first day of a week, 0 for Sunday; default 1, Monday",
  },
  spoken: {
    "The rule changes": {
      says: { holds: "The rule in words" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<div class="culmen-field"><label class="culmen-field__label" id="label" for="control"></label><div class="culmen-repeat-field" role="group" aria-labelledby="label"><div class="culmen-native-select" data-choices="Does not repeat&#10;Daily&#10;Weekly&#10;Monthly&#10;Yearly"><select class="culmen-native-select__input" id="control" aria-labelledby="label" aria-describedby="description error" aria-invalid="false"><option value="">Does not repeat</option><option value="day">Daily</option><option value="week">Weekly</option><option value="month">Monthly</option><option value="year">Yearly</option></select></div><output class="culmen-repeat-field__summary" aria-live="polite"></output></div><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>',
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      size: [
        { on: ".culmen-repeat-field", name: "data-size" },
        { on: ".culmen-native-select", name: "data-size" },
      ],
      required: ["data-required", { on: "select", name: "required" }],
      disabled: ["data-disabled", { on: "select", name: "disabled" }],
      invalid: ["data-invalid", { on: "select", name: "aria-invalid" }],
    },
  },
  dataAttributes: ["data-size", "data-required", "data-disabled", "data-invalid"],
  cssVars: ["--culmen-repeat-field-gap", "--culmen-field-gap", "--culmen-field-error-fg"],
  keyboard: {
    Tab: "move from one control to the next. The weekdays are one stop",
    "Arrow keys": "change the choice of a list or a number, or move between the weekdays",
    Space: "press or release the focused weekday",
  },
  a11y: {
    role: "group",
    wcag: [
      "1.3.1",
      "1.4.3",
      "1.4.10",
      "1.4.11",
      "2.1.1",
      "2.4.3",
      "2.4.7",
      "2.5.8",
      "3.3.1",
      "3.3.2",
      "4.1.2",
      "4.1.3",
    ],
  },
  searchWords: ["recurrence", "recurring", "rrule", "cron", "frequency"],
  useWhen: [
    "A person sets how often an event, a report or an agent's run comes back",
    "The app stores or sends repeats as calendar rules",
  ],
  doNotUseWhen: [
    "There are only a few fixed rhythms, such as weekly or monthly: use Select or RadioGroup",
    "Picking one date or a range: use DatePicker or DateRangePicker",
    "Rules with several times a day or several dates a month: use a field of your own, or a TextField for the rule",
  ],
});
