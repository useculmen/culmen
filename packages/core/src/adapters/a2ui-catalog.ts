import type { DataSpec } from "../contract.ts";
import type { ComponentSpec, PropSpec, StateSpec } from "../spec.ts";
import { a2uiVersion } from "./a2ui-messages.ts";

export type A2uiSchema = Readonly<Record<string, unknown>>;

export type A2uiFunctionSpec = {
  readonly summary: string;
  readonly args: Readonly<Record<string, A2uiSchema>>;
  readonly required: readonly string[];
  readonly requiresOneOf?: readonly string[];
  readonly returnType:
    | "string"
    | "number"
    | "boolean"
    | "array"
    | "object"
    | "validationResult"
    | "any"
    | "void";
} & (
  | {
      readonly allowedCallers?: "rendererOnly" | "agentOnly" | "rendererOrAgent";
      readonly requiresUserActivation?: false;
    }
  | { readonly allowedCallers?: "rendererOnly"; readonly requiresUserActivation: true }
);

export interface A2uiCatalogDefinition {
  readonly $schema: string;
  readonly $id: string;
  readonly protocolVersion: typeof a2uiVersion;
  readonly catalogId: string;
  readonly instructions: string;
  readonly components: Readonly<Record<string, A2uiSchema>>;
  readonly functions: Readonly<Record<string, A2uiSchema>>;
  readonly $defs: Readonly<Record<string, A2uiSchema>>;
}

export interface A2uiCatalogOptions {
  readonly catalogId?: string;
  readonly instructions?: string;
  readonly functions?: Readonly<Record<string, A2uiFunctionSpec>>;
}

export const culmenCatalogId = "https://ui.veksh.com/a2ui/v1/catalog.json";

const common = (name: string): A2uiSchema => ({ $ref: `common_types.json#/$defs/${name}` });

const bound: A2uiSchema = { $ref: "#/$defs/Bound" };
const text = common("DynamicString");
const number = common("DynamicNumber");
const boolean = common("DynamicBoolean");
const texts = common("DynamicStringList");
const numbers: A2uiSchema = { anyOf: [{ type: "array", items: number }, bound] };
const any = common("DynamicValue");
const row: A2uiSchema = {
  type: "object",
  additionalProperties: { anyOf: [text, number, boolean, { type: "null" }] },
};

const objectOf = (
  properties: Readonly<Record<string, A2uiSchema>>,
  required: readonly string[],
): A2uiSchema => ({
  type: "object",
  properties,
  ...(required.length > 0 ? { required } : {}),
  additionalProperties: false,
});

const requiredNames = (specs: Readonly<Record<string, DataSpec>>) =>
  Object.keys(specs).filter((name) => specs[name]!.required);

const holdsComponents = (specs: Readonly<Record<string, DataSpec>>): boolean =>
  Object.values(specs).some(
    (spec) =>
      spec.type === "component" ||
      spec.type === "components" ||
      (spec.type === "list" && typeof spec.of === "object" && holdsComponents(spec.of)),
  );

const listSchema = ({
  of,
  strings,
  single,
  most,
}: Extract<DataSpec, { type: "list" }>): A2uiSchema => {
  if (of === "string") return single ? { anyOf: [text, texts] } : texts;
  if (of === "number") return single ? { anyOf: [number, numbers] } : numbers;
  if (of === "row")
    return {
      anyOf: [
        { type: "array", items: row, ...(most === undefined ? {} : { maxItems: most }) },
        bound,
      ],
    };
  const item = objectOf(dataSchemas(of), requiredNames(of));
  const array = {
    type: "array",
    ...(most === undefined ? {} : { maxItems: most }),
    items: strings ? { anyOf: [text, item] } : item,
  };
  return holdsComponents(of) ? array : { anyOf: [array, bound] };
};

const dataSchema = (spec: DataSpec): A2uiSchema => {
  switch (spec.type) {
    case "string":
    case "content":
    case "url":
      return text;
    case "number":
      return number;
    case "boolean":
      return boolean;
    case "component":
      return common("Child");
    case "components":
      return common("ChildList");
    case "option":
      return { anyOf: [{ enum: spec.options }, bound] };
    case "list":
      return listSchema(spec);
  }
};

