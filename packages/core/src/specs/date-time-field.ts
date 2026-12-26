import { fieldData, nameData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

const segment = (type: string, label: string, min: number, max: number) =>
  `<input class="culmen-time-field__segment" role="spinbutton" type="text" data-type="${type}" aria-label="${label}" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuetext="Empty" placeholder="––" size="2">`;

const literal = (text: string) =>
  `<span class="culmen-time-field__literal" data-type="literal" aria-hidden="true">${text}</span>`;

const field = (id: string, label: string, control: string) =>
  `<div class="culmen-field"><label class="culmen-field__label" id="${id}-label" for="${id}"><span class="culmen-visually-hidden">${label}</span></label>${control}</div>`;

const date = field(
  "date",
  "Date",
  '<div class="culmen-date-picker"><input class="culmen-date-picker__input" type="text" id="date" aria-labelledby="date-label"><button class="culmen-button culmen-date-picker__trigger" type="button" id="trigger" aria-label="Choose date" aria-haspopup="dialog" aria-expanded="false" data-variant="ghost" data-size="sm"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="1.5"></rect><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3"></path></svg></button></div>',
);

const time = field(
  "time",
  "Time",
  `<div class="culmen-time-field" role="group" id="time" aria-labelledby="time-label">${segment("hour", "hour", 1, 12)}${literal(":")}${segment("minute", "minute", 0, 59)}${literal(" ")}${segment("dayPeriod", "AM/PM", 0, 1)}</div>`,
);

const inputs = ".culmen-date-picker__input, .culmen-time-field__segment";
const parts = ".culmen-date-time-field .culmen-field";

export default defineSpec({
  name: "DateTimeField",
  category: "forms",
  status: "beta",
  since: "0.7",
  summary:
    "One moment, entered as a date and a time side by side under one label. Its value is an instant in UTC, shown in the time zone of the browser or in one the app names.",
  behavior: [
    "The value is an ISO instant that ends in Z. It is null until both the date and the time are filled, and again while they name no moment the field accepts.",
    "A typed day outside min and max, or text that is no date, stays on the screen with an error and makes the value null. The time stays too.",
    "When focus leaves the field with only one of the two filled, it asks for the other one.",
    "A time that the clocks skip on that day stays as entered, and the field asks for another one. A time that comes twice is the first one until the person chooses the second.",
    "The date limits follow min and max in the shown time zone, and the exact limits hold for the date and the time together, also across midnight. The minute that min falls in counts as allowed.",
    "What a person entered stays while the value is null. Once the app gives another value, the field shows that value and forgets the rest.",
    "Without timeZone, a server cannot know the zone of the browser. The date and the time stay empty until the page runs, and a form still submits the value.",
    "Say in the description which zone the field shows when it may not be the person's own.",
    "An agent sets the date and the time as two controls in the section that the label names.",
    "A form gets one entry under name, with the same text as the value.",
  ],
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    controls: { element: "div" },
    value: { element: "input" },
    note: { element: "p" },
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
    timeZone: {
      type: "string",
      holds: "The time zone the field shows, such as Asia/Kolkata. The browser's own without it",
    },
    min: { type: "string", holds: "The earliest moment, as an ISO instant" },
    max: { type: "string", holds: "The latest moment, as an ISO instant" },
    clearable: { type: "boolean", holds: "Whether a button empties the date and the time" },
  },
  state: {
    value: {
      type: "string | null",
      holds: "The moment as an ISO instant such as 2026-10-14T09:30:00.000Z, or null",
    },
  },
  other: {
    hourCycle: "Whether hours run to 12 or to 24; default the locale's",
    locale: "The locale that writes the date and the time, such as de-DE; default LocaleProvider's",
  },
  markup: {
    html: `<div class="culmen-field"><label class="culmen-field__label" id="label" for="group"></label><div class="culmen-date-time-field" role="group" id="group" aria-labelledby="label" aria-describedby="description error"><div class="culmen-date-time-field__controls">${date}${time}<input class="culmen-date-time-field__value" type="text" tabindex="-1" autocomplete="off" aria-hidden="true"></div></div><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>`,
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      size: {
        on: ".culmen-date-time-field, .culmen-date-picker, .culmen-time-field",
        name: "data-size",
      },
      required: [
        "data-required",
        { on: parts, name: "data-required" },
        { on: inputs, name: "required" },
      ],
      disabled: [
        "data-disabled",
        { on: parts, name: "data-disabled" },
        { on: "input, button", name: "disabled" },
      ],
      invalid: [
        "data-invalid",
        { on: parts, name: "data-invalid" },
        { on: inputs, name: "aria-invalid" },
      ],
    },
  },
  dataAttributes: ["data-size", "data-required", "data-disabled", "data-invalid"],
  cssVars: ["--culmen-date-time-field-gap", "--culmen-field-gap", "--culmen-field-error-fg"],
  keyboard: {
    Tab: "move through the date, its calendar button and the parts of the time",
    Enter: "in the date, read the typed date; on the button, open the calendar",
    "0-9": "fill the focused part of the time and move on when it is full",
    "ArrowUp / ArrowDown": "step the focused part of the time",
    Backspace: "empty the focused part of the time",
    Escape: "close the calendar and return focus to its button",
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
    ],
  },
  useWhen: [
    "The user enters one moment, such as when a meeting starts, a job runs or a change goes live",
  ],
  doNotUseWhen: [
    "Only the day matters: use DatePicker",
    "Only the time of day matters, whatever the day: use TimeField",
    "The user picks a first and a last day: use DateRangePicker",
  ],
});
