import { choiceAction } from "../action-data.ts";
import { fieldData, nameData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

const star = (value: number) =>
  `<input class="culmen-rating__star" type="radio" name="score" value="${value}" aria-label="${value} star${value === 1 ? "" : "s"}" aria-invalid="false">`;

export default defineSpec({
  name: "Rating",
  category: "forms",
  status: "beta",
  since: "0.4",
  summary:
    "Asks for a score in stars, or shows one such as an average, with a label, help text and an error message.",
  behavior: [
    "The stars are native radio buttons, so the score works in a form and before scripts load.",
    "Pointing at a star previews its score. A press sets it, and pressing the same star again clears it unless a score is required.",
    "With readOnly it is one image with its score as text, takes no focus and can fill part of a star, such as 4.2.",
    "Set --culmen-rating-shape and --culmen-rating-outline to mask images to draw another shape than a star.",
  ],
  parts: {
    root: { element: "fieldset" },
    label: { element: "legend" },
    description: { element: "p" },
    items: { element: "div" },
    star: { element: "input" },
    score: { element: "span" },
    error: { element: "p" },
  },
  props: {
    size: { type: ["sm", "md", "lg"], default: "md" },
    labelHidden: { type: "boolean", default: false },
    required: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: {
    ...fieldData,
    ...nameData,
    max: { type: "number", holds: "The number of stars. Five unless given" },
    readOnly: { type: "boolean", holds: "Whether it only shows a score, such as an average" },
  },
  state: { value: { type: "number | null", holds: "The score, or null while there is none" } },
  actions: choiceAction,
  markup: {
    html: `<fieldset class="culmen-rating" role="radiogroup" aria-labelledby="label" aria-describedby="description error"><legend class="culmen-rating__label" id="label"></legend><p class="culmen-rating__description" id="description"></p><div class="culmen-rating__items">${[1, 2, 3, 4, 5].map(star).join("")}</div><p class="culmen-rating__error" id="error"></p></fieldset>`,
    slots: {
      label: ".culmen-rating__label",
      description: ".culmen-rating__description",
      error: ".culmen-rating__error",
    },
    attributes: {
      size: "data-size",
      labelHidden: "data-label-hidden",
      required: ["data-required", "aria-required", { on: "input", name: "required" }],
      disabled: ["data-disabled", "disabled"],
      invalid: ["data-invalid", "aria-invalid"],
    },
    forward: "input",
  },
  dataAttributes: [
    "data-size",
    "data-label-hidden",
    "data-required",
    "data-disabled",
    "data-invalid",
  ],
  cssVars: [
    "--culmen-rating-size",
    "--culmen-rating-fill",
    "--culmen-rating-empty",
    "--culmen-rating-shape",
    "--culmen-rating-outline",
  ],
  keyboard: {
    Tab: "move to the picked star, or the first one",
    ArrowRight: "pick one star more",
    ArrowUp: "pick one star less",
    ArrowLeft: "pick one star less",
    ArrowDown: "pick one star more",
    Space: "pick the focused star, or clear the score when it is already picked",
  },
  a11y: {
    role: "radiogroup",
    wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.2", "4.1.2"],
  },
  searchWords: ["stars", "star rating", "review score"],
  useWhen: [
    "The person judges something on a short scale, such as a product or an answer",
    "A list shows an average score at a glance: set readOnly",
  ],
  doNotUseWhen: [
    "The answer is yes or no, such as helpful or not: use ToggleGroup",
    "The number is an amount rather than a judgment: use NumberField or Slider",
    "The options need words: use RadioGroup",
  ],
});
