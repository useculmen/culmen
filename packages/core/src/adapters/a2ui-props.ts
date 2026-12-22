import { dataType, isOverLimit, isRowValue, isSafeUrl, type DataSpec } from "../contract.ts";
import { stateProps, type ComponentSpec, type StateSpec } from "../index.ts";
import type { A2uiMediaKind, A2uiNode } from "./a2ui.ts";
import { isRecord, own, toA2uiBoolean, toA2uiText, type A2uiFields } from "./a2ui-values.ts";

export interface A2uiPropsHost {
  readonly node: A2uiNode;
  readonly errors: readonly string[];
  readonly slot: (path: string) => unknown;
  readonly media: (url: unknown, kind: A2uiMediaKind) => string | undefined;
}

type Specs = Readonly<Record<string, DataSpec>>;

const slotPaths = (specs: Specs): string[] =>
  Object.entries(specs).flatMap(([name, spec]) => {
    if (spec.type === "component" || spec.type === "components") return [name];
    if (spec.type !== "list" || typeof spec.of === "string") return [];
    return slotPaths(spec.of).map((path) => `${name}/*/${path}`);
  });

export const a2uiSlots = (spec: Pick<ComponentSpec, "data">): readonly string[] =>
  slotPaths(spec.data ?? {});

const finite = (value: unknown) => {
  const number = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  return typeof number === "number" && Number.isFinite(number) ? number : undefined;
};

const texts = (value: unknown) =>
  (Array.isArray(value) ? value : [value])
    .filter((item) => item !== undefined && item !== null)
    .map(toA2uiText);

const numbers = (value: unknown) =>
  (Array.isArray(value) ? value : [value]).map(finite).filter((item) => item !== undefined);

const rows = (value: unknown) =>
  (Array.isArray(value) ? value : [])
    .filter(isRecord)
    .map((row) => Object.fromEntries(Object.entries(row).filter(([, cell]) => isRowValue(cell))));

const dataValue = (spec: DataSpec, value: unknown, path: string, host: A2uiPropsHost): unknown => {
  if (spec.type === "component" || spec.type === "components")
    return Object.hasOwn(host.node.slots, path) ? host.slot(path) : undefined;
  if (value === undefined || value === null) {
    if (!spec.required) return undefined;
    if (spec.type === "list") return [];
    return spec.type === "content" || spec.type === "string" ? "" : undefined;
  }
  switch (spec.type) {
    case "string":
    case "content":
      return toA2uiText(value);
    case "number":
      return finite(value);
    case "boolean":
      return toA2uiBoolean(value);
    case "url":
      return spec.loads
        ? host.media(value, spec.loads)
        : typeof value === "string" && isSafeUrl(value)
          ? value
          : undefined;
    case "option":
      return spec.options.find((option) => option === value);
    case "list": {
      const { of, single, strings } = spec;
      if (Array.isArray(value) && isOverLimit(spec, value))
        throw new RangeError(`${path} takes ${dataType(spec)}, not ${value.length}.`);
      if (of === "string")
        return single && !Array.isArray(value) ? toA2uiText(value) : texts(value);
      if (of === "number") return single && !Array.isArray(value) ? finite(value) : numbers(value);
      if (of === "row") return rows(value);
      return (Array.isArray(value) ? value : []).flatMap((item: unknown, index): unknown[] => {
        if (strings && typeof item === "string") return [item];
        return isRecord(item) ? [dataValues(of, item, `${path}/${index}/`, host)] : [];
      });
    }
  }
};

const defined = (entries: readonly (readonly [string, unknown])[]) =>
  Object.fromEntries(entries.filter(([, value]) => value !== undefined));

const dataValues = (specs: Specs, given: A2uiFields, prefix: string, host: A2uiPropsHost) =>
  defined(
    Object.entries(specs).map(([name, spec]) => [
      name,
      dataValue(spec, own(given, name), `${prefix}${name}`, host),
    ]),
  );

const pair = <T>(items: readonly T[]) => (items.length === 2 ? items : undefined);

const stateValue = (type: string, value: unknown, several: boolean): unknown => {
  const missing = value === undefined || value === null || value === "";
  if (missing && type.endsWith("| null") && !several) return null;
  switch (type.replace("readonly ", "").replace(" | null", "")) {
    case "string":
      return toA2uiText(value);
    case "number":
      return finite(value);
    case "boolean":
    case 'boolean | "mixed"':
      return toA2uiBoolean(value);
    case "string[]":
      return texts(value);
    case "number[]":
      return numbers(value);
    case "string | string[]":
      return several ? texts(value) : (texts(value)[0] ?? "");
    case "[number, number]":
      return pair(numbers(value));
    case "[string, string]":
      return pair(texts(value));
    default:
      return undefined;
  }
};

const states = (specs: Readonly<Record<string, StateSpec>>, node: A2uiNode) =>
  Object.entries(specs).flatMap(([name, { type }]): (readonly [string, unknown])[] => {
    const value = stateValue(type, node.props[name], toA2uiBoolean(node.props["multiple"]));
    if (Object.hasOwn(node.bindings, name)) return [[name, value]];
    return Object.hasOwn(node.props, name) ? [[stateProps(name).initial, value]] : [];
  });

export const a2uiProps = (spec: ComponentSpec, host: A2uiPropsHost): Record<string, unknown> => {
  const { node, errors } = host;
  const { label, description } = node.accessibility;
  const specs = spec.data ?? {};
  const options = Object.entries(spec.props).map(([name, { type }]) => {
    const value = node.props[name];
    if (type === "boolean")
      return [name, value === undefined ? undefined : toA2uiBoolean(value)] as const;
    return [name, type.find((option) => option === value)] as const;
  });
  const data = dataValues(specs, node.props, "", host);
  const named = Object.hasOwn(specs, "label") && !data["label"];
  const described = Object.hasOwn(specs, "description");
  const wrong = errors.length > 0;
  return {
    ...defined(options),
    ...data,
    ...defined(states(spec.state ?? {}, node)),
    ...(label === undefined ? {} : named ? { label } : { "aria-label": label }),
    ...(description === undefined || data["description"]
      ? {}
      : { [described ? "description" : "aria-description"]: description }),
    ...(Object.hasOwn(spec.props, "invalid") ? { invalid: wrong } : {}),
    ...(Object.hasOwn(specs, "error") ? { error: errors[0] } : {}),
    ...(spec.actions?.["press"] && !node.valid ? { disabled: true } : {}),
  };
};
