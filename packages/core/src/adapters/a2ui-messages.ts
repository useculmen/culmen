import { isA2uiPath, isRecord, type A2uiFields, type A2uiValue } from "./a2ui-values.ts";

export const a2uiVersion = "1.0";

export interface A2uiComponent {
  readonly id: string;
  readonly component: string;
  readonly [prop: string]: unknown;
}

type Versioned<T> = { readonly version: typeof a2uiVersion } & T;

export interface A2uiFunctionCall {
  readonly "@call": string;
  readonly catalogId?: string;
  readonly args?: Readonly<Record<string, unknown>>;
}

export interface A2uiFunctionError {
  readonly code: string;
  readonly message: string;
}

export type A2uiFunctionResponse = { readonly functionCallId: string } & (
  | { readonly value: A2uiValue }
  | { readonly error: A2uiFunctionError }
);

export interface A2uiMetadata {
  readonly extensions?: Readonly<Record<string, unknown>>;
}

export type A2uiAgentMessage = Versioned<
  | {
      readonly createSurface: {
        readonly surfaceId: string;
        readonly catalogId?: string;
        readonly sendDataModel?: boolean;
        readonly components?: readonly A2uiComponent[];
        readonly dataModel?: Readonly<Record<string, A2uiValue>>;
        readonly metadata?: A2uiMetadata;
      };
    }
  | {
      readonly updateComponents: {
        readonly surfaceId: string;
        readonly components: readonly A2uiComponent[];
      };
    }
  | {
      readonly updateDataModel: {
        readonly surfaceId: string;
        readonly path?: string;
        readonly value: A2uiValue;
      };
    }
  | { readonly deleteSurface: { readonly surfaceId: string } }
  | {
      readonly callRendererFunction: {
        readonly surfaceId?: string;
        readonly functionCallId: string;
        readonly callFunction: A2uiFunctionCall & { readonly catalogId: string };
      };
    }
  | { readonly agentFunctionResponse: A2uiFunctionResponse }
>;

export type A2uiError =
  | {
      readonly code: "VALIDATION_FAILED" | "UNALLOWED_PARENT" | "UNALLOWED_CHILD";
      readonly surfaceId: string;
      readonly path: string;
      readonly message: string;
    }
  | ({
      readonly code:
        | "INTEGRITY_ERROR"
        | "CATALOG_NOT_FOUND"
        | "CATALOG_ERROR"
        | "EXPRESSION_ERROR"
        | "EXECUTION_ERROR"
        | "INVALID_FUNCTION_CALL"
        | "RECURSION_LIMIT_EXCEEDED"
        | "DATA_ERROR"
        | "INVALID_ACTION"
        | "INVALID_RESERVED_KEY";
      readonly message: string;
    } & ({ readonly surfaceId: string } | { readonly functionCallId: string }));

export type A2uiRendererMessage = Versioned<
  | {
      readonly action: {
        readonly name: string;
        readonly surfaceId: string;
        readonly sourceComponentId: string;
        readonly catalogId?: string;
        readonly timestamp: string;
        readonly userMessage?: string;
        readonly context: Readonly<Record<string, unknown>>;
        readonly metadata?: A2uiMetadata;
      };
    }
  | {
      readonly callAgentFunction: {
        readonly surfaceId: string;
        readonly functionCallId: string;
        readonly callFunction: A2uiFunctionCall & { readonly catalogId: string };
      };
    }
  | { readonly rendererFunctionResponse: A2uiFunctionResponse }
  | { readonly error: A2uiError }
>;

export interface A2uiLeftOut {
  readonly path: string;
  readonly message: string;
}

export type A2uiReading =
  | { readonly message: A2uiAgentMessage }
  | {
      readonly error: A2uiError;
      readonly usable?: {
        readonly message: A2uiAgentMessage;
        readonly leftOut: readonly A2uiLeftOut[];
      };
    };

interface Problem {
  readonly code?: "INVALID_RESERVED_KEY";
  readonly path: string;
  readonly message: string;
}

const identifier = /^[\p{XID_Start}_]\p{XID_Continue}*$/u;

export const isA2uiIdentifier = (name: unknown): name is string =>
  typeof name === "string" && identifier.test(name);

const wrong = (path: string, message: string): Problem[] => [{ path, message }];

const text = (fields: A2uiFields, name: string, path = "") =>
  typeof fields[name] === "string" ? [] : wrong(`${path}/${name}`, `${name} must be a string.`);

const optional = (fields: A2uiFields, name: string, type: "string" | "boolean") =>
  fields[name] === undefined || typeof fields[name] === type
    ? []
    : wrong(`/${name}`, `${name} must be a ${type}.`);

const metadata = (fields: A2uiFields, name: string, path: string) => {
  const value = fields[name];
  if (value === undefined) return [];
  return isRecord(value) && (value["extensions"] === undefined || isRecord(value["extensions"]))
    ? []
    : wrong(`${path}/${name}`, `${name} must be an object, and so must its extensions.`);
};

const reservedKeys = ["@accessibility", "@catalogId", "@checks", "@metadata"];

