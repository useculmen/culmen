import { defineSpec } from "../spec.ts";

const field = (name: string, control: string) =>
  `<div class="culmen-form__field" id="form-${name}">${control}</div>`;

export default defineSpec({
  name: "Form",
  category: "forms",
  status: "beta",
  since: "0.7",
  summary:
    "Draws the fields of an app's own form from a list, checks the answers, saves them and shows what went wrong.",
  behavior: [
    "`defineFields` from `@culmen/core/engines/form` lists the fields and gives `onSave` its types. A required field is always in the values, and an optional one without an answer is left out.",
    "`Form` draws a whole form. To place its parts in a Dialog, a Drawer or a layout of your own, use `Form.Root` with `Form.Steps`, `Form.Problems`, `Form.Fields`, `Form.Actions`, `Form.Back`, `Form.Submit` and `Form.Status`. `Form.Fields` takes `names` to draw some of the fields.",
    "Text, dates and numbers are native inputs. One choice shows as radio buttons up to six options, or when an option has a `description`, and as a select otherwise. `control` sets which one, and turns a checkbox into a switch. A date range is two dates, and a list repeats its own fields in a FieldList.",
    "`controls` draws a field with another component: `controls={{ start: (control) => <DatePicker {...control} /> }}`. The control brings the label, the name, the value, the error and the options of the field. A cell of a list has the name `stops.city`. A `custom` field always needs one.",
    "An answer that a control refuses, such as text that is no date or a day that is only half typed, is never saved. The field keeps the text and shows one error, and the last saved answer stays. A control of your own refuses an answer with `setCustomValidity` on its input.",
    "An answer that was there at the start but has left the `options` still shows and can be saved again. A new one has to be in the `options`.",
    'Submit checks every field, then `check`, then calls `onSave` with the values, the names that changed and a signal. A failed submit moves focus to the list of errors, or to the first wrong field with `summary={false}`. Each error in the list starts with the label of its field, so `Taken` reads as `Name: Taken`, and goes away once the field is right. `showErrors="blur"` also shows a problem when the person leaves a field.',
    "`onSave` can return `errors`, and each one shows at its field. An error without a known field, or a save that throws, shows in an alert and keeps every answer. A second submit does nothing while a save runs.",
    '`saveOn="change"` saves a choice at once and a text when the person leaves it or presses Enter. A date with a time and two typed days are saved when the person leaves them, and a day picked in a calendar at once. One save runs at a time, and the next one has the newest values. An answer that the person takes back is not sent. But after a save that throws, only the server knows which answer it holds. So the form sends that field again until a save succeeds, also when the person puts the old answer back. While a required answer is missing nothing is saved, and the status names the fields it waits for.',
    'When the form goes away, a submitted save is aborted through its signal. A save made by `saveOn="change"` goes on, and what the person was still typing is saved after it, so the last edit is not lost.',
    "`onDirtyChange` tells a router when to stop the person from leaving. It says false as soon as `onSave` has the changes, so an app can move to another page inside `onSave`, and true again when the save fails. The form itself warns before the browser closes the page until everything is saved.",
    "With `steps`, Continue checks only the open step and opens the next one. The last step checks them all. A step with `review` lists the answers of the others, each with a way back. An error from the server opens the step of its field.",
    'When `onSave` returns `conflict`, the form takes what only the server changed. A field that both changed keeps the answer of the person, and shows the other one with Use theirs. With `saveOn="change"` it also offers Keep mine, and the answer of the person is saved only after that, a new edit or Enter in the field. When the server repeats the conflict, both buttons show again. When both chose the same answer, there is no conflict.',
    "Before its script runs, the form has real names and the checks of the browser, and `method` and `action` work as in any form. Without an `action`, or with steps, submit stays off until then. What was typed earlier is kept, also in the controls of the app.",
    "Several people and agents can fill in one form at the same time. `shareForm(fields)` from `@culmen/core/engines/form` starts a shared record, such as one of `yjsRecords` from `@culmen/core/adapters/yjs`, and turns each change of the values into a patch of it. Give the record back as `values`. Two people can write in one `text` field, and each caret keeps its place. In any other field the last answer stays, and the rows of a list are one answer. No field can have the name `id`. A password, or a list that holds one, is never in the record. Keep it in the app and add it to `values`. The answer of a `custom` field has to be plain data. An answer from someone else is not saved yet either, so the form counts as changed for everyone in it until each `onSave`.",
    "`createRecordSteps` from `@culmen/core/engines/together` keeps a person's own changes, so an app's Undo button takes back only those.",
    "Given `people`, each field shows the names of the others who are in it, and tells them which field this person is in.",
    "With `operator`, an agent can read the answers, fill them in and send the form. The person can undo what it filled in. It never sees a password or a custom field. Two forms with one operator need different `actionNoun`s.",
  ],
  parts: {
    root: { element: "form" },
    header: { element: "div" },
    description: { element: "p" },
    steps: { element: "div" },
    stepTitle: { element: "h2" },
    problems: { element: "div" },
    summary: { element: "div" },
    fields: { element: "div" },
    field: { element: "div" },
    range: { element: "fieldset" },
    label: { element: "legend" },
    days: { element: "div" },
    help: { element: "p" },
    error: { element: "p" },
    theirs: { element: "div" },
    people: { element: "div" },
    person: { element: "span" },
    answers: { element: "section" },
    answersHeader: { element: "div" },
    actions: { element: "div" },
    submit: { element: "button" },
    status: { element: "span" },
  },
  props: {
    disabled: { type: "boolean", default: false },
  },
  needsApp: true,
  other: {
    fields: "The fields, in order, as `defineFields` returns them",
    values: "The answers by field name, when the app holds them",
    defaultValues: "The answers at the start, when the form holds them",
    onValuesChange:
      "Runs with all answers when one changes, and why it changed. `cancel` on the details undoes the change",
    onSave:
      "Saves the answers. It gets the values, the names that changed and an abort signal, and can return the errors, a conflict or the saved values",
    check:
      "The app's own rules, run once every answer passes the rules of its field. Returns a message for each wrong field, by name",
    errors: "Problems that the app knows from elsewhere, each at its field or in an alert",
    saveOn: "Whether the form saves on `submit` or on each `change`; default submit",
    steps: "The steps of a long form, each with a label and the names of its fields",
    step: "The open step, counted from 0, when the app holds it",
    defaultStep: "The step that is open at first; default the first one with an error, or 0",
    onStepChange: "Runs with the next step before it opens. `cancel` on the details keeps this one",
    showErrors:
      "Whether a problem shows only after a `submit`, or also on `blur`, when the person leaves the field; default submit",
    onDirtyChange:
      "Runs with true when there are changes to save, and with false when there are none",
    title: "The heading of the form, which also names it",
    description: "The text under the title",
    controls:
      "The components that draw fields in place of the built-in ones, by field name, or by `list.cell` for a cell of a list",
    summary: "Whether the list of errors shows above the fields; default true",
    headingLevel: "The heading level of the title; default 2",
    submitLabel: 'The text of the submit button; default "Save"',
    people:
      "Who else is in the form and at which field, such as yjsPeople of @culmen/core/adapters/yjs",
    operator: "The operator that offers the form to agents",
    actionNoun:
      "What the form is about, as it reads in the names of the agent's tools, such as Invoice",
    names: "Which fields this part draws, by name; default all of the open step, or of the form",
  },
  spoken: {
    "A submit finds problems, with the list of errors turned off and focus already on the wrong field":
      {
        says: { holds: "The problem, such as `Enter an answer`" },
        priority: "now",
        level: "brief",
      },
    "The answers are saved": { says: "form.saved", priority: "next", level: "brief" },
    "Saving on change waits for a required answer, said once": {
      says: "form.waiting",
      priority: "next",
      level: "brief",
    },
    "Saving on change fails at a field": {
      says: { holds: "`Not saved`, then the problem" },
      priority: "now",
      level: "brief",
    },
    "A save fails without a field": {
      says: { holds: "What the app answered, or that the form was not saved" },
      priority: "now",
      level: "brief",
    },
    "Someone else changed the same data": {
      says: { holds: "That the changes are not saved yet, and who changed it when that is known" },
      priority: "now",
      level: "brief",
    },
  },
  markup: {
    html: `<form class="culmen-form" novalidate><div class="culmen-form__fields">${field("name", '<div class="culmen-field" data-required><label class="culmen-field__label" id="name-label" for="name-control">Name</label><input class="culmen-text-field" data-size="md" name="name" type="text" autocomplete="name" id="name-control" aria-labelledby="name-label" aria-describedby="name-description" required><p class="culmen-field__description" id="name-description">Shows on the invoice.</p></div>')}${field("news", '<label class="culmen-checkbox"><input class="culmen-checkbox__input" name="news" type="checkbox" aria-invalid="false"><span class="culmen-checkbox__label">Send me news</span></label>')}</div><div class="culmen-form__actions"><button class="culmen-button culmen-form__submit" data-variant="solid" data-size="md" type="submit"><span class="culmen-button__label">Save</span></button><span class="culmen-form__status" role="status" data-status="idle"></span></div></form>`,
    slots: {},
    attributes: {
      disabled: [
        { on: ".culmen-field", name: "data-disabled" },
        { on: ".culmen-text-field", name: "disabled" },
        { on: ".culmen-checkbox", name: "data-disabled" },
        { on: ".culmen-checkbox__input", name: "disabled" },
        { on: ".culmen-form__submit", name: "disabled" },
      ],
    },
  },
  dataAttributes: ["data-status"],
  cssVars: ["--culmen-form-gap", "--culmen-form-person"],
  keyboard: {
    Tab: "move to the next field, then to the buttons",
    Enter: "submit from a text field, or save it when the form saves on change",
    Space: "turn the focused checkbox or switch on or off",
    "ArrowDown / ArrowUp": "move between the options of one choice",
    "Ctrl+Enter / Cmd+Enter":
      "in a long text field, submit, or save it when the form saves on change",
  },
  a11y: {
    role: "form",
    wcag: [
      "1.3.1",
      "1.3.5",
      "1.4.1",
      "2.1.1",
      "2.4.3",
      "2.4.6",
      "3.3.1",
      "3.3.2",
      "3.3.3",
      "3.3.4",
      "3.3.7",
      "4.1.2",
      "4.1.3",
    ],
  },
  searchWords: ["credit card form", "payment form"],
  useWhen: [
    "An app asks for several values and saves them, on a page, in a Dialog or in a Drawer",
    "Settings that save as the person changes them",
    "A long form in steps, with a review before it is sent",
  ],
  doNotUseWhen: [
    "An agent asks a person for values in the middle of its work: use RequestForm",
    "One field on its own, such as a search: use TextField",
    "The app already keeps its values in a form library: use the Field controls with it",
  ],
});
