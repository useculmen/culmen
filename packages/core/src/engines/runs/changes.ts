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

const optionsOf = ({ enum: values, oneOf, anyOf }: Schema): QuestionRequest["options"] => {
  const titled = Array.isArray(oneOf) ? oneOf : Array.isArray(anyOf) ? anyOf : undefined;
  if (titled)
    return titled.flatMap((option: unknown) =>
      isSchema(option) && typeof option.const === "string"
        ? [
            {
              value: option.const,
              label: typeof option.title === "string" ? option.title : option.const,
              ...(typeof option.description === "string" ? { detail: option.description } : {}),
            },
          ]
        : [],
    );
  return Array.isArray(values)
    ? values.filter((value) => typeof value === "string").map((value) => ({ value, label: value }))
    : [];
};

const questionFrom = (
  schema: unknown,
): Pick<QuestionRequest, "options" | "multiple" | "other" | "source"> | undefined => {
  if (!isSchema(schema)) return undefined;
  if (schema.type === "string") {
    const options = optionsOf(schema);
    return options.length > 0 ? { options } : { options, other: true };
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

const isNull = (schema: unknown) => isSchema(schema) && schema.type === "null";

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
  const isListed = [schema.enum, schema.oneOf, schema.anyOf].some(Array.isArray);
  if (options.length > 0) {
    if (schema.type === "array") return "choices";
    return schema.type === "string" || schema.type === undefined ? "choice" : undefined;
  }
  if (isListed) return undefined;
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

const limitIn = (schema: Schema, key: string | undefined, step: number) => {
  if (key === undefined) return undefined;
  const limit = schema[key];
  if (typeof limit === "number") return limit;
  const exclusive = schema[step > 0 ? "exclusiveMinimum" : "exclusiveMaximum"];
  return schema.type === "integer" && typeof exclusive === "number"
    ? step > 0
      ? Math.floor(exclusive) + 1
      : Math.ceil(exclusive) - 1
    : undefined;
};

const fieldFrom = (
  name: string,
  property: unknown,
  required: boolean,
  root: Schema,
): FormField | undefined => {
  const schema = resolved(property, root);
  if (!schema) return undefined;
  const options = optionsOf(
    schema.type === "array" ? (resolved(schema.items, root) ?? {}) : schema,
  );
  const type = fieldTypeOf(schema, options);
  if (type === undefined) return undefined;
  const [least, most] = limitsOf[type] ?? [];
  const min = limitIn(schema, least, 1);
  const max = limitIn(schema, most, -1);
  const value = defaultIn(schema.default);
  return {
    name,
    label: typeof schema.title === "string" ? schema.title : name,
    type,
    ...(typeof schema.description === "string" ? { detail: schema.description } : {}),
    ...(required ? { required } : {}),
    ...(options.length > 0 ? { options } : {}),
    ...(min !== undefined ? { min } : {}),
    ...(max !== undefined ? { max } : {}),
    ...(value === undefined ? {} : { value }),
  };
};

export const formFrom = (schema: unknown): readonly FormField[] | undefined => {
  if (!isSchema(schema) || !isSchema(schema.properties)) return undefined;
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
  field === undefined || ["text", "choice", "choices"].includes(field.type);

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
