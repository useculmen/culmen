import { fieldData, nameData, periodLimitsData, placeholderData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "PeriodPicker",
  category: "forms",
  status: "beta",
  since: "0.7",
  summary:
    "A field for one month, quarter or year, which a person types or picks from a grid in a popover. Submits it as 2026-12, 2026-Q4 or 2026.",
  behavior: [
    "The text is read on Enter and when the field loses focus. A month can be typed as 2026-12, 12/2026, 12.2026, Dec 2026 or December 2026, with the names of the page's language. A quarter is 2026-Q4, Q4 2026 or 2026 Q4, and a year is 2026. An ISO date stands for the period it lies in.",
    "Text that is no period, or a period outside min and max, stays in the input, the value does not change and the field says so. An error from the app is shown instead when it has one.",
    "When min, max or unit changes so that refused text now stands for a period, the field stays invalid and asks to press Enter. Enter or leaving the field then takes it. A change of a prop alone does not call onValueChange.",
    "Emptying the text empties the field. With clearable, a button does it too while the field holds a period.",
    "Presets list quick choices, such as This quarter, beside the grid. Each has a label and a period.",
    "The popup loads when the button is first pointed at, focused or pressed. A press made while it loads still opens it.",
    "year is the year the popup shows. With unit year it is the first of the twelve years.",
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
    header: { element: "div" },
    previous: { element: "button" },
    heading: { element: "h2" },
    next: { element: "button" },
    grid: { element: "div" },
    row: { element: "div" },
    option: { element: "div" },
    description: { element: "p" },
    error: { element: "p" },
  },
  props: {
    unit: { type: ["month", "quarter", "year"], default: "month" },
    size: { type: ["sm", "md", "lg"], default: "md" },
    required: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: { ...fieldData, ...nameData, ...placeholderData, ...periodLimitsData },
  state: {
    value: { type: "string | null", holds: "The period, such as 2026-12, 2026-Q4 or 2026" },
    open: { type: "boolean", holds: "Whether the popup is open" },
    year: { type: "number", holds: "The year the popup shows, or the first of its twelve years" },
  },
  actions: {
    setValue: {
      summary: "Picks a period",
      inputs: {
        value: {
          type: "string",
          required: true,
          holds:
            "The period, as YYYY-MM, YYYY-Q1 to YYYY-Q4, or YYYY. Empty text empties the field",
        },
      },
      effect: "change",
    },
  },
  other: {
    locale:
      "The locale of the month names and the text in the field, such as de-DE; default LocaleProvider's, then the browser's",
    today:
      "The date whose period is marked as the current one, such as 2026-10-20; default the browser's date",
    presets: "Named periods listed beside the grid, each chosen with one press",
    clearable: "Adds a button that clears the chosen period; default false",
  },
  markup: {
    html: '<div class="culmen-field"><label class="culmen-field__label" id="label" for="input"></label><div class="culmen-date-picker culmen-period-picker"><input class="culmen-date-picker__input" type="text" id="input" autocomplete="off" spellcheck="false" aria-labelledby="label" aria-describedby="description error"><button class="culmen-button culmen-date-picker__trigger" type="button" aria-label="Choose month" aria-haspopup="dialog" aria-expanded="false" data-variant="ghost" data-size="sm"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="1.5"></rect><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3"></path></svg></button></div><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>',
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      unit: { on: ".culmen-period-picker", name: "data-unit" },
      size: { on: ".culmen-period-picker", name: "data-size" },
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
  dataAttributes: [
    "data-unit",
    "data-size",
    "data-required",
    "data-disabled",
    "data-invalid",
    "data-selected",
    "data-today",
  ],
  cssVars: [
    "--culmen-date-picker-bg",
    "--culmen-date-picker-border",
    "--culmen-date-picker-height",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {
    Enter: "in the input, read the typed period; on the button, open the popup; in the grid, pick",
    Space: "pick the focused period",
    "Alt+ArrowDown": "in the input, open the popup",
    ArrowLeft: "move to the previous period",
    ArrowRight: "move to the next period",
    ArrowUp: "move one row up, which is a year for quarters",
    ArrowDown: "move one row down, which is a year for quarters",
    Home: "move to the first period of the row",
    End: "move to the last period of the row",
    PageUp: "move a year back, or twelve years with unit year",
    PageDown: "move a year on, or twelve years with unit year",
    Escape: "close the popup and return focus to the button",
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
      "3.3.3",
      "4.1.2",
      "4.1.3",
    ],
  },
  useWhen: [
    "The person names a whole month, quarter or year, such as the month of a report or the year of a tax return",
  ],
  doNotUseWhen: [
    "A day matters: use DatePicker",
    "Picking a start and an end date: use DateRangePicker",
    "There are only a few periods to pick from, such as the last three quarters: use Select",
  ],
});
