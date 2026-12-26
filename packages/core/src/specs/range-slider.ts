import { numberAction } from "../action-data.ts";
import { fieldData, nameData, rangeData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

const thumb = (label: string) =>
  `<input class="culmen-range-slider__input" type="range" aria-label="${label}">`;

export default defineSpec({
  name: "RangeSlider",
  category: "forms",
  status: "beta",
  since: "0.2",
  summary:
    "Picks a range between limits with two native range inputs on one track, a start and an end that cannot pass each other, with the range shown beside it.",
  parts: {
    root: { element: "fieldset" },
    label: { element: "legend" },
    description: { element: "p" },
    control: { element: "div" },
    track: { element: "div" },
    input: { element: "input" },
    value: { element: "output" },
    error: { element: "p" },
  },
  props: {
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: {
    ...fieldData,
    ...nameData,
    ...rangeData,
    startLabel: { type: "string", holds: "The accessible name of the lower thumb" },
    endLabel: { type: "string", holds: "The accessible name of the upper thumb" },
  },
  state: {
    value: { type: "readonly [number, number]", holds: "The start and end of the selected range" },
  },
  actions: numberAction,
  other: {
    format: "Intl.NumberFormat options for how the values are written, such as a currency",
    locale: "The locale that writes the number, such as de-DE; default LocaleProvider's",
  },
  markup: {
    html: `<fieldset class="culmen-range-slider" aria-labelledby="label" aria-describedby="description error"><legend class="culmen-range-slider__label" id="label"></legend><p class="culmen-range-slider__description" id="description"></p><div class="culmen-range-slider__control"><div class="culmen-range-slider__track">${thumb("Minimum")}${thumb("Maximum")}</div><output class="culmen-range-slider__value"></output></div><p class="culmen-range-slider__error" id="error"></p></fieldset>`,
    slots: {
      label: ".culmen-range-slider__label",
      description: ".culmen-range-slider__description",
      error: ".culmen-range-slider__error",
    },
    attributes: {
      disabled: ["data-disabled", "disabled"],
      invalid: ["data-invalid", { on: "input", name: "aria-invalid" }],
    },
  },
  dataAttributes: ["data-disabled", "data-invalid"],
  cssVars: [
    "--culmen-range-slider-fill",
    "--culmen-range-slider-track",
    "--culmen-range-slider-thumb-size",
    "--culmen-range-slider-start",
    "--culmen-range-slider-end",
  ],
  keyboard: {
    Tab: "move to the start thumb, then the end thumb",
    ArrowRight: "step the focused thumb up, or down in right-to-left text",
    ArrowUp: "step the focused thumb up",
    ArrowLeft: "step the focused thumb down, or up in right-to-left text",
    ArrowDown: "step the focused thumb down",
    PageUp: "step the focused thumb up by a larger amount",
    PageDown: "step the focused thumb down by a larger amount",
    Home: "move the focused thumb to its lowest value",
    End: "move the focused thumb to its highest value",
  },
  a11y: {
    role: "group",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.7", "2.5.8", "3.3.2", "4.1.2"],
  },
  searchWords: ["dual slider", "min max", "price range"],
  useWhen: ["The user narrows a list to values between two limits, such as a price or date range"],
  doNotUseWhen: [
    "One value is enough: use Slider",
    "The exact limits matter: use two NumberFields",
  ],
});
