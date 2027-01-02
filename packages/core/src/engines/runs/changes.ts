import type { ChatMessage, MessagePart } from "../../message-parts.ts";
import type { PlanStepStatus } from "../../plan.ts";
import type { FormField, FormFieldType, FormValue } from "../../request-form.ts";
import type {
  FormRequest,
  MessageChange,
  QuestionRequest,
  ReportedEvent,
  RunPlanStep,
} from "./events.ts";
import type { RunState } from "./state.ts";

type Without<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

export type RunChange = Without<ReportedEvent, "id" | "runId" | "at">;

const startsWithIds = (before: readonly { id: string }[], after: readonly { id: string }[]) =>
  before.every(({ id }, index) => id === after[index]?.id);

const partChange = (messageId: string, before: MessagePart, part: MessagePart): MessageChange => {
  if (
    "text" in before &&
    "text" in part &&
    part.type === before.type &&
    part.text.startsWith(before.text)
  )
    return {
      type: "delta",
      messageId,
      partId: part.id,
      delta: part.text.slice(before.text.length),
      ...(part.streaming ? {} : { done: true }),
    };
  if (
    before.type === "tool-call" &&
    part.type === "tool-call" &&
    part.status === before.status &&
    part.tool === before.tool &&
    part.output === before.output &&
    part.approval === before.approval &&
    part.files === before.files &&
    part.input !== before.input &&
    part.input.startsWith(before.input)
  )
    return {
      type: "delta",
      messageId,
      partId: part.id,
      delta: part.input.slice(before.input.length),
    };
  return { type: "part", messageId, part };
};

const changesIn = (before: ChatMessage | undefined, message: ChatMessage): MessageChange[] => {
  if (before === message) return [];
  if (!before || !startsWithIds(before.parts, message.parts)) return [{ type: "message", message }];
  return message.parts.flatMap((part, index) => {
    const old = before.parts[index];
    if (old === part) return [];
    return [
      old
        ? partChange(message.id, old, part)
        : { type: "part" as const, messageId: message.id, part },
    ];
  });
};

export const messageChanges = (
  before: readonly ChatMessage[],
  after: readonly ChatMessage[],
): RunChange[] =>
  before === after
    ? []
    : (startsWithIds(before, after)
        ? after.flatMap((message, index) => changesIn(before[index], message))
        : [{ type: "messages" as const, messages: after }]
      ).map((change) => ({ type: "message", change }));

export interface PlanEntry {
  id?: string;
  label: string;
  status: PlanStepStatus;
}

export const planChanges = (
  run: RunState | undefined,
  entries: readonly PlanEntry[],
): RunChange[] => {
  const latest = run?.plans.at(-1);
  const known = new Set(run?.plans.flatMap(({ steps }) => steps.map(({ id }) => id)));
  const free = [...(latest?.steps ?? [])];
  const take = (match: (step: RunPlanStep) => boolean) => {
    const index = free.findIndex(match);
    return index === -1 ? undefined : free.splice(index, 1)[0]!.id;
  };
  const matched = entries.map(({ id, label }) => id ?? take((step) => step.label === label));
  let next = 0;
  const newId = () => {
    do next += 1;
    while (known.has(`step-${next}`));
    return `step-${next}`;
  };
  const steps = entries.map(({ label, status }, index) => ({
    id:
      matched[index] ??
      take((step) => step === latest?.steps[index] && entries.length === latest.steps.length) ??
      newId(),
    label,
    status,
  }));
  const sameText =
    latest?.steps.length === steps.length &&
    steps.every(
      ({ id, label }, index) =>
        latest.steps[index]!.id === id && latest.steps[index]!.label === label,
    );
  if (sameText && steps.every(({ status }, index) => latest.steps[index]!.status === status))
    return [];
  return [{ type: "plan", version: sameText ? latest.version : (latest?.version ?? 0) + 1, steps }];
};

type Schema = Readonly<Record<string, unknown>>;

const isSchema = (value: unknown): value is Schema =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isNull = (schema: unknown) => isSchema(schema) && schema.type === "null";