const dataSchemas = (specs: Readonly<Record<string, DataSpec>>): Record<string, A2uiSchema> =>
  Object.fromEntries(
    Object.entries(specs).map(([name, spec]) => [
      name,
      { ...dataSchema(spec), description: spec.holds },
    ]),
  );

const propSchema = (prop: PropSpec): A2uiSchema => ({
  ...(prop.type === "boolean" ? boolean : { anyOf: [{ enum: prop.type }, bound] }),
  default: prop.default,
});

const pair = (item: A2uiSchema): A2uiSchema => ({
  anyOf: [{ type: "array", items: item, minItems: 2, maxItems: 2 }, bound],
});

const stateSchemas: Readonly<Record<string, A2uiSchema>> = {
  string: text,
  number,
  boolean,
  'boolean | "mixed"': boolean,
  "string[]": texts,
  "number[]": numbers,
  "string | string[]": { anyOf: [text, texts] },
  "[number, number]": pair(number),
  "[string, string]": pair(text),
};

const stateSchema = ({ type }: StateSpec) =>
  stateSchemas[type.replace("readonly ", "").replace(" | null", "")];

const losesInput = (spec: ComponentSpec) => {
  const states = Object.values(spec.state ?? {}).filter(({ view }) => !view);
  const bindable = states.filter(stateSchema).length;
  return Object.hasOwn(spec.props, "invalid")
    ? bindable === 0 || bindable < states.length
    : bindable === 0 && states.length > 0;
};

export const isGenerative = (spec: ComponentSpec) =>
  spec.data !== undefined && !spec.needsApp && !losesInput(spec);

export const checkable = (spec: ComponentSpec) =>
  Object.hasOwn(spec.props, "invalid") || spec.actions?.["press"] !== undefined;

const accessibleName = "aria-label";

const componentSchema = (spec: ComponentSpec): A2uiSchema => {
  const fromChecks = Object.hasOwn(spec.props, "invalid") ? ["invalid", "error"] : [];
  const press = spec.actions?.["press"];
  const data = spec.data ?? {};
  const accessible = Object.hasOwn(data, accessibleName);
  const properties = Object.fromEntries(
    [
      ...Object.entries(dataSchemas(data)),
      ...Object.entries(spec.props).map(([name, prop]) => [name, propSchema(prop)] as const),
      ...Object.entries(spec.state ?? {}).flatMap(([name, state]) => {
        const schema = stateSchema(state);
        return schema ? [[name, { ...schema, description: state.holds }] as const] : [];
      }),
      ...(press ? [["action", { ...common("Action"), description: press.summary }] as const] : []),
    ].filter(([name]) => !fromChecks.includes(name) && name !== accessibleName),
  );
  const named = accessible
    ? {
        "@accessibility": {
          type: "object",
          properties: { label: { ...text, description: data[accessibleName]!.holds } },
          ...(data[accessibleName]!.required ? { required: ["label"] } : {}),
        },
      }
    : {};
  const schema = {
    type: "object",
    properties: { component: { const: spec.name }, ...named, ...properties },
    required: [
      "component",
      ...requiredNames(data).map((name) => (name === accessibleName ? "@accessibility" : name)),
      ...(press ? ["action"] : []),
    ],
  };
  const description = `${spec.summary} Use it when: ${spec.useWhen.join("; ")}.`;
  return checkable(spec)
    ? { type: "object", description, allOf: [common("Checkable"), schema] }
    : { ...schema, description };
};

const functionSchema = (
  name: string,
  { summary, args, required, requiresOneOf, ...behavior }: A2uiFunctionSpec,
): A2uiSchema => ({
  type: "object",
  description: summary,
  properties: {
    "@call": { const: name },
    args: {
      ...objectOf(args, required),
      ...(requiresOneOf ? { anyOf: requiresOneOf.map((arg) => ({ required: [arg] })) } : {}),
    },
  },
  required: ["@call", ...(required.length > 0 ? ["args"] : [])],
  ...behavior,
});

const limits = (limit: A2uiSchema) => ({ min: limit, max: limit });

const numberFormat = { value: number, decimals: number, grouping: boolean };

