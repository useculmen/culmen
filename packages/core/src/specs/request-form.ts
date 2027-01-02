import { formFieldTypes } from "../request-form.ts";
import { defineSpec } from "../spec.ts";

const radio = (value: string, label: string) =>
  `<label class="culmen-radio-group__item"><input class="culmen-radio-group__input" type="radio" name="field-1" value="${value}" required aria-invalid="false"><span class="culmen-radio-group__text">${label}</span></label>`;

const button = (part: string, type: string, variant: string, label: string) =>
  `<button class="culmen-button culmen-request-form__${part}" data-variant="${variant}" data-size="sm" type="${type}"><span class="culmen-button__label">${label}</span></button>`;

export default defineSpec({
  name: "RequestForm",
  category: "agents",
  status: "beta",
  since: "0.6",
  summary: "Lets an agent stop and ask the person for several values at once before it carries on.",
  behavior: [
    "The agent describes each field by its type, and the form draws the control that fits. One choice shows as radio buttons up to six options, or when an option has a `description`, and as a select otherwise. An optional choice also offers No answer.",
    "The answer holds each value under the name of its field, as text, a number, true or false, or a list. A date is text such as 2027-01-15, and a date with a time is text in UTC. The person sees and enters a time in their own time zone. A time they leave alone goes back exactly as the agent wrote it. An optional field left empty is not in the answer. When the person clears a text or the choices that the agent filled in, the answer has an empty text or an empty list. When the limits of the field do not allow that, the field is not in the answer.",
    "A date field draws a DatePicker, which loads when a form first shows one. Until then the browser's own date field stands there, and a date entered in it stays.",
    "A field starts from its `value`, which the agent can suggest. A text of several lines gets a larger field.",
    "Submit checks every field. When one is wrong, the form says so under the field, moves focus to the first one and sends nothing. When focus is already there, a screen reader hears the problem. The message goes away when the person changes that field.",
    "`min` and `max` limit a number, how many characters a text has, or how many choices are taken. A text can also have a `pattern`, so say in `description` what fits it. A whole number past 9007199254740991 is refused, because it would change on the way.",
    "`formFrom` from `@culmen/core/engines/runs` reads the fields from a JSON Schema. It leaves out a field that it cannot draw, such as an object, or whose limits it cannot check, such as `multipleOf` or `exclusiveMinimum` on a number with decimals. When such a field is required, it returns nothing. The AG-UI and Agent Client Protocol adapters do this for an agent that asks for several values. The run log refuses an answer that does not fit the fields.",
    "When the title, the description or the fields change, the form starts again and drops what was typed. The same data given again changes nothing. Two requests can ask for the same thing, so key the form by the id of its request.",
    "Disable a form that has been answered.",
  ],
  parts: {
    root: { element: "form" },
    group: { element: "fieldset" },
    title: { element: "legend" },
    description: { element: "p" },
    fields: { element: "div" },
    actions: { element: "div" },
    submit: { element: "button" },
    skip: { element: "button" },
  },
  props: {
    disabled: { type: "boolean", default: false },
  },
  needsApp: true,
  spoken: {
    "Submit finds a problem in the field that already has focus": {
      says: { holds: "The problem, such as `Enter an answer`" },
      priority: "now",
      level: "brief",
    },
  },
  data: {
    title: { type: "string", required: true, holds: "What the agent asks for" },
    description: { type: "string", holds: "Why the agent needs it" },
    fields: {
      type: "list",
      required: true,
      of: {
        name: { type: "string", required: true, holds: "What the value is called in the answer" },
        label: { type: "string", required: true, holds: "What the person sees" },
        type: {
          type: "option",
          options: formFieldTypes,
          required: true,
          holds: "The kind of value the field takes",
        },
        description: { type: "string", holds: "Help for filling in the field" },
        required: { type: "boolean", holds: "Whether the agent cannot go on without the value" },
        options: {
          type: "list",
          of: {
            value: { type: "string", required: true, holds: "What the app gets when it is chosen" },
            label: { type: "string", required: true, holds: "The answer" },
            description: { type: "string", holds: "What the answer means, in a few words" },
          },
          holds: "The answers to choose from, for a field that takes one or several",
        },
        min: { type: "number", holds: "The least number, characters or choices" },
        max: { type: "number", holds: "The most of them" },
        pattern: { type: "string", holds: "The regular expression that a text has to match" },
      },
      holds: "The fields, in the order the person fills them in",
    },
    submitLabel: { type: "string", holds: "The text of the button that sends the answer" },
    skipLabel: { type: "string", holds: "The text of the button that skips the form" },
  },
  other: {
    onAnswer: "Runs on Submit once every field passes its checks, with the values by field name",
    onSkip: "Adds the Skip button and runs when it is pressed, without checking the fields",
  },
  markup: {
    html: `<form class="culmen-request-form" novalidate><fieldset class="culmen-request-form__group"><legend class="culmen-request-form__title">Where should I deploy the preview?</legend><p class="culmen-request-form__description">I need these before I can start the deploy.</p><div class="culmen-request-form__fields"><div class="culmen-field" data-required><label class="culmen-field__label" id="name-label" for="name-control">Name</label><input class="culmen-text-field" data-size="md" name="field-0" type="text" id="name-control" aria-labelledby="name-label" aria-describedby="name-description" required><p class="culmen-field__description" id="name-description">Shows in the address.</p></div><fieldset class="culmen-radio-group" role="radiogroup" aria-labelledby="region-label" aria-orientation="vertical" aria-required="true" data-orientation="vertical" data-required><legend class="culmen-radio-group__label" id="region-label">Region</legend><div class="culmen-radio-group__items">${radio("0", "Europe")}${radio("1", "United States")}</div></fieldset><div class="culmen-field"><label class="culmen-field__label" id="copies-label" for="copies-control">Copies</label><input class="culmen-text-field" data-size="md" name="field-2" type="number" step="1" id="copies-control" aria-labelledby="copies-label"></div><label class="culmen-checkbox"><input class="culmen-checkbox__input" name="field-3" type="checkbox" aria-invalid="false"><span class="culmen-checkbox__label">Fill it with sample data</span></label></div><div class="culmen-request-form__actions">${button("submit", "submit", "solid", "Submit")}${button("skip", "button", "ghost", "Skip")}</div></fieldset></form>`,
    slots: {},
    attributes: { disabled: { on: ".culmen-request-form__group", name: "disabled" } },
  },
  dataAttributes: [],
  cssVars: ["--culmen-request-form-border", "--culmen-request-form-gap"],
  keyboard: {
    Tab: "move to the next field, then to the buttons",
    "ArrowDown / ArrowUp": "move between the options of one choice",
    Space: "turn the focused checkbox on or off",
    Enter: "submit the form from a text field or the button",
    "Ctrl+Enter / Cmd+Enter": "submit the form from a long text field",
  },
  a11y: {
    role: "form",
    wcag: ["1.3.1", "1.3.5", "1.4.1", "2.1.1", "2.4.3", "3.3.1", "3.3.2", "3.3.3", "4.1.2"],
  },
  searchWords: ["agent form", "elicitation"],
  useWhen: [
    "An agent needs several values from the person before it can continue",
    "An agent needs one value that is not a choice, such as a number or a date",
  ],
  doNotUseWhen: [
    "Asking one question with a few likely answers: use Question",
    "Asking permission to run one action: use ApprovalRequest",
    "A form that belongs to the app and not to an agent: use Form",
  ],
});
