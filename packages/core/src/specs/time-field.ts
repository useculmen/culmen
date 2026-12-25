import { clearAction } from "../action-data.ts";
import { fieldData, nameData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

const segment = (type: string, label: string, min: number, max: number) =>
  `<input class="culmen-time-field__segment" role="spinbutton" type="text" data-type="${type}" aria-label="${label}" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuetext="Empty" placeholder="––" size="2">`;

const literal = (text: string) =>
  `<span class="culmen-time-field__literal" data-type="literal" aria-hidden="true">${text}</span>`;

export default defineSpec({
  name: "TimeField",
  category: "forms",
  status: "beta",
  since: "0.3",
  summary:
    "A time of day inside a Field, entered one part at a time: hour, minute and, on a 12-hour clock, AM or PM. Digits fill a part and arrow keys step it.",
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    control: { element: "div" },
    segment: { element: "input" },
    literal: { element: "span" },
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
    min: { type: "string", holds: "The earliest time, as HH:MM" },
    max: { type: "string", holds: "The latest time, as HH:MM" },
    granularity: {
      type: "option",
      options: ["hour", "minute", "second"],
      holds: "The smallest unit a person can set",
    },
  },
  state: {
    value: { type: "string | null", holds: 'The time as 24-hour text such as "14:30", or null' },
  },
  actions: {
    ...clearAction,
    setValue: {
      summary: "Sets the time",
      inputs: {
        value: {
          type: "string",
          required: true,
          holds: "The time in 24 hours, as HH:MM or HH:MM:SS",
        },
      },
      effect: "change",
    },
  },
  other: {
    hourCycle: "Whether hours run to 12 or to 24; default the locale's",
    locale: "The locale that writes the time, such as de-DE; default LocaleProvider's",
  },
  markup: {
    html: `<div class="culmen-field"><label class="culmen-field__label" id="label" for="input"></label><div class="culmen-time-field" role="group" id="input" aria-labelledby="label" aria-describedby="description error">${segment("hour", "hour", 1, 12)}${literal(":")}${segment("minute", "minute", 0, 59)}${literal(" ")}${segment("dayPeriod", "AM/PM", 0, 1)}</div><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>`,
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      size: { on: ".culmen-time-field", name: "data-size" },
      required: ["data-required", { on: ".culmen-time-field__segment", name: "required" }],
      disabled: ["data-disabled", { on: ".culmen-time-field__segment", name: "disabled" }],
      invalid: ["data-invalid", { on: ".culmen-time-field__segment", name: "aria-invalid" }],
    },
  },
  dataAttributes: ["data-size", "data-required", "data-disabled", "data-invalid", "data-type"],
  cssVars: [
    "--culmen-time-field-bg",
    "--culmen-time-field-border",
    "--culmen-time-field-height",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {
    "0-9": "fill the focused part and move on when it is full",
    "ArrowUp / ArrowDown": "step the focused part",
    "ArrowLeft / ArrowRight": "move between parts",
    Backspace: "empty the focused part",
    Tab: "move through the parts, then out",
  },
  a11y: {
    role: "group",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  searchWords: ["time picker", "time input"],
  useWhen: ["The user enters a time of day, such as a meeting start or an opening hour"],
  doNotUseWhen: [
    "The user picks a date: use DatePicker",
    "The user enters a length of time, such as 90 minutes: use NumberField",
  ],
});