export const a2uiFunctionSpecs = {
  required: {
    summary: "Checks that a value is not empty.",
    args: { value: any },
    required: ["value"],
    returnType: "validationResult",
  },
  regex: {
    summary:
      "Checks that text matches a pattern. Backreferences, lookbehind and repeated groups that can match in several ways are refused.",
    args: { value: text, pattern: { type: "string" } },
    required: ["value", "pattern"],
    returnType: "validationResult",
  },
  length: {
    summary: "Checks the length of text or a list against min, max or both.",
    args: { value: any, ...limits({ type: "integer", minimum: 0 }) },
    required: ["value"],
    requiresOneOf: ["min", "max"],
    returnType: "validationResult",
  },
  numeric: {
    summary: "Checks a number against min, max or both.",
    args: { value: number, ...limits({ type: "number" }) },
    required: ["value"],
    requiresOneOf: ["min", "max"],
    returnType: "validationResult",
  },
  email: {
    summary: "Checks that text is an email address.",
    args: { value: text },
    required: ["value"],
    returnType: "validationResult",
  },
  formatString: {
    summary: "Fills text in from data and functions, such as Hello ${/user/name}.",
    args: { value: text },
    required: ["value"],
    returnType: "string",
  },
  formatNumber: {
    summary: "Formats a number for the reader's language.",
    args: numberFormat,
    required: ["value"],
    returnType: "string",
  },
  formatCurrency: {
    summary: "Formats an amount of money. currency is an ISO 4217 code such as EUR.",
    args: { ...numberFormat, currency: text },
    required: ["value", "currency"],
    returnType: "string",
  },
  formatDate: {
    summary: "Formats an ISO 8601 date with a Unicode pattern such as d MMM yyyy or HH:mm.",
    args: { value: any, format: text },
    required: ["value", "format"],
    returnType: "string",
  },
  pluralize: {
    summary: "Picks the text for a count by the plural rules of the reader's language.",
    args: { value: number, zero: text, one: text, two: text, few: text, many: text, other: text },
    required: ["value", "other"],
    returnType: "string",
  },
  and: {
    summary: "True when every value is true.",
    args: { values: { type: "array", items: boolean, minItems: 2 } },
    required: ["values"],
    returnType: "boolean",
  },
  or: {
    summary: "True when any value is true.",
    args: { values: { type: "array", items: boolean, minItems: 2 } },
    required: ["values"],
    returnType: "boolean",
  },
  not: {
    summary: "Turns true into false and false into true.",
    args: { value: boolean },
    required: ["value"],
    returnType: "boolean",
  },
  openUrl: {
    summary: "Opens a web, mail or phone link. Only a component's action can call it.",
    args: { url: text },
    required: ["url"],
    returnType: "void",
    requiresUserActivation: true,
  },
} as const satisfies Record<string, A2uiFunctionSpec>;

const guidance = [
  "Compose the interface from these components only, and give each one an id.",
  'Bind what the person can change to a path in the data model, such as {"@path": "/form/email"}. An input without a path loses what the person enters.',
  "Say what is wrong with an input in the message of a check in @checks, not in a component of its own.",
];

const formatting = "To put data inside a sentence, call formatString.";

const oneOf = (kind: string, names: readonly string[]): A2uiSchema =>
  names.length > 0 ? { oneOf: names.map((name) => ({ $ref: `#/${kind}/${name}` })) } : { not: {} };

export const createA2uiCatalog = (
  specs: readonly ComponentSpec[],
  {
    catalogId = culmenCatalogId,
    functions = a2uiFunctionSpecs,
    instructions = [
      ...guidance,
      ...(Object.hasOwn(functions, "formatString") ? [formatting] : []),
    ].join("\n"),
  }: A2uiCatalogOptions = {},
): A2uiCatalogDefinition => {
  const listed = specs.filter(isGenerative);
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: catalogId,
    protocolVersion: a2uiVersion,
    catalogId,
    instructions,
    components: Object.fromEntries(listed.map((spec) => [spec.name, componentSchema(spec)])),
    functions: Object.fromEntries(
      Object.entries(functions).map(([name, spec]) => [name, functionSchema(name, spec)]),
    ),
    $defs: {
      Bound: { oneOf: [common("DataBinding"), common("FunctionCall")] },
      anyComponent: {
        ...oneOf(
          "components",
          listed.map(({ name }) => name),
        ),
        discriminator: { propertyName: "component" },
      },
      anyFunction: oneOf("functions", Object.keys(functions)),
    },
  };
};
