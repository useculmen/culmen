import type { ChatMessage, MessagePart } from "../../message-parts.ts";
import type { PlanStepStatus } from "../../plan.ts";
import type { MessageChange, QuestionRequest, ReportedEvent, RunPlanStep } from "./events.ts";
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

export const questionFrom = (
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

export const answerValue = (
  { multiple, source }: Pick<QuestionRequest, "multiple" | "source">,
  { values, other }: { values: readonly string[]; other?: string },
): unknown => {
  const given = other === undefined ? values : [...values, other];
  if (given.length === 0) return undefined;
  const value = multiple ? given : given[0];
  return typeof source?.field === "string" ? { [source.field]: value } : value;
};
