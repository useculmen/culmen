import { a2uiFunctionSpecs, culmenCatalogId } from "../adapters/a2ui-catalog.ts";
import type { A2uiComponent } from "../adapters/a2ui-messages.ts";
import { fillA2uiTemplate } from "../adapters/a2ui-template.ts";
import {
  a2uiBasicCatalogId,
  a2uiDepthLimit,
  a2uiNodeLimit,
  resolveA2uiPath,
  type A2uiMediaPolicy,
  type A2uiNode,
  type A2uiSurface,
} from "../adapters/a2ui.ts";
import {
  A2uiProblem,
  isRecord,
  own,
  toA2uiBoolean,
  toA2uiNumber,
  toA2uiText,
  type A2uiFields,
} from "../adapters/a2ui-values.ts";
import {
  camelCase,
  createNames,
  indent,
  kebabCase,
  objectKey,
  pascalCase,
  print,
  printBlock,
  printCall,
  printFields,
  printFragment,
  printList,
  printMarkup,
  printTemplate,
  printType,
  type Attribute,
  type Markup,
  quote,
} from "./code.ts";
import {
  isText,
  literalType,
  Unsupported,
  type Expression,
  type Row,
  type Sample,
  type Step,
} from "./data.ts";

export type A2uiFramework = "solid" | "react";

interface PageInput {
  readonly surface: A2uiSurface;
  readonly sample: Sample;
  readonly nodes: ReadonlyMap<string, A2uiNode>;
  readonly target: Framework;
  readonly media: A2uiMediaPolicy | undefined;
  readonly framework: A2uiFramework;
  readonly pageName: string;
  readonly dataName: string;
  readonly withContext: ReadonlySet<string>;
}

interface Scope {
  readonly path: readonly string[];
  readonly steps: readonly Step[];
  readonly rows: readonly Row[];
  readonly statements: string[];
  readonly names: ReturnType<typeof createNames>;
}

export interface Part {
  readonly id: string;
  readonly raw: A2uiComponent;
  readonly node: A2uiNode | undefined;
  readonly scope: Scope;
  readonly ancestors: readonly string[];
}

interface Framework {
  readonly className: string;
  readonly inputMode: string;
  readonly read: (name: string) => string;
  readonly derive: (name: string, code: string) => string;
  readonly state: (name: string, setter: string, start: string, type?: string) => string;
  readonly each: (list: string, row: Row, body: string) => Markup;
  readonly field: (name: string, code: string) => string;
}

const readsNothing = /^(?:"[^"]*"|[\d.]+|true|false|null)$/;

export const frameworks: Readonly<Record<A2uiFramework, Framework>> = {
  solid: {
    className: "class",
    inputMode: "inputmode",
    read: (name) => `${name}()`,
    derive: (name, code) => `const ${name} = () => ${code};`,
    state: (name, setter, start, type) =>
      `const [${name}, ${setter}] = createSignal${type ? `<${type}>` : ""}(${start});`,
    each: (list, { item, index, used }, body) => ({
      tag: "For",
      attributes: [textOrCode("each", list), { name: "keyed", code: "false" }],
      children: [{ code: `(${item}${used ? `, ${index}` : ""}) => ${body}` }],
    }),
    field: (name, code) =>
      readsNothing.test(code)
        ? `${name}: ${code}`
        : `get ${name}() {\n  return ${indent(code).trimStart()};\n}`,
  },
  react: {
    className: "className",
    inputMode: "inputMode",
    read: (name) => name,
    derive: (name, code) => `const ${name} = ${code};`,
    state: (name, setter, start, type) =>
      `const [${name}, ${setter}] = useState${type ? `<${type}>` : ""}(${start});`,
    each: (list, { item, index }, body) => ({
      code: `${list}.map((${item}, ${index}) => ${body})`,
    }),
    field: (name, code) => `${name}: ${code}`,
  },
};
const token = /\uE000(\d+)\uE001/;

export const isDynamic = (value: unknown): boolean => {
  if (Array.isArray(value)) return value.some(isDynamic);
  return (
    isRecord(value) &&
    Object.entries(value).some(([name, item]) => /^@(?!@)/.test(name) || isDynamic(item))
  );
};

