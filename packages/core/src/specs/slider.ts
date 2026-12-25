import { numberAction } from "../action-data.ts";
import { fieldData, nameData, rangeData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Slider",
  category: "forms",
  status: "beta",
  since: "0.2",
  summary:
    "A native range input inside a Field that picks a number between limits by dragging or with the keyboard, with the value shown beside it.",
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    control: { element: "div" },
    input: { element: "input" },
    value: { element: "output" },
    description: { element: "p" },
    error: { element: "p" },
  },
  props: {
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: { ...fieldData, ...nameData, ...rangeData },
  state: {
    value: { type: "number", holds: "The slider value" },
  },
  actions: numberAction,
  other: {
    format: "Intl.NumberFormat options for how the value is written, such as a currency",
    locale: "The locale that writes the number, such as de-DE; default LocaleProvider's",
  },
  markup: {
    html: '<div class="culmen-field"><label class="culmen-field__label" id="label" for="input"></label><div class="culmen-slider"><input class="culmen-slider__input" type="range" id="input" aria-labelledby="label" aria-describedby="description error"><output class="culmen-slider__value" for="input"></output></div><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>',
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      disabled: ["data-disabled", { on: "input", name: "disabled" }],
      invalid: ["data-invalid", { on: "input", name: "aria-invalid" }],
    },
    forward: "input",
  },
  dataAttributes: ["data-disabled", "data-invalid"],
  cssVars: [
    "--culmen-slider-fill",
    "--culmen-slider-track",
    "--culmen-slider-thumb-size",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {
    ArrowRight: "step up, or down in right-to-left text",
    ArrowUp: "step up",
    ArrowLeft: "step down, or up in right-to-left text",
    ArrowDown: "step down",
    PageUp: "step up by a larger amount",
    PageDown: "step down by a larger amount",
    Home: "go to the minimum",
    End: "go to the maximum",
  },
  a11y: {
    role: "slider",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.7", "2.5.8", "3.3.2", "4.1.2"],
  },
  searchWords: ["range input"],
  useWhen: [
    "The user sets a value roughly within a range and sees the effect, such as volume, opacity or a price ceiling",
  ],
  doNotUseWhen: [
    "The exact number matters: use NumberField",
    "Picking from a few named options: use RadioGroup",
  ],
});
