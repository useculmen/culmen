import type { DataSpec } from "./contract.ts";

export const fieldData = {
  label: { type: "content", required: true, holds: "The visible name of the field" },
  description: { type: "content", holds: "Help shown under the control" },
  error: { type: "content", holds: "What is wrong and how to fix it, shown while invalid" },
} as const satisfies Record<string, DataSpec>;

export const nameData = {
  name: { type: "string", holds: "The name the value has when a form is submitted" },
} as const satisfies Record<string, DataSpec>;

export const placeholderData = {
  placeholder: { type: "string", holds: "Shown while there is no value. Never the only label" },
} as const satisfies Record<string, DataSpec>;

const choiceFields = {
  value: { type: "string", required: true, holds: "The value the choice stands for" },
  label: { type: "string", required: true, holds: "The visible text of the choice" },
  disabled: { type: "boolean", holds: "Whether the choice cannot be picked" },
} as const satisfies Record<string, DataSpec>;

export const choicesData = {
  items: {
    type: "list",
    required: true,
    strings: true,
    of: choiceFields,
    holds: "The choices, in order. A string stands for both value and label",
  },
} as const satisfies Record<string, DataSpec>;

export const describedChoicesData = {
  items: {
    ...choicesData.items,
    of: {
      ...choiceFields,
      description: { type: "string", holds: "A line of explanation under the label" },
    },
  },
} as const satisfies Record<string, DataSpec>;

export const searchableChoicesData = {
  items: {
    ...choicesData.items,
    of: {
      ...choiceFields,
      keywords: { type: "list", of: "string", holds: "More words the search matches" },
      group: { type: "string", holds: "The heading the choice is listed under" },
    },
  },
} as const satisfies Record<string, DataSpec>;

export const rangeData = {
  min: { type: "number", holds: "The smallest value" },
  max: { type: "number", holds: "The largest value" },
  step: { type: "number", holds: "The distance between two values" },
} as const satisfies Record<string, DataSpec>;

export const dateLimitsData = {
  min: { type: "string", holds: "The first date that can be picked, as YYYY-MM-DD" },
  max: { type: "string", holds: "The last date that can be picked, as YYYY-MM-DD" },
} as const satisfies Record<string, DataSpec>;

export const periodLimitsData = {
  min: { type: "string", holds: "The first period that can be picked, written like the value" },
  max: { type: "string", holds: "The last period that can be picked, written like the value" },
} as const satisfies Record<string, DataSpec>;

export const filterFieldsData = {
  type: "list",
  required: true,
  of: {
    key: { type: "string", required: true, holds: "The field of a row that it filters" },
    label: { type: "string", required: true, holds: "What the field is called" },
    type: {
      type: "option",
      options: ["choice", "text", "number", "date"],
      holds: "What its values are. choice when it has options, otherwise text",
    },
    options: {
      type: "list",
      strings: true,
      of: {
        value: { type: "string", required: true, holds: "The value the option stands for" },
        label: { type: "string", required: true, holds: "What the option says" },
      },
      holds: "The values to choose from. A string stands for both value and label",
    },
  },
  holds: "The fields a person can filter by",
} as const satisfies DataSpec;
