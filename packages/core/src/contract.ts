interface Described {
  holds: string;
  required?: true;
}

type ItemSpec = "string" | "number" | "row" | Record<string, DataSpec>;

export type RowValue = string | number | boolean | null;

export type DataRow = Readonly<Record<string, RowValue>>;

export type DataSpec = Described &
  (
    | { type: "string" | "number" | "boolean" | "content" | "component" | "components" }
    | { type: "url"; loads?: "image" | "video" | "audio" }
    | { type: "option"; options: readonly (string | number)[] }
    | { type: "list"; of: ItemSpec; strings?: true; single?: true; most?: number }
  );

export type ActionEffect = "read" | "change" | "consequential";

export interface ActionSpec {
  summary: string;
  inputs: Record<string, DataSpec>;
  effect: ActionEffect;
}

export interface DataProblem {
  name: string;
  message: string;
}

export const dataType = (spec: DataSpec): string => {
  if (spec.type === "option") return `one of ${spec.options.join(", ")}`;
  if (spec.type === "url") return "a web, mail or phone address";
  if (spec.type === "content" || spec.type === "components") return spec.type;
  if (spec.type !== "list") return `a ${spec.type}`;
  const limit = spec.most === undefined ? "" : `, ${spec.most} at most`;
  if (typeof spec.of === "string")
    return `${spec.single ? `a ${spec.of} or ` : ""}a list of ${spec.of}s${limit}`;
  const fields = Object.entries(spec.of).map(([name, field]) =>
    field.required ? name : `${name}?`,
  );
  return `a list of { ${fields.join(", ")} }${spec.strings ? " or strings" : ""}${limit}`;
};

export type JsonSchema = Readonly<Record<string, unknown>>;

const listItemSchema = (of: ItemSpec): JsonSchema =>
  of === "row"
    ? { type: "object", additionalProperties: { type: ["string", "number", "boolean", "null"] } }
    : typeof of === "string"
      ? { type: of }
      : dataSchema(of);

const valueSchema = (spec: DataSpec): JsonSchema => {
  if (spec.type === "option") return { enum: spec.options };
  if (spec.type === "number" || spec.type === "boolean") return { type: spec.type };
  if (spec.type !== "list") return { type: "string" };
  const { of, strings, single, most } = spec;
  const item = listItemSchema(of);
  const items = strings ? { anyOf: [{ type: "string" }, item] } : item;
  const list = { type: "array", items, ...(most !== undefined && { maxItems: most }) };
  return single ? { anyOf: [item, list] } : list;
};

export const dataSchema = (specs: Readonly<Record<string, DataSpec>>): JsonSchema => ({
  type: "object",
  properties: Object.fromEntries(
    Object.entries(specs).map(([name, spec]) => [
      name,
      { ...valueSchema(spec), description: spec.holds },
    ]),
  ),
  required: Object.keys(specs).filter((name) => specs[name]!.required),
  additionalProperties: false,
});

export const actionSchema = ({ inputs }: Pick<ActionSpec, "inputs">): JsonSchema =>
  dataSchema(inputs);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const addressSchemes = new Set(["http:", "https:", "mailto:", "tel:"]);

export const isSafeUrl = (url: string): boolean => {
  try {
    return addressSchemes.has(new URL(url, "https://relative.invalid/").protocol);
  } catch {
    return false;
  }
};

export const isRowValue = (value: unknown): value is RowValue =>
  value === null ||
  typeof value === "string" ||
  typeof value === "boolean" ||
  Number.isFinite(value);

export const isOverLimit = ({ most }: { most?: number }, items: readonly unknown[]): boolean =>
  most !== undefined && items.length > most;

const show = (value: unknown) => {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
};

const checkRow = (row: Record<string, unknown>, at: string): DataProblem[] =>
  Object.entries(row).flatMap(([field, value]) => {
    const name = `${at}.${field}`;
    return isRowValue(value)
      ? []
      : [{ name, message: `${name} takes text, a number, a boolean or null, not ${show(value)}.` }];
  });