const component = (value: unknown, index: number): Problem[] => {
  const path = `/components/${index}`;
  if (!isRecord(value)) return wrong(path, "A component must be an object.");
  if (!isA2uiIdentifier(value["id"]))
    return wrong(
      `${path}/id`,
      "id must start with a letter or underscore and hold only letters, digits and underscores.",
    );
  if (typeof value["component"] !== "string" || value["component"] === "Surface")
    return wrong(`${path}/component`, "component must name a component of the catalog.");
  if (value["@catalogId"] !== undefined && typeof value["@catalogId"] !== "string")
    return wrong(`${path}/@catalogId`, "@catalogId must be a string.");
  if (value["@accessibility"] !== undefined && !isRecord(value["@accessibility"]))
    return wrong(`${path}/@accessibility`, "@accessibility must be an object.");
  const unknown = Object.keys(value).find(
    (key) => key.startsWith("@") && !reservedKeys.includes(key),
  );
  if (unknown !== undefined)
    return [
      {
        code: "INVALID_RESERVED_KEY",
        path,
        message: `${path}/${unknown} is not a key that A2UI defines.`,
      },
    ];
  return metadata(value, "@metadata", path);
};

const components = ({ components: list }: A2uiFields) =>
  Array.isArray(list) && list.length > 0
    ? []
    : wrong("/components", "components must list at least one component.");

const call = ({ callFunction }: A2uiFields) => {
  const path = "/callFunction";
  if (!isRecord(callFunction)) return wrong(path, "callFunction must be an object.");
  return [
    ...text(callFunction, "@call", path),
    ...text(callFunction, "catalogId", path),
    ...(callFunction["args"] === undefined || isRecord(callFunction["args"])
      ? []
      : wrong(`${path}/args`, "args must be an object.")),
  ];
};

const failure = ({ error }: A2uiFields) =>
  isRecord(error)
    ? [...text(error, "code", "/error"), ...text(error, "message", "/error")]
    : wrong("/error", "error must be an object.");

const checks: Readonly<Record<string, (fields: A2uiFields) => Problem[]>> = {
  createSurface: (fields) => [
    ...text(fields, "surfaceId"),
    ...optional(fields, "catalogId", "string"),
    ...optional(fields, "sendDataModel", "boolean"),
    ...(fields["components"] === undefined ? [] : components(fields)),
    ...(fields["dataModel"] === undefined || isRecord(fields["dataModel"])
      ? []
      : wrong("/dataModel", "dataModel must be an object.")),
    ...metadata(fields, "metadata", ""),
  ],
  updateComponents: (fields) => [...text(fields, "surfaceId"), ...components(fields)],
  updateDataModel: (fields) => [
    ...text(fields, "surfaceId"),
    ...optional(fields, "path", "string"),
    ...(typeof fields["path"] === "string" && !isA2uiPath(fields["path"])
      ? wrong("/path", "path is too long.")
      : []),
    ...(fields["value"] === undefined
      ? wrong("/value", "value is required. Send null to remove what is at the path.")
      : []),
  ],
  deleteSurface: (fields) => text(fields, "surfaceId"),
  callRendererFunction: (fields) => [
    ...text(fields, "functionCallId"),
    ...optional(fields, "surfaceId", "string"),
    ...call(fields),
  ],
  agentFunctionResponse: (fields) => [
    ...text(fields, "functionCallId"),
    ...((fields["value"] === undefined) === (fields["error"] === undefined)
      ? wrong("/value", "A response holds either a value or an error.")
      : fields["error"] === undefined
        ? []
        : failure(fields)),
  ],
};

const nestingLimit = 200;

const nestsDeeper = (value: unknown, left: number): boolean =>
  typeof value === "object" &&
  value !== null &&
  (left === 0 || Object.values(value).some((item) => nestsDeeper(item, left - 1)));

const fail = ({ code, path, message }: Problem, surfaceId = "") => ({
  error: code
    ? { code, surfaceId, message }
    : { code: "VALIDATION_FAILED" as const, surfaceId, path, message },
});

const readComponents = (
  input: A2uiFields,
  kind: "createSurface" | "updateComponents",
  fields: A2uiFields,
): A2uiReading => {
  const list = Array.isArray(fields["components"]) ? fields["components"] : [];
  const bad = new Map(
    list.flatMap((value: unknown, index) => component(value, index).map((found) => [index, found])),
  );
  const [first] = bad.values();
  if (!first) return { message: input as A2uiAgentMessage };
  const refused = fail(first, String(fields["surfaceId"]));
  if (bad.size === list.length) return refused;
  const kept = list.filter((_, index) => !bad.has(index));
  return {
    ...refused,
    usable: {
      message: { ...input, [kind]: { ...fields, components: kept } } as unknown as A2uiAgentMessage,
      leftOut: [...bad.values()].map(({ path, message }) => ({ path, message })),
    },
  };
};

export const readA2uiMessage = (input: unknown): A2uiReading => {
  if (!isRecord(input)) return fail({ path: "", message: "A message must be an object." });
  if (input["version"] !== a2uiVersion)
    return fail({ path: "/version", message: `version must be "${a2uiVersion}".` });
  if (nestsDeeper(input, nestingLimit))
    return fail({ path: "", message: `A message nests at most ${nestingLimit} levels.` });
  const kinds = Object.keys(checks).filter((kind) => input[kind] !== undefined);
  const [kind] = kinds;
  if (kind === undefined || kinds.length > 1)
    return fail({
      path: "",
      message: `A message holds exactly one of ${Object.keys(checks).join(", ")}.`,
    });
  const fields = input[kind];
  if (!isRecord(fields)) return fail({ path: "", message: `${kind} must be an object.` });
  const [problem] = checks[kind]!(fields);
  if (!problem)
    return kind === "createSurface" || kind === "updateComponents"
      ? readComponents(input, kind, fields)
      : { message: input as A2uiAgentMessage };
  if (typeof fields["functionCallId"] === "string")
    return {
      error: {
        code: "INVALID_FUNCTION_CALL",
        functionCallId: fields["functionCallId"],
        message: problem.message,
      },
    };
  return fail(problem, typeof fields["surfaceId"] === "string" ? fields["surfaceId"] : undefined);
};
