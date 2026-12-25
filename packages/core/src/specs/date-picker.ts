import { calendarActions, dateAction } from "../action-data.ts";
import { dateLimitsData, fieldData, nameData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "DatePicker",
  category: "forms",
  status: "beta",
  since: "0.2",
  summary:
    "A date text input inside a Field, with a button that opens a Calendar in a popover. Reads a date typed in the page's language and submits it as an ISO date.",
  behavior: [
    "On a small touch screen the calendar opens as a sheet from the bottom edge, with larger days.",
    "Text that is no date, or a date outside min and max, stays in the input, the value does not change and the field says so. An error from the app is shown instead when it has one.",
    "Presets list quick choices, such as Today, beside the calendar. Each has a label and an ISO date.",
    "With monthMenus, the calendar jumps to a month and a year from menus. With clearable, a button empties the field while it holds a date.",
  ],
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    control: { element: "div" },
    input: { element: "input" },
    trigger: { element: "button" },
    clear: { element: "button" },
    content: { element: "div" },
    presets: { element: "div" },
    description: { element: "p" },
    error: { element: "p" },
  },
  props: {
    size: { type: ["sm", "md", "lg"], default: "md" },
    required: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: { ...fieldData, ...nameData, ...dateLimitsData },
  state: {
    value: { type: "string | null", holds: "The chosen date" },
    open: { type: "boolean", holds: "Whether the calendar popup is open" },
    month: { type: "string", holds: "The first month the calendar shows, such as 2026-10" },
  },
  actions: { ...calendarActions, ...dateAction },
  other: {
    locale:
      "The locale of the month and weekday names and the date format, such as de-DE; default LocaleProvider's, then the page's lang, then the browser's",
    weekStartsOn: "The first day of the week, 0 for Sunday; default the locale's",
    today:
      "The date marked as today, such as 2026-10-20, also the starting month when nothing sets one; default the browser's date",
    months: "How many months show side by side; default 1, or 2 in DateRangePicker",
    presets: "Named dates listed beside the calendar, each chosen with one press",
    monthMenus: "Adds menus that pick the month and year; default false",
    clearable: "Adds a button that clears the chosen date; default false",
  },
  markup: {
    html: '<div class="culmen-field"><label class="culmen-field__label" id="label" for="input"></label><div class="culmen-date-picker"><input class="culmen-date-picker__input" type="text" id="input" aria-labelledby="label" aria-describedby="description error"><button class="culmen-button culmen-date-picker__trigger" type="button" id="trigger" aria-label="Choose date" aria-haspopup="dialog" aria-expanded="false" data-variant="ghost" data-size="sm"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="1.5"></rect><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3"></path></svg></button></div><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>',
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      size: { on: ".culmen-date-picker", name: "data-size" },
      required: ["data-required", { on: "input", name: "required" }],
      disabled: [
        "data-disabled",
        { on: "input", name: "disabled" },
        { on: "button", name: "disabled" },
      ],
      invalid: ["data-invalid", { on: "input", name: "aria-invalid" }],
    },
    forward: "input",
  },
  dataAttributes: ["data-size", "data-required", "data-disabled", "data-invalid", "data-open"],
  cssVars: [
    "--culmen-date-picker-bg",
    "--culmen-date-picker-border",
    "--culmen-date-picker-height",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {
    Enter: "in the input, read the typed date; on the button, open the calendar",
    ArrowDown: "move the calendar focus to the same day next week",
    ArrowUp: "move the calendar focus to the same day last week",
    ArrowLeft: "move the calendar focus to the previous day",
    ArrowRight: "move the calendar focus to the next day",
    PageUp: "show the previous month",
    PageDown: "show the next month",
    Escape: "close the calendar and return focus to the button",
  },
  a11y: {
    role: "dialog",
    wcag: [
      "1.3.1",
      "1.4.3",
      "1.4.11",
      "2.1.1",
      "2.4.3",
      "2.4.7",
      "2.5.8",
      "3.3.1",
      "3.3.2",
      "4.1.2",
    ],
  },
  searchWords: ["date input", "date field", "calendar input"],
  useWhen: [
    "The user enters one date that may be far from today, such as a due date or a birth date, and may type it or pick it",
  ],
  doNotUseWhen: [
    "The calendar should stay visible on the page: use Calendar",
    "Picking a start and an end date: use DateRangePicker",
    "Picking several dates in a layout with room for them: use Calendar with mode multiple",
  ],
});