const checkValue = (spec: DataSpec, name: string, value: unknown): DataProblem[] => {
  if (spec.type === "content" || spec.type === "component" || spec.type === "components") return [];
  const wrong = [{ name, message: `${name} takes ${dataType(spec)}, not ${show(value)}.` }];
  if (spec.type === "option") return spec.options.some((option) => option === value) ? [] : wrong;
  if (spec.type === "number") return Number.isFinite(value) ? [] : wrong;
  if (spec.type === "url") return typeof value === "string" && isSafeUrl(value) ? [] : wrong;
  if (spec.type !== "list") return typeof value === spec.type ? [] : wrong;
  const { of, strings, single } = spec;
  if (!Array.isArray(value)) return single && typeof value === of ? [] : wrong;
  if (isOverLimit(spec, value))
    return [{ name, message: `${name} takes ${dataType(spec)}, not ${value.length}.` }];
  return value.flatMap((item: unknown, index) => {
    const at = `${name}[${index}]`;
    if (of === "row")
      return isRecord(item)
        ? checkRow(item, at)
        : [{ name: at, message: `${at} is not a row: an object with a value for each field.` }];
    if (typeof of === "string") return checkValue({ type: of, holds: "" }, at, item);
    if (strings && typeof item === "string") return [];
    return isRecord(item)
      ? checkData(of, item, `${at}.`)
      : [{ name: at, message: `${at} is not an item of ${dataType(spec)}.` }];
  });
};

export const checkData = (
  specs: Record<string, DataSpec>,
  values: Record<string, unknown>,
  prefix = "",
): DataProblem[] => [
  ...Object.entries(specs).flatMap(([key, spec]) => {
    const name = `${prefix}${key}`;
    const value = Object.hasOwn(values, key) ? values[key] : undefined;
    if (value !== undefined) return checkValue(spec, name, value);
    return spec.required
      ? [{ name, message: `${name} is required: ${dataType(spec)}. ${spec.holds}.` }]
      : [];
  }),
  ...Object.keys(values)
    .filter((key) => !Object.hasOwn(specs, key))
    .map((key) => ({
      name: `${prefix}${key}`,
      message: `${prefix}${key} is not known. Known: ${Object.keys(specs).join(", ") || "none"}.`,
    })),
];

export const checkAction = (
  actions: Record<string, ActionSpec>,
  name: string,
  inputs: Record<string, unknown>,
): DataProblem[] =>
  Object.hasOwn(actions, name)
    ? checkData(actions[name]!.inputs, inputs)
    : [
        {
          name,
          message: `There is no ${name} action. Actions: ${Object.keys(actions).join(", ") || "none"}.`,
        },
      ];

declare const child: unique symbol;

export interface ChildComponent {
  readonly [child]: true;
}

type ItemValue<I extends ItemSpec> = I extends "string"
  ? string
  : I extends "number"
    ? number
    : I extends "row"
      ? DataRow
      : I extends Record<string, DataSpec>
        ? DataValues<I>
        : never;

type DataValue<D extends DataSpec> = D extends { type: "option"; options: readonly (infer O)[] }
  ? O
  : D extends { type: "list"; of: infer I extends ItemSpec }
    ? | ItemValue<I>[]
      | (D extends { strings: true } ? string[] : never)
      | (D extends { single: true } ? ItemValue<I> : never)
    : D extends { type: "number" }
      ? number
      : D extends { type: "boolean" }
        ? boolean
        : D extends { type: "component" | "components" }
          ? ChildComponent
          : string;

type RequiredNames<D extends Record<string, DataSpec>> = {
  [K in keyof D]: D[K] extends { required: true } ? K : never;
}[keyof D];

export type DataValues<D extends Record<string, DataSpec>> = {
  [K in RequiredNames<D>]: DataValue<D[K]>;
} & { [K in Exclude<keyof D, RequiredNames<D>>]?: DataValue<D[K]> };
