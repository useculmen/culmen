import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "ModelPicker",
  category: "conversation",
  status: "beta",
  since: "0.5",
  summary:
    "A small button that shows the chosen model and opens a list to choose another, or several. The list groups models by provider and says what each can do.",
  behavior: [
    "The list starts with a search field when there are more than seven models. It matches the name, the provider, the description and the abilities. A name with letters left out is found from three letters, and an exact match or one at the start comes first.",
    "With `multiple`, the list stays open while models are picked, and the button shows how many are chosen.",
    "The list loads when the pointer or focus first reaches the button, so a page that never opens it does not pay for it.",
    "It fits in the `start` or `end` of PromptEditor.",
  ],
  parts: {
    root: { element: "button" },
    value: { element: "span" },
    content: { element: "div" },
    item: { element: "div" },
    name: { element: "span" },
    description: { element: "span" },
    abilities: { element: "span" },
    ability: { element: "span" },
  },
  props: {
    size: { type: ["sm", "md"], default: "md" },
    disabled: { type: "boolean", default: false },
  },
  data: {
    models: {
      type: "list",
      required: true,
      of: {
        value: { type: "string", required: true, holds: "The value the model stands for" },
        label: { type: "string", required: true, holds: "The name of the model" },
        provider: { type: "string", holds: "Who runs the model. Models are grouped by it" },
        description: { type: "string", holds: "What the model is good at, in a few words" },
        abilities: {
          type: "list",
          of: "string",
          holds: "What the model can do, such as Images or Web search",
        },
        disabled: { type: "boolean", holds: "Whether the model cannot be chosen" },
      },
      holds: "The models, in order",
    },
    multiple: { type: "boolean", holds: "Whether several models can be chosen" },
  },
  state: {
    value: {
      type: "string | string[] | null",
      holds: "The value of the chosen model, or a list of values with multiple",
    },
  },
  needsApp: true,
  markup: {
    html: '<button class="culmen-model-picker" type="button" aria-haspopup="listbox" aria-expanded="false" aria-label="Model: Swift"><span class="culmen-model-picker__value">Swift</span></button>',
    slots: {},
    attributes: { size: "data-size", disabled: "disabled" },
  },
  dataAttributes: ["data-size", "data-highlighted", "data-selected", "data-disabled"],
  cssVars: ["--culmen-model-picker-height"],
  keyboard: {
    "Enter / Space": "open the list, or choose the highlighted model",
    "ArrowDown / ArrowUp": "open the list, or highlight the next or previous model",
    "Home / End": "highlight the first or last model",
    Escape: "close the list and return to the button",
    "Printable characters": "search, or highlight the next model that starts with the typed text",
  },
  a11y: {
    role: "button",
    wcag: ["1.3.1", "1.4.3", "2.1.1", "2.4.3", "2.4.7", "2.5.3", "2.5.8", "4.1.2"],
  },
  searchWords: ["model selector", "llm selector"],
  useWhen: [
    "The person chooses which model responds, next to the prompt or in the header of a chat",
    "One prompt goes to several models at once: set multiple, and show the responses in ResponseCompare",
  ],
  doNotUseWhen: [
    "Choosing anything else from a list: use Select",
    "A form asks for a model with a label, help text or an error: use Select",
  ],
});
