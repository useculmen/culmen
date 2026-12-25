import { choiceAction } from "../action-data.ts";
import { choicesData, fieldData, nameData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

const segment = (value: string, label: string, disabled = false) =>
  `<label class="culmen-segmented-control__item"${disabled ? " data-disabled" : ""}><input class="culmen-segmented-control__input" type="radio" name="plan" value="${value}"${disabled ? " disabled" : ""} aria-invalid="false"><span class="culmen-segmented-control__text">${label}</span></label>`;

export default defineSpec({
  name: "SegmentedControl",
  category: "forms",
  status: "beta",
  since: "0.4",
  summary:
    "Picks exactly one of two to five short options shown side by side in one bar, such as a list or board view, with a change that shows at once.",
  behavior: [
    "The segments are native radio buttons, so the choice works in a form and before scripts load.",
    "Every segment is as wide as the widest one. A long label wraps instead of widening the page.",
    "With labelHidden the label is only read out, for a view switcher whose meaning is clear on screen.",
  ],
  parts: {
    root: { element: "fieldset" },
    label: { element: "legend" },
    description: { element: "p" },
    items: { element: "div" },
    item: { element: "label" },
    input: { element: "input" },
    text: { element: "span" },
    error: { element: "p" },
  },
  props: {
    size: { type: ["sm", "md", "lg"], default: "md" },
    labelHidden: { type: "boolean", default: false },
    required: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: { ...fieldData, ...nameData, ...choicesData },
  state: {
    value: { type: "string | null", holds: "The value of the picked segment" },
  },
  actions: choiceAction,
  markup: {
    html: `<fieldset class="culmen-segmented-control" role="radiogroup" aria-labelledby="label" aria-describedby="description error"><legend class="culmen-segmented-control__label" id="label"></legend><p class="culmen-segmented-control__description" id="description"></p><div class="culmen-segmented-control__items">${segment("free", "Free")}${segment("pro", "Pro")}${segment("enterprise", "Enterprise", true)}</div><p class="culmen-segmented-control__error" id="error"></p></fieldset>`,
    slots: {
      label: ".culmen-segmented-control__label",
      description: ".culmen-segmented-control__description",
      error: ".culmen-segmented-control__error",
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
    "--culmen-segmented-control-height",
    "--culmen-segmented-control-bg",
    "--culmen-segmented-control-border",
    "--culmen-segmented-control-checked-bg",
    "--culmen-segmented-control-checked-border",
  ],
  keyboard: {
    Tab: "move into the control, to the picked segment or the first one",
    ArrowRight: "pick the next segment",
    ArrowDown: "pick the next segment",
    ArrowLeft: "pick the previous segment",
    ArrowUp: "pick the previous segment",
    Space: "pick the focused segment",
  },
  a11y: {
    role: "radiogroup",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  searchWords: ["segmented tabs", "button toggle", "view switcher"],
  useWhen: [
    "The person switches between two to five views or settings and sees the result at once, such as list and board",
    "A form asks for one of a few short options and space is tight",
  ],
  doNotUseWhen: [
    "The options are long or need a description: use RadioGroup",
    "There are more than five options: use Select",
    "Each option shows its own panel of content: use Tabs",
    "Several options can be on, or none: use ToggleGroup",
  ],
});