export const pathOf = (value: unknown) =>
  isRecord(value) && typeof value["@path"] === "string" ? value["@path"] : undefined;

const keysOf = (pointer: string) =>
  pointer
    .split("/")
    .filter((key) => key !== "")
    .map((key) => key.replaceAll("~1", "/").replaceAll("~0", "~"));

const singular = (name: string) =>
  /[^s]s$/.test(name) && name.length > 3 ? name.slice(0, -1) : "item";

export const attribute = (
  name: string,
  expression: Expression | undefined,
): Attribute | undefined => expression && textOrCode(name, expression.code);

export const textOrCode = (name: string, code: string): Attribute => {
  if (!/^"(?:[^"\\]|\\.)*"$/.test(code))
    return { name, code: code.replace(/^\(([^()]*)\)$/, "$1") };
  return { name, text: JSON.parse(code) as string };
};

export const literal = (value: unknown): Expression => ({
  code: print(value),
  types: [literalType(value)],
  optional: false,
});

export const split = (filled: string, expressions: readonly Expression[]) =>
  (expressions.length > 0 ? filled.split(token) : [filled])
    .map((part, index) => (index % 2 ? { code: expressions[Number(part)]!.code } : { text: part }))
    .filter((part) => "code" in part || part.text !== "");

export const invalid = (problem: string | undefined): [string, Expression][] =>
  problem === undefined
    ? []
    : [
        ["invalid", { code: `Boolean(${problem})`, types: [], optional: false }],
        ["error", { code: problem, types: [], optional: true }],
      ];

export const element = (
  tag: string,
  attributes: readonly (Attribute | undefined)[],
  children: readonly Markup[] = [],
): Markup => ({ tag, attributes, children });

export const orEmpty = (expression: Expression): Expression =>
  expression.optional
    ? { ...expression, code: `(${expression.code} ?? "")`, optional: false }
    : expression;

export const contentOf = ({ code }: Expression): Markup[] => {
  if (code === '""') return [];
  const written = textOrCode("", code);
  return ["text" in written ? { text: written.text } : { code: written.code }];
};

const keyOf = ({ id, scope }: Part) => {
  for (const row of scope.rows) row.used = true;
  return scope.rows.length === 0
    ? quote(id)
    : printTemplate([
        { text: id },
        ...scope.rows.flatMap(({ index }) => [{ text: "/" }, { code: index }]),
      ]);
};

const pressed = (code: string) => ({ code: `() => ${code}`, types: [], optional: false });

export type Draw = (part: Part) => Markup[];

export type Drawing = (catalogId: unknown, component: string) => Draw | undefined;

