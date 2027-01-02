import {
  customType,
  defineFields,
  type FormStartOf,
  type SaveResult,
} from "@culmen/core/engines/form";

export const contactFields = defineFields([
  {
    name: "email",
    label: "Email",
    type: "email",
    description: "We only use it to answer.",
    autocomplete: "email",
    required: true,
  },
  {
    name: "topic",
    label: "Topic",
    type: "choice",
    control: "select",
    placeholder: "Choose a topic",
    options: ["Billing", "Deliveries", "Something else"],
    required: true,
  },
  { name: "text", label: "What happened?", type: "text", multiline: true, min: 10, required: true },
  { name: "copy", label: "Send me a copy", type: "boolean" },
]);

export const taskFields = defineFields([
  { name: "label", label: "Name", type: "text", required: true },
  {
    name: "owner",
    label: "Owner",
    type: "choice",
    control: "select",
    options: ["Ada Okafor", "Grace Lin", "Noor Haddad"],
    required: true,
  },
  {
    name: "start",
    label: "Start",
    type: "date",
    problems: { missing: "Choose the first day." },
    required: true,
  },
  { name: "end", label: "End", type: "date", description: "Leave it empty for a milestone." },
]);

export const taskStart: FormStartOf<typeof taskFields> = {
  label: "Check the invoices",
  owner: "Grace Lin",
  start: "2026-10-14",
};

export const checkTask = ({ start, end }: { start: string; end?: string }) =>
  end && end < start ? { end: "The task has to end after it starts." } : undefined;

export const memberFields = defineFields([
  { name: "name", label: "Name", type: "text", autocomplete: "name", required: true },
  {
    name: "role",
    label: "Role",
    type: "choice",
    options: [
      { value: "viewer", label: "Viewer", description: "Reads projects" },
      { value: "editor", label: "Editor", description: "Changes projects" },
    ],
    required: true,
  },
  {
    name: "budget",
    label: "Monthly budget",
    type: "integer",
    min: 0,
    description: "In US dollars.",
  },
]);

export const memberStart: FormStartOf<typeof memberFields> = {
  name: "Ada Okafor",
  role: "viewer",
  budget: 200,
};

export const memberConflict: SaveResult<typeof memberFields> = {
  conflict: { by: "Grace Lin", values: { name: "Ada O. Okafor", role: "editor" } },
};

export const settingFields = defineFields([
  { name: "workspace", label: "Workspace name", type: "text", required: true },
  {
    name: "week",
    label: "Week starts on",
    type: "choice",
    options: ["Sunday", "Monday"],
    required: true,
  },
  {
    name: "digest",
    label: "Weekly digest",
    type: "boolean",
    control: "switch",
    description: "An email every Monday with what changed.",
  },
  {
    name: "events",
    label: "Tell me about",
    type: "choices",
    options: ["Comments", "New members", "Failed payments"],
  },
]);

export const settingStart: FormStartOf<typeof settingFields> = {
  workspace: "Northwind",
  week: "Monday",
  events: ["Comments"],
};

export const tripFields = defineFields([
  { name: "trip", label: "Trip", type: "text", required: true },
  { name: "days", label: "Travel days", type: "date-range", required: true },
  { name: "leaves", label: "Leaves the depot", type: "date-time" },
  {
    name: "stops",
    label: "Stops",
    type: "list",
    description: "The driver visits them in this order.",
    rowLabel: "Stop",
    addLabel: "Add stop",
    required: true,
    max: 5,
    fields: [
      { name: "city", label: "City", type: "text", required: true },
      { name: "arrival", label: "Arrival", type: "date" },
    ],
  },
]);

export const tripStart: FormStartOf<typeof tripFields> = {
  trip: "Autumn deliveries",
  days: ["2026-10-14", "2026-10-22"],
  leaves: "2026-10-14T06:30:00Z",
  stops: [{ city: "Pune", arrival: "2026-10-14" }, { city: "Nashik" }],
};

export const roundFields = defineFields([
  {
    name: "stops",
    label: "Stops",
    type: "list",
    rowLabel: "Stop",
    addLabel: "Add stop",
    fields: [
      { name: "city", label: "City", type: "text", required: true },
      { name: "night", label: "Stay the night", type: "boolean" },
    ],
  },
]);

export const roundStart: FormStartOf<typeof roundFields> = {
  stops: [{ city: "Pune", night: true }, { city: "Nashik" }],
};

export const serverFields = defineFields([
  { name: "label", label: "Name", type: "text", required: true },
  {
    name: "region",
    label: "Region",
    type: "choice",
    options: ["Mumbai", "Frankfurt", "Oregon"],
    required: true,
  },
  { name: "storage", label: "Storage in GB", type: "integer", min: 10, required: true },
  { name: "starts", label: "Starts", type: "date-time" },
  {
    name: "secret",
    label: "Admin password",
    type: "password",
    description: "At least 8 characters.",
    min: 8,
    required: true,
  },
]);

export const serverStart: FormStartOf<typeof serverFields> = {
  label: "web-1",
  region: "Mumbai",
  storage: 1200,
  starts: "2026-10-14T13:30:00Z",
};

export const leaveFields = defineFields([
  { name: "name", label: "Full name", type: "text", autocomplete: "name", required: true },
  {
    name: "email",
    label: "Work email",
    type: "email",
    autocomplete: "email",
    description: "We send the decision here.",
    required: true,
  },
  {
    name: "team",
    label: "Team",
    type: "choice",
    control: "select",
    placeholder: "Choose a team",
    options: ["Design", "Platform", "Support"],
    required: true,
  },
  { name: "leave", label: "Leave dates", type: "date-range", required: true },
  {
    name: "cover",
    label: "Cover",
    type: "text",
    multiline: true,
    description: "Who picks up your work while you are away?",
    required: true,
  },
  {
    name: "documents",
    label: "Supporting documents",
    type: customType<File[]>(),
    description: "Optional. PDF or image, up to 5 MB each.",
  },
]);

export const leaveSteps = [
  { label: "Your details", fields: ["name", "email", "team"] },
  { label: "Dates", fields: ["leave", "cover", "documents"] },
  { label: "Review", title: "Check your answers", review: true },
] as const;

export const leaveStart: FormStartOf<typeof leaveFields> = {
  name: "Ada Okafor",
  email: "ada@example.com",
  team: "Platform",
  leave: ["2026-10-14", "2026-10-22"],
  cover: "Grace will cover the on-call rota.",
};
