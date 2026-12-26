import { fieldData, nameData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "SignaturePad",
  category: "forms",
  status: "beta",
  since: "0.5",
  summary:
    "Takes a signature drawn with a finger, pen or mouse, or typed as a name, with a label, help text and an error message.",
  behavior: [
    "A typed name is always offered, because drawing cannot be done with a keyboard.",
    "Undo and clear appear once there is something to remove.",
    "A drawn signature is kept as strokes, so it stays sharp at any size. signatureSvg from @culmen/core turns the value into an SVG picture, and a form submits that picture.",
    "An app that holds the value stores it as soon as it changes, because each stroke is added to the value given last.",
    "It records what the person drew. Whether that counts as a legal signature is for the app to settle.",
  ],
  parts: {
    root: { element: "fieldset" },
    label: { element: "legend" },
    description: { element: "p" },
    surface: { element: "div" },
    ink: { element: "svg" },
    prompt: { element: "span" },
    text: { element: "input" },
    value: { element: "input" },
    actions: { element: "div" },
    error: { element: "p" },
  },
  props: {
    required: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: { ...fieldData, ...nameData },
  state: {
    value: { type: "Signature | null", holds: "The drawn strokes or the typed name" },
  },
  needsApp: true,
  markup: {
    html: '<fieldset class="culmen-signature-pad" aria-labelledby="label" aria-describedby="description error"><legend class="culmen-signature-pad__label" id="label"></legend><p class="culmen-signature-pad__description" id="description"></p><div class="culmen-signature-pad__surface"><svg class="culmen-signature-pad__ink" viewBox="0 0 600 200" role="img" aria-label="Signature, empty"><path></path><path></path></svg><span class="culmen-signature-pad__prompt" aria-hidden="true">Sign here</span><input class="culmen-signature-pad__value" type="text" tabindex="-1" aria-hidden="true"></div><div class="culmen-signature-pad__actions"><button class="culmen-button" type="button" data-variant="ghost" data-size="sm"><span class="culmen-button__label">Type instead</span></button></div><p class="culmen-signature-pad__error" id="error"></p></fieldset>',
    slots: {
      label: ".culmen-signature-pad__label",
      description: ".culmen-signature-pad__description",
      error: ".culmen-signature-pad__error",
    },
    attributes: {
      required: ["data-required", { on: ".culmen-signature-pad__value", name: "required" }],
      disabled: ["data-disabled", "disabled"],
      invalid: "data-invalid",
    },
  },
  dataAttributes: ["data-required", "data-disabled", "data-invalid"],
  cssVars: ["--culmen-signature-pad-ink", "--culmen-signature-pad-border"],
  keyboard: {
    Tab: "move to typing a name instead, undo and clear",
    Enter: "press the focused button",
  },
  a11y: {
    role: "group",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "3.3.1", "3.3.2", "4.1.2"],
  },
  searchWords: ["sign", "e signature", "draw signature"],
  useWhen: ["A person confirms something with their signature, such as a delivery or an agreement"],
  doNotUseWhen: [
    "A tick is enough to agree: use Checkbox",
    "An agent asks before it acts: use ApprovalRequest",
  ],
});
