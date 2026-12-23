import type { ActionSpec } from "./contract.ts";

const change = <const T extends Omit<ActionSpec, "effect">>(action: T) =>
  ({ ...action, effect: "change" }) as const;

const read = <const T extends Omit<ActionSpec, "effect">>(action: T) =>
  ({ ...action, effect: "read" }) as const;

export const pressAction = {
  press: change({ summary: "Presses the button, as a click does", inputs: {} }),
} satisfies Record<string, ActionSpec>;

export const checkedAction = {
  setChecked: change({
    summary: "Turns the option on or off",
    inputs: { checked: { type: "boolean", required: true, holds: "Whether it is on" } },
  }),
} satisfies Record<string, ActionSpec>;

const clear = change({ summary: "Empties the field", inputs: {} });

export const clearAction = { clear } satisfies Record<string, ActionSpec>;

export const textAction = {
  setValue: change({
    summary: "Replaces the text in the field",
    inputs: { value: { type: "string", required: true, holds: "The new text" } },
  }),
} satisfies Record<string, ActionSpec>;

export const searchableTextActions = {
  ...textAction,
  clear,
  setOpen: read({
    summary: "Opens or closes the suggestions",
    inputs: { open: { type: "boolean", required: true, holds: "Whether they are open" } },
  }),
} satisfies Record<string, ActionSpec>;

export const numberAction = {
  setValue: change({
    summary: "Sets the number",
    inputs: {
      value: { type: "number", required: true, holds: "The new number, within the limits" },
    },
  }),
} satisfies Record<string, ActionSpec>;

export const choiceAction = {
  setValue: change({
    summary: "Picks a choice",
    inputs: {
      value: { type: "string", required: true, holds: "The value or the label of the choice" },
    },
  }),
} satisfies Record<string, ActionSpec>;

export const listAction = {
  setValue: change({
    summary: "Picks a choice, or replaces all picked choices with multiple",
    inputs: {
      value: {
        type: "list",
        of: "string",
        single: true,
        required: true,
        holds: "The values or the labels of the choices",
      },
    },
  }),
  clear,
} satisfies Record<string, ActionSpec>;

export const selectAllAction = {
  selectAll: change({ summary: "Picks every choice, with multiple", inputs: {} }),
} satisfies Record<string, ActionSpec>;

export const openAction = {
  setOpen: read({
    summary: "Opens or closes the popup",
    inputs: { open: { type: "boolean", required: true, holds: "Whether it is open" } },
  }),
} satisfies Record<string, ActionSpec>;

export const searchableChoiceActions = {
  ...openAction,
  ...listAction,
  setQuery: read({
    summary: "Searches the choices",
    inputs: { query: { type: "string", required: true, holds: "The text to search for" } },
  }),
} satisfies Record<string, ActionSpec>;

export const calendarActions = {
  ...openAction,
  clear,
  setMonth: read({
    summary: "Shows a month in the calendar",
    inputs: { month: { type: "string", required: true, holds: "The month, as YYYY-MM" } },
  }),
  previous: read({ summary: "Shows the month before", inputs: {} }),
  next: read({ summary: "Shows the month after", inputs: {} }),
} satisfies Record<string, ActionSpec>;

export const dateAction = {
  setValue: change({
    summary: "Picks a date",
    inputs: { value: { type: "string", required: true, holds: "The date, as YYYY-MM-DD" } },
  }),
} satisfies Record<string, ActionSpec>;

const date = { type: "string", required: true } as const;

export const dateRangeAction = {
  setValue: change({
    summary: "Picks the first and the last date",
    inputs: {
      start: { ...date, holds: "The first date, as YYYY-MM-DD" },
      end: { ...date, holds: "The last date, as YYYY-MM-DD" },
    },
  }),
} satisfies Record<string, ActionSpec>;