const listIn = ({ enum: values, oneOf, anyOf, const: only }: Schema): unknown[] | undefined => {
  const titled = [oneOf, anyOf].find(Array.isArray);
  if (titled) return titled.filter((option) => !isNull(option));
  if (Array.isArray(values))
    return values.filter((value) => value !== null).map((value) => ({ const: value }));
  return only === undefined ? undefined : [{ const: only }];
};

const optionsOf = (schema: Schema): QuestionRequest["options"] => {
  const listed = listIn(schema) ?? [];
  const options = listed.flatMap((option) =>
    isSchema(option) && typeof option.const === "string"
      ? [
          {
            value: option.const,
            label: typeof option.title === "string" ? option.title : option.const,
            ...(typeof option.description === "string" ? { description: option.description } : {}),
          },
        ]
      : [],
  );
  return options.length === listed.length ? options : [];
};

const isUnchecked = (schema: Schema) =>
  ["allOf", "not", "if", "contains"].some((key) => schema[key] !== undefined) ||
  (schema.multipleOf !== undefined && (schema.type !== "integer" || schema.multipleOf !== 1)) ||
  ["exclusiveMinimum", "exclusiveMaximum"].some(
    (key) =>
      schema[key] !== undefined && (schema.type !== "integer" || typeof schema[key] !== "number"),
  );

const questionFrom = (
  schema: unknown,
): Pick<QuestionRequest, "options" | "multiple" | "other" | "source"> | undefined => {
  if (!isSchema(schema) || isUnchecked(schema)) return undefined;
  if (schema.type === "string") {
    const options = optionsOf(schema);
    if (options.length > 0) return { options };
    return listIn(schema) ? undefined : { options, other: true };
  }
  if (schema.type === "array" && isSchema(schema.items)) {
    const options = optionsOf(schema.items);
    return options.length > 0 ? { options, multiple: true } : undefined;
  }
  if (schema.type !== "object" || !isSchema(schema.properties)) return undefined;
  const [field, second] = Object.entries(schema.properties);
  if (!field || second || (isSchema(field[1]) && field[1].type === "object")) return undefined;
  const question = questionFrom(field[1]);
  return question && { ...question, source: { field: field[0] } };
};

const formats: Readonly<Record<string, FormFieldType>> = {
  email: "email",
  uri: "url",
  date: "date",
  "date-time": "date-time",
};

const mostReferences = 8;

const resolved = (schema: unknown, root: Schema, depth = 0): Schema | undefined => {
  if (!isSchema(schema) || depth > mostReferences) return undefined;
  const { $ref: reference, anyOf, oneOf, ...own } = schema;
  if (typeof reference === "string") {
    if (!reference.startsWith("#/")) return undefined;
    const target = reference
      .slice(2)
      .split("/")
      .reduce<unknown>(
        (at, key) => (isSchema(at) && Object.hasOwn(at, key) ? at[key] : undefined),
        root,
      );
    const found = resolved(target, root, depth + 1);
    return found && { ...found, ...own };
  }
  const branches = [anyOf, oneOf].find((list) => Array.isArray(list) && list.some(isNull));
  if (Array.isArray(branches)) {
    const [only, second] = branches.filter((branch) => !isNull(branch));
    const found = second === undefined ? resolved(only, root, depth + 1) : undefined;
    return found && { ...found, ...own };
  }
  if (!Array.isArray(schema.type)) return schema;
  const [type, other] = schema.type.filter((one) => one !== "null");
  return other === undefined ? { ...schema, type } : undefined;
};

const fieldTypeOf = (
  schema: Schema,
  options: QuestionRequest["options"],
): FormFieldType | undefined => {
  if (options.length > 0) {
    if (schema.type === "array") return "choices";
    return schema.type === "string" || schema.type === undefined ? "choice" : undefined;
  }
  if (listIn(schema)) return undefined;
  switch (schema.type) {
    case "string":
      return formats[String(schema.format)] ?? "text";
    case "number":
    case "integer":
    case "boolean":
      return schema.type;
    default:
      return undefined;
  }
};

const limitsOf: Partial<Record<FormFieldType, readonly [min: string, max: string]>> = {
  text: ["minLength", "maxLength"],
  email: ["minLength", "maxLength"],
  url: ["minLength", "maxLength"],
  date: ["minLength", "maxLength"],
  "date-time": ["minLength", "maxLength"],
  number: ["minimum", "maximum"],
  integer: ["minimum", "maximum"],
  choices: ["minItems", "maxItems"],
};