export const createWriter = (
  { surface, sample, nodes, target, media, framework, pageName, dataName, withContext }: PageInput,
  drawing: Drawing,
) => {
  const styles = new Set(["a2ui-surface"]);
  const importedNames = new Map<string, Set<string>>();
  const events = new Map<string, Set<string>>();
  const eventProps = new Map<string, string>();
  const eventName = createNames(["onDataChange"]);
  const nodesById = Map.groupBy(nodes.values(), ({ id }) => id);
  const notes: string[] = [];
  let usesData = false;
  let usesTouched = false;
  let usesDialog = false;
  let count = 0;

  const use = (from: string, name: string) => {
    importedNames.set(from, (importedNames.get(from) ?? new Set()).add(name));
    return name;
  };
  const component = (name: string) => use(`@culmen/${framework}/${kebabCase(name)}`, name);
  const helper = (name: string) => use("@culmen/core/adapters/a2ui-page", name);
  const hook = (name: "For" | "createSignal" | "useState" | "Fragment") =>
    use(framework === "solid" ? "solid-js" : "react", name);

  const page: Scope = {
    path: [],
    steps: [],
    rows: [],
    statements: [],
    names: createNames([
      "props",
      "value",
      "checked",
      "touched",
      "setTouched",
      ...["entry", "at"].flatMap((name) => [name, `${name}2`, `${name}3`, `${name}4`]),
      "openDialogs",
      "setOpenDialogs",
      "closeDialog",
      "textsOf",
      "firstProblem",
      "callA2ui",
      "queueA2uiLive",
      "given",
      "safeUrl",
      "a2uiMediaUrl",
      "toA2uiText",
      "toA2uiNumber",
      "numberOr",
      "toA2uiBoolean",
      "createSignal",
      "useState",
      pageName,
      dataName,
    ]),
  };

  const attributesOf = (entries: ReadonlyMap<string, Expression>): Attribute[] => {
    const all = [...entries];
    const maybe = all.filter(([, { optional }]) => optional);
    return [
      ...all
        .filter(([, { optional }]) => !optional)
        .map(([name, { code }]) => textOrCode(name, code)),
      ...(maybe.length > 0
        ? [
            {
              name: "...",
              code: `${helper("given")}(${printFields(maybe.map(([name, { code }]) => [name, code]))})`,
            },
          ]
        : []),
    ];
  };

  const placeOf = (path: string, scope: Scope) => {
    const keys = keysOf(resolveA2uiPath(path, ""));
    return path.startsWith("/")
      ? { steps: keys, path: keys }
      : { steps: [...scope.steps, ...keys], path: [...scope.path, ...keys] };
  };

  const read = (steps: readonly Step[]) => {
    usesData = true;
    return sample.read(steps, "props.data", target.read);
  };

  const callOf = (value: A2uiFields, scope: Scope): Expression => {
    const called = value["@call"];
    if (called === "@index") {
      const row = scope.rows.at(-1);
      const args = value["args"];
      const offset = isRecord(args) ? args["offset"] : undefined;
      if (!row) throw new Unsupported("uses the place in a list outside a list");
      row.used = true;
      return {
        code: typeof offset === "number" ? `${row.index} + ${offset}` : row.index,
        types: ["number"],
        optional: false,
      };
    }
    const spec =
      typeof called === "string" && Object.hasOwn(a2uiFunctionSpecs, called)
        ? a2uiFunctionSpecs[called as keyof typeof a2uiFunctionSpecs]
        : undefined;
    const catalogId = value["catalogId"] ?? surface.catalogId;
    if (!spec || (catalogId !== a2uiBasicCatalogId && catalogId !== culmenCatalogId))
      throw new Unsupported(`calls ${String(called)}, which only the agent has`);
    if (spec.returnType === "void") throw new Unsupported(`calls ${String(called)} with no press`);
    const args = isRecord(value["args"]) ? value["args"] : {};
    if (called === "formatString") return templateOf(args["value"], scope);
    const code = printCall(helper("callA2ui"), [print(called), anyOf(args, scope).code]);
    if (spec.returnType === "string")
      return { code: `${helper("toA2uiText")}(${code})`, types: ["string"], optional: false };
    if (spec.returnType === "boolean")
      return { code: `${helper("toA2uiBoolean")}(${code})`, types: ["boolean"], optional: false };
    return { code, types: ["unknown"], optional: false };
  };

  const partsOf = (template: unknown, scope: Scope) => {
    if (typeof template !== "string" || token.test(template))
      throw new Unsupported("fills in a text that comes from data");
    const expressions: Expression[] = [];
    const filled = fillA2uiTemplate(template, (expression) => {
      expressions.push(textOf(expression, scope)!);
      return `\uE000${expressions.length - 1}\uE001`;
    });
    return { filled, expressions };
  };

  const templateOf = (template: unknown, scope: Scope): Expression => {
    const { filled, expressions } = partsOf(template, scope);
    const parts = split(filled, expressions);
    return {
      code: parts.some((part) => "code" in part) ? printTemplate(parts) : print(filled),
      types: ["string"],
      optional: false,
    };
  };

  const anyOf = (value: unknown, scope: Scope): Expression => {
    if (Array.isArray(value)) {
      const items = value.map((item) => anyOf(item, scope));
      return {
        code: printList(items.map(({ code }) => code)),
        types: [`readonly (${items.flatMap(({ types }) => types).join(" | ") || "never"})[]`],
        optional: false,
      };
    }
    if (!isRecord(value)) return literal(value);
    const path = pathOf(value);
    if (path !== undefined) return read(placeOf(path, scope).steps);
    if (Object.hasOwn(value, "@call")) return callOf(value, scope);
    const fields = Object.entries(value).map(([name, item]) => {
      if (/^@(?!@)/.test(name)) throw new Unsupported(`uses ${name}, which is reserved`);
      return [name.startsWith("@@") ? name.slice(1) : name, anyOf(item, scope)] as const;
    });
    return {
      code: printFields(fields.map(([name, { code }]) => [name, code])),
      types: [
        printType(
          fields.map(
            ([name, { types, optional }]) =>
              `${objectKey(name)}: ${types.join(" | ")}${optional ? " | undefined" : ""}`,
          ),
        ),
      ],
      optional: false,
    };
  };

  const convert = (
    value: unknown,
    scope: Scope,
    required: boolean,
    {
      start,
      type,
      fixed,
      isExact,
      wrap,
    }: {
      start: unknown;
      type: string;
      fixed: (value: unknown) => unknown;
      isExact: (expression: Expression) => boolean;
      wrap: (code: string) => string;
    },
  ): Expression | undefined => {
    if (value === undefined || value === null) return required ? literal(start) : undefined;
    if (!isDynamic(value)) {
      const converted = fixed(value);
      return converted === undefined ? undefined : literal(converted);
    }
    const path = pathOf(value);
    if (path !== undefined) {
      const { steps } = placeOf(path, scope);
      sample.expect(steps, type);
    }
    const found = anyOf(value, scope);
    const types = found.types.filter((item) => item !== "null");
    if (types.length > 0 && isExact({ ...found, types })) {
      const isNull = types.length < found.types.length;
      if (required && (found.optional || isNull))
        return { code: `(${found.code} ?? ${print(start)})`, types, optional: false };
      return isNull ? { code: `${found.code} ?? undefined`, types, optional: true } : found;
    }
    const empty = found.optional || found.types.includes("null") || found.types.includes("unknown");
    return !required && empty && path !== undefined
      ? {
          code: `${found.code} == null ? undefined : ${wrap(found.code)}`,
          types: [type],
          optional: true,
        }
      : { code: wrap(found.code), types: [type], optional: false };
  };

  const textOf = (value: unknown, scope: Scope, required = true) =>
    convert(value, scope, required, {
      start: "",
      type: "string",
      fixed: toA2uiText,
      isExact: isText,
      wrap: (code) => `${helper("toA2uiText")}(${code})`,
    });

  const booleanOf = (value: unknown, scope: Scope, required = true) =>
    convert(value, scope, required, {
      start: false,
      type: "boolean",
      fixed: toA2uiBoolean,
      isExact: ({ types }) => types.join() === "boolean",
      wrap: (code) => `${helper("toA2uiBoolean")}(${code})`,
    });

  const numberOf = (value: unknown, scope: Scope, required = false, start = 0) => {
    const found = convert(value, scope, required, {
      start,
      type: "number",
      fixed: toA2uiNumber,
      isExact: ({ types }) => types.join() === "number",
      wrap: (code) =>
        required
          ? printCall(helper("numberOr"), [code, String(start)])
          : `${helper("toA2uiNumber")}(${code})`,
    });
    return found && !required && found.code.includes("toA2uiNumber")
      ? { ...found, optional: true }
      : found;
  };

  const optionOf = (
    value: unknown,
    scope: Scope,
    options: readonly (string | number)[],
  ): Expression | undefined => {
    const accepts = (item: unknown) => options.some((option) => option === item);
    if (!isDynamic(value)) return accepts(value) ? literal(value) : undefined;
    const path = pathOf(value);
    if (path === undefined) throw new Unsupported("calculates a value that has a fixed set");
    const { steps } = placeOf(path, scope);
    sample.narrow(
      steps,
      options.map((option) => print(option)),
      accepts,
    );
    const found = read(steps);
    return found.types.includes("null")
      ? { ...found, code: `${found.code} ?? undefined`, optional: true }
      : found;
  };

  const attempt = <T>(
    { id, raw }: Pick<Part, "id" | "raw">,
    what: string,
    write: () => T,
    instead: () => T,
    outcome = "is fixed",
  ): T => {
    try {
      return write();
    } catch (error) {
      if (!(error instanceof Unsupported) && !(error instanceof A2uiProblem)) throw error;
      notes.push(
        `${raw.component} ${id}: ${what} ${outcome}, because it ${error instanceof Unsupported ? error.message : "holds an expression that is not valid"}.`,
      );
      return instead();
    }
  };

  const changeOf = (steps: readonly Step[], value: string) => {
    usesData = true;
    return printCall("props.onDataChange", [sample.change(steps, "props.data", value)]);
  };

  const checksOf = (part: Part) => {
    const checks = part.raw["@checks"];
    const written = (Array.isArray(checks) ? checks : []).filter(isRecord).flatMap((check) =>
      attempt(
        part,
        "a check",
        () => {
          const message = check["message"];
          return [
            printList([
              anyOf(check["condition"], part.scope).code,
              ...(typeof message === "string" ? [quote(message)] : []),
            ]),
          ];
        },
        () => [],
        "is left out and stops nothing",
      ),
    );
    return written.length > 0 ? printCall(helper("firstProblem"), written) : undefined;
  };

  const problemOf = (part: Part) => {
    const checks = checksOf(part);
    if (checks === undefined) return undefined;
    usesTouched = true;
    const name = part.scope.names(`${camelCase(part.id)}Problem`, "problem");
    part.scope.statements.push(
      target.derive(
        name,
        `${target.read("touched")}.includes(${keyOf(part)}) ? ${checks} : undefined`,
      ),
    );
    return target.read(name);
  };

  const handlerOf = (
    part: Part,
    steps: readonly Step[],
    problem: string | undefined,
    value = "value",
    parameter = "value",
  ): Expression => {
    const change = changeOf(steps, value);
    const code =
      problem === undefined
        ? `(${parameter}) =>${change.length > 60 ? `\n${indent(change)}` : ` ${change}`}`
        : `(${parameter}) => {\n${indent(`${change};\nsetTouched((ids) => [...ids, ${keyOf(part)}]);`)}\n}`;
    return { code, types: [], optional: false };
  };

  const propOf = ({ id, raw }: Part, kind: string, wanted: string) => {
    const key = `${kind} ${wanted}`;
    const known = eventProps.get(key);
    if (known !== undefined) return known;
    const plain = `on${pascalCase(wanted) || "Press"}`;
    const prop = eventName(plain, plain);
    eventProps.set(key, prop);
    if (prop !== plain || pascalCase(wanted) === "")
      notes.push(`${raw.component} ${id}: its ${kind} ${quote(wanted)} calls ${prop}.`);
    return prop;
  };

  const pressOf = (part: Part): Expression | undefined => {
    const { action } = part.raw;
    if (!isRecord(action)) return undefined;
    return attempt(
      part,
      "its press",
      () => {
        const { functionCall, event } = action;
        const callback = (kind: string, wanted: string, context: unknown) => {
          const prop = propOf(part, kind, wanted);
          const contexts = events.get(prop) ?? new Set();
          events.set(prop, contexts);
          if (!isRecord(context) || Object.keys(context).length === 0) {
            if (!withContext.has(prop)) return pressed(`props.${prop}()`);
            contexts.add("{}");
            return pressed(`props.${prop}({})`);
          }
          const { code, types } = anyOf(context, part.scope);
          contexts.add(types[0]!);
          return pressed(printCall(`props.${prop}`, [code]));
        };
        if (isRecord(functionCall)) {
          const called = String(functionCall["@call"]);
          const args = functionCall["args"];
          if (called === "openUrl")
            return pressed(
              printCall(helper("callA2ui"), [quote(called), anyOf(args ?? {}, part.scope).code]),
            );
          return Object.hasOwn(a2uiFunctionSpecs, called)
            ? undefined
            : callback("function", called, args);
        }
        if (!isRecord(event) || typeof event["name"] !== "string") return undefined;
        if (event["userMessage"] !== undefined)
          notes.push(
            `${part.raw.component} ${part.id}: its message for the conversation is left out.`,
          );
        return callback("event", event["name"], event["context"]);
      },
      () => undefined,
      "is left out",
    );
  };

  const wrapped = (part: Part, markup: readonly Markup[]): Markup[] => {
    const { raw, node, scope } = part;
    const given = isRecord(raw["@accessibility"]) ? raw["@accessibility"] : {};
    const { live, hidden } = node?.accessibility ?? {};
    if (!Object.hasOwn(raw, "weight") && live === undefined && hidden === undefined)
      return [...markup];
    const weight = node?.props["weight"];
    if (isDynamic(raw["weight"])) notes.push(`${raw.component} ${part.id}: its weight is fixed.`);
    const hides = attempt(
      part,
      "whether it is hidden",
      () => booleanOf(given["hidden"], scope, false),
      () => (hidden ? literal(true) : undefined),
    );
    return [
      {
        tag: "div",
        attributes: [
          { name: target.className, text: "culmen-a2ui-surface__item" },
          ...(typeof weight === "number" && weight > 0
            ? [{ name: "style", code: `{ flex: "${weight} 1 0" }` }]
            : []),
          ...(live === undefined ? [] : [{ name: "aria-live", text: live }]),
          ...(live === undefined || live === "off"
            ? []
            : [{ name: "ref", code: helper("queueA2uiLive") }]),
          ...(hides === undefined || hides.code === "false"
            ? []
            : [
                {
                  name: "aria-hidden",
                  code: hides.code === "true" ? '"true"' : `${hides.code} ? "true" : undefined`,
                },
              ]),
        ],
        children: markup,
      },
    ];
  };

  const partAt = (id: unknown, scope: Scope, ancestors: readonly string[]): Markup[] => {
    const raw = typeof id === "string" ? own(surface.components, id) : undefined;
    if (typeof id !== "string") return [];
    if (!raw) {
      notes.push(`${quote(id)}: the surface has no such component, so it is left out.`);
      return [];
    }
    if (ancestors.includes(id)) {
      notes.push(`${raw.component} ${id}: it repeats inside itself, so the page stops there.`);
      return [];
    }
    count += 1;
    if (ancestors.length >= a2uiDepthLimit || count > a2uiNodeLimit) {
      notes.push("The screen is nested too deeply or is too large, so the rest is left out.");
      return [];
    }
    const pointer = scope.path
      .map((key) => `/${key.replaceAll("~", "~0").replaceAll("/", "~1")}`)
      .join("");
    const part = {
      id,
      raw,
      node: nodes.get(`${id}@${pointer}`),
      scope,
      ancestors: [...ancestors, id],
    };
    const catalogId = raw["@catalogId"] ?? surface.catalogId;
    const draw = drawing(catalogId, raw.component);
    if (!draw) {
      notes.push(`${raw.component} ${id}: this component is not known, so it is left out.`);
      return [];
    }
    return attempt(
      part,
      "the component",
      () => wrapped(part, draw(part)),
      () => [],
      "is left out",
    );
  };

  const childrenOf = (given: unknown, { scope, ancestors, ...part }: Part): Markup[] => {
    if (Array.isArray(given)) return given.flatMap((id) => partAt(id, scope, ancestors));
    if (!isRecord(given)) return partAt(given, scope, ancestors);
    if (typeof given["path"] !== "string") return [];
    const { steps, path } = placeOf(given["path"], scope);
    return attempt(
      part,
      "a list",
      () => {
        if (!sample.addRow(steps, path)) throw new Unsupported("repeats over data that is no list");
        const last = path.at(-1) ?? "";
        const names = scope.names;
        const row: Row = {
          item: names(
            singular(last).replace(/^[A-Z]/, (first) => first.toLowerCase()),
            "item",
          ),
          index: names("index", "index"),
          used: false,
        };
        const statements: string[] = [];
        const list = read(steps);
        const several = sample.valuesAt(steps);
        if (!several.every((value) => value == null || Array.isArray(value)))
          throw new Unsupported("repeats over data that is no list");
        const markup = partAt(
          given["componentId"],
          {
            path: [...path, "0"],
            steps: [...steps, row],
            rows: [...scope.rows, row],
            statements,
            names,
          },
          ancestors,
        );
        hook(framework === "solid" ? "For" : "Fragment");
        const inner =
          framework === "solid"
            ? printFragment(markup)
            : printMarkup({
                tag: "Fragment",
                attributes: [{ name: "key", code: row.index }],
                children: markup,
              });
        const body =
          statements.length === 0
            ? printBlock(inner)
            : `{\n${indent([...statements, `return ${printBlock(inner)};`].join("\n"))}\n}`;
        return [
          target.each(
            list.optional || several.includes(null) ? `(${list.code} ?? [])` : list.code,
            row,
            body,
          ),
        ];
      },
      () => [],
      "is left out",
    );
  };

  const styled = (name: string): Attribute => ({
    name: target.className,
    text: `culmen-a2ui-surface__${name}`,
  });

  const accessible = (part: Part, name: "label" | "description") => {
    const given = part.raw["@accessibility"];
    return attempt(
      part,
      `its accessible ${name}`,
      () => (isRecord(given) ? textOf(given[name], part.scope, false) : undefined),
      () => {
        const shown = part.node?.accessibility[name];
        return shown === undefined ? undefined : literal(shown);
      },
    );
  };

  const textAt = (part: Part, name: string, required = true) =>
    attempt(
      part,
      `its ${name}`,
      () => textOf(part.raw[name], part.scope, required),
      () => literal(toA2uiText(part.node?.props[name])),
    );

  const fixedProp = (part: Part, name: string) => {
    if (isDynamic(part.raw[name]))
      notes.push(`${part.raw.component} ${part.id}: its ${name} is fixed.`);
    return part.node?.props[name];
  };

  const shownIn = ({ id, scope }: Part, name: string) =>
    (nodesById.get(id) ?? [])
      .filter((node) => node.scope.split("/").length === Math.max(1, scope.path.length + 1))
      .map((node) => node.props[name]);

  const fixedText = (part: Part, name: string): Attribute | undefined => {
    const value = fixedProp(part, name);
    return typeof value === "string" ? { name: `data-${name}`, text: value } : undefined;
  };

  const boundTo = ({ raw, scope }: Part, name: string) => {
    const path = pathOf(raw[name]);
    return path === undefined ? undefined : placeOf(path, scope);
  };
  const useDialog = () => {
    usesDialog = true;
  };

  const finish = () => {
    const markup = partAt("root", page, []);
    const body = printMarkup(
      element("div", [{ name: target.className, text: "culmen-a2ui-surface" }], markup),
    );
    const state = framework === "solid" ? "createSignal" : "useState";
    const hooks = [
      ...(usesTouched ? [target.state("touched", "setTouched", "[]", "readonly string[]")] : []),
      ...(usesDialog
        ? [target.state("openDialogs", "setOpenDialogs", "[]", "readonly string[]")]
        : []),
    ];
    if (hooks.length > 0) hook(state);
    return {
      body,
      styles,
      names: importedNames,
      statements: [...hooks, ...page.statements],
      events,
      notes,
      usesData,
    };
  };

  return {
    accessible,
    anyOf,
    attempt,
    attributesOf,
    booleanOf,
    boundTo,
    checksOf,
    childrenOf,
    component,
    finish,
    fixedProp,
    fixedText,
    handlerOf,
    helper,
    keyOf,
    media,
    notes,
    numberOf,
    optionOf,
    partsOf,
    placeOf,
    pressOf,
    problemOf,
    read,
    sample,
    shownIn,
    styled,
    styles,
    target,
    templateOf,
    textAt,
    textOf,
    use,
    useDialog,
  };
};

export type Writer = ReturnType<typeof createWriter>;