const defaultIn = (value: unknown): FormValue | undefined =>
  typeof value === "string" ||
  typeof value === "number" ||
  typeof value === "boolean" ||
  (Array.isArray(value) && value.every((one) => typeof one === "string"))
    ? value
    : undefined;

const least = (schema: Schema, key: string): number | undefined => {
  const { [key]: limit, exclusiveMinimum: above } = schema;
  const limits = [limit, typeof above === "number" ? Math.floor(above) + 1 : undefined];
  const given = limits.filter((one) => typeof one === "number");
  return given.length > 0 ? Math.max(...given) : undefined;
};

const most = (schema: Schema, key: string): number | undefined => {
  const { [key]: limit, exclusiveMaximum: below } = schema;
  const limits = [limit, typeof below === "number" ? Math.ceil(below) - 1 : undefined];
  const given = limits.filter((one) => typeof one === "number");
  return given.length > 0 ? Math.min(...given) : undefined;
};

const isPattern = (pattern: unknown): pattern is string => {
  try {
    return typeof pattern === "string" && !!new RegExp(pattern, "u");
  } catch {
    return false;
  }
};

const fieldFrom = (
  name: string,
  property: unknown,
  required: boolean,
  root: Schema,
): FormField | undefined => {
  const schema = resolved(property, root);
  if (!schema || isUnchecked(schema)) return undefined;
  const options = optionsOf(
    schema.type === "array" ? (resolved(schema.items, root) ?? {}) : schema,
  );
  const type = fieldTypeOf(schema, options);
  if (type === undefined) return undefined;
  const { pattern } = schema;
  const isText = schema.type === "string" && options.length === 0;
  if (isText && pattern !== undefined && !isPattern(pattern)) return undefined;
  const limits = limitsOf[type];
  const min = limits && least(schema, limits[0]);
  const max = limits && most(schema, limits[1]);
  const value = defaultIn(schema.default);
  return {
    name,
    label: typeof schema.title === "string" ? schema.title : name,
    type,
    ...(typeof schema.description === "string" ? { description: schema.description } : {}),
    ...(required ? { required } : {}),
    ...(options.length > 0 ? { options } : {}),
    ...(min !== undefined ? { min } : {}),
    ...(max !== undefined ? { max } : {}),
    ...(isText && isPattern(pattern) ? { pattern } : {}),
    ...(value === undefined ? {} : { value }),
  };
};

export const formFrom = (schema: unknown): readonly FormField[] | undefined => {
  if (!isSchema(schema) || !isSchema(schema.properties) || isUnchecked(schema)) return undefined;
  const required = new Set(Array.isArray(schema.required) ? schema.required : []);
  const fields: FormField[] = [];
  for (const [name, property] of Object.entries(schema.properties)) {
    const field = fieldFrom(name, property, required.has(name), schema);
    if (field) fields.push(field);
    else if (required.has(name)) return undefined;
  }
  return fields.length > 0 ? fields : undefined;
};

const isPlainQuestion = ([field]: readonly FormField[]) =>
  field === undefined ||
  (["text", "choice", "choices"].includes(field.type) &&
    (field.min ?? 0) <= 1 &&
    field.max === undefined &&
    field.pattern === undefined);

export const askedIn = (
  schema: unknown,
):
  | Pick<QuestionRequest, "kind" | "options" | "multiple" | "other" | "source">
  | Pick<FormRequest, "kind" | "fields" | "source">
  | undefined => {
  const fields = formFrom(schema);
  const question = !fields || isPlainQuestion(fields) ? questionFrom(schema) : undefined;
  if (question) return { kind: "question", ...question };
  return fields && { kind: "form", fields };
};

export const answerValue = (
  { multiple, source }: Pick<QuestionRequest, "multiple" | "source">,
  { values, other }: { values: readonly string[]; other?: string },
): unknown => {
  const given = other === undefined ? values : [...values, other];
  if (given.length === 0) return undefined;
  const value = multiple ? given : given[0];
  return typeof source?.field === "string" ? { [source.field]: value } : value;
};
