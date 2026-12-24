import type { DataSpec } from "../contract.ts";
import { stateProps, type ComponentSpec } from "../spec.ts";
import { a2uiMediaUrl, type A2uiMediaKind } from "../adapters/a2ui.ts";
import { a2uiProps, a2uiSlots } from "../adapters/a2ui-props.ts";
import { isRecord, own, toA2uiBoolean } from "../adapters/a2ui-values.ts";
import { Unsupported, type Expression, type Row, type Step } from "./data.ts";
import {
  print,
  printBlock,
  printCall,
  printFields,
  printFragment,
  printList,
  printObject,
  objectKey,
  kebabCase,
  type Markup,
  quote,
} from "./code.ts";
import { originsOf } from "./basic-parts.ts";
import {
  contentOf,
  element,
  invalid,
  isDynamic,
  literal,
  pathOf,
  orEmpty,
  type Draw,
  type Part,
  type Writer,
} from "./writer.ts";
const acceptsData = (
  spec: DataSpec,
  value: unknown,
  loads: (url: unknown, kind: A2uiMediaKind) => boolean,
): boolean => {
  switch (spec.type) {
    case "string":
    case "content":
      return typeof value === "string";
    case "url":
      return typeof value === "string" && (spec.loads === undefined || loads(value, spec.loads));
    case "number":
      return Number.isFinite(value);
    case "boolean":
      return typeof value === "boolean";
    case "option":
      return spec.options.some((option) => option === value);
    case "component":
    case "components":
      return false;
    case "list": {
      const { of, strings } = spec;
      return (
        Array.isArray(value) &&
        value.every((item) => {
          if (item === undefined) return true;
          if (of === "string" || of === "number") return typeof item === of;
          if (strings && typeof item === "string") return true;
          if (!isRecord(item)) return false;
          return of === "row"
            ? Object.values(item).every((cell) => cell === null || typeof cell !== "object")
            : Object.entries(of).every(([name, field]) => {
                const found = own(item, name);
                return found === undefined ? !field.required : acceptsData(field, found, loads);
              });
        })
      );
    }
  }
};

const isScalar = ({ type }: DataSpec) =>
  type === "option" || type === "number" || type === "boolean";

export const culmenPart = (writer: Writer, spec: ComponentSpec): Draw => {
  const {
    accessible,
    anyOf,
    attempt,
    attributesOf,
    booleanOf,
    boundTo,
    checksOf,
    childrenOf,
    component,
    handlerOf,
    helper,
    media,
    notes,
    numberOf,
    optionOf,
    placeOf,
    pressOf,
    problemOf,
    read,
    sample,
    styles,
    target,
    textOf,
    use,
  } = writer;
  const slotOf = (given: unknown, part: Part): string | undefined => {
    const markup = childrenOf(given, part);
    if (markup.length === 0) return undefined;
    const [only] = markup;
    return only && markup.length === 1 && "text" in only ? quote(only.text) : printFragment(markup);
  };

  const wantData = (steps: readonly Step[], field: DataSpec) => {
    if (field.type === "option") {
      if (sample.valuesAt(steps).length > 0)
        sample.narrow(
          steps,
          field.options.map((option) => print(option)),
          (item) => field.options.some((option) => option === item),
        );
      return;
    }
    if (field.type !== "list" || typeof field.of === "string") return;
    const row: Row = { item: "", index: "", used: false };
    for (const [name, inner] of Object.entries(field.of)) {
      const place = [...steps, row, name];
      if (sample.valuesAt(place).some((value) => value !== undefined)) wantData(place, inner);
    }
  };

  const loadsAsIs = (url: unknown, kind: A2uiMediaKind) => a2uiMediaUrl(url, kind, media) === url;

  const typeOfData = (field: DataSpec): string => {
    if (field.type === "option") return field.options.map((option) => print(option)).join(" | ");
    if (field.type === "number" || field.type === "boolean") return field.type;
    if (field.type !== "list") return "string";
    const { of } = field;
    if (of === "row")
      return "readonly Readonly<Record<string, string | number | boolean | null>>[]";
    if (typeof of === "string") return `${of}[]`;
    const fields = Object.entries(of)
      .filter(([, inner]) => inner.type !== "component" && inner.type !== "components")
      .map(
        ([name, inner]) => `${objectKey(name)}${inner.required ? "" : "?"}: ${typeOfData(inner)}`,
      );
    return `readonly { ${fields.join("; ")} }[]`;
  };

  const refusedUrl = (field: DataSpec, given: unknown, { id, raw }: Part) => {
    if (field.type !== "url" || given === undefined) return undefined;
    notes.push(`${raw.component} ${id}: an address that the app does not load is left out.`);
    return field.required ? literal("") : undefined;
  };

  const dataOf = (
    field: DataSpec,
    given: unknown,
    part: Part,
    fixed: unknown,
  ): Expression | undefined => {
    const { scope } = part;
    if (field.type === "component" || field.type === "components") {
      const code = given === undefined ? undefined : slotOf(given, part);
      return code === undefined ? undefined : { code, types: [], optional: false };
    }
    if (!isDynamic(given) && !(field.type === "list" && typeof field.of === "object"))
      return fixed === undefined ? refusedUrl(field, given, part) : literal(fixed);
    if (given === undefined) return fixed === undefined ? undefined : literal(fixed);
    const mandatory = field.required === true;
    switch (field.type) {
      case "string":
      case "content":
        return textOf(given, scope, mandatory);
      case "number":
        return numberOf(given, scope);
      case "boolean":
        return booleanOf(given, scope, false);
      case "option":
        return optionOf(given, scope, field.options);
      case "url": {
        const url = textOf(given, scope, mandatory)!;
        if (field.loads === undefined)
          return url.optional
            ? { ...url, code: `${url.code} && ${helper("safeUrl")}(${url.code})` }
            : { ...url, code: `${helper("safeUrl")}(${url.code})` };
        if (typeof fixed !== "string") return refusedUrl(field, given, part);
        use("@culmen/core/adapters/a2ui", "a2uiMediaUrl");
        const { loads } = field;
        const path = pathOf(given);
        const urls = path === undefined ? [fixed] : sample.valuesAt(placeOf(path, scope).steps);
        const loaded = urls.filter((item) => typeof item === "string" && loadsAsIs(item, loads));
        const origins = originsOf(loaded as string[], loads);
        const code = printCall("a2uiMediaUrl", [url.code, quote(loads), print(origins)]);
        return mandatory
          ? { code: `${code} ?? ""`, types: ["string"], optional: false }
          : { code, types: ["string"], optional: true };
      }
      case "list": {
        const { of, single, strings } = field;
        const path = pathOf(given);
        if (path !== undefined) {
          const { steps } = placeOf(path, scope);
          const values = sample.valuesAt(steps).filter((value) => value !== undefined);
          const alone = values.length > 0 && single && values.every((value) => typeof value === of);
          if (!alone && !values.every((value) => acceptsData(field, value, loadsAsIs)))
            throw new Unsupported("holds data that the component does not take as it is");
          wantData(steps, field);
          sample.expect(steps, typeOfData(field));
          const found = read(steps);
          return mandatory && (found.optional || found.types.includes("null"))
            ? { ...found, code: `${found.code} ?? []`, optional: false }
            : found;
        }
        if (!Array.isArray(given)) throw new Unsupported("calculates a list");
        if (typeof of === "string") {
          if (of !== "row")
            return {
              code: printList(
                given.flatMap((item) => {
                  const written = of === "string" ? textOf(item, scope) : numberOf(item, scope);
                  if (written?.optional)
                    throw new Unsupported("holds a number that may be missing");
                  return written ? [written.code] : [];
                }),
              ),
              types: [],
              optional: false,
            };
          return anyOf(given, scope);
        }
        const shown = Array.isArray(fixed) ? fixed : [];
        const hasSlots = a2uiSlots({ data: of }).length > 0;
        const items = given.map((item: unknown, index) => {
          if (strings && typeof item === "string") return quote(item);
          const found: unknown = shown[index];
          const fields = Object.entries(of).flatMap(([name, inner]) => {
            const value = isRecord(item) ? own(item, name) : undefined;
            const code = dataOf(inner, value, part, isRecord(found) ? own(found, name) : undefined);
            if (!code) return [];
            return [
              code.optional
                ? `...${helper("given")}(${printFields([[name, code.code]])})`
                : hasSlots && (code.types.length === 0 || isDynamic(value))
                  ? target.field(objectKey(name), printBlock(code.code))
                  : `${objectKey(name)}: ${code.code}`,
            ];
          });
          return printObject(fields);
        });
        return { code: printList(items), types: [], optional: false };
      }
    }
  };

  const stateOf = (
    part: Part,
    name: string,
    type: string,
    problem: string | undefined,
    fixed: unknown,
  ): [string, Expression][] => {
    const { raw, scope, node } = part;
    const names = stateProps(name);
    const base = type.replace("readonly ", "").replace(" | null", "");
    const nullable = type.endsWith("| null");
    const place = boundTo(part, name);
    if (!place) {
      if (!Object.hasOwn(raw, name)) return [];
      const start = attempt(
        part,
        name,
        () => {
          if (!isDynamic(raw[name])) return fixed === undefined ? undefined : literal(fixed);
          if (base === "string") return textOf(raw[name], scope);
          if (base.startsWith("boolean")) return booleanOf(raw[name], scope);
          if (base === "number") return numberOf(raw[name], scope);
          throw new Unsupported("calculates a list");
        },
        () => (fixed === undefined ? undefined : literal(fixed)),
      );
      return start ? [[names.initial, start]] : [];
    }
    const { steps } = place;
    const several = toA2uiBoolean(node?.props["multiple"]);
    const written = (...types: string[]) =>
      sample.write(steps, ...types, ...(nullable && !several ? ["null"] : []));
    const change = (): [string, Expression] => [names.change, handlerOf(part, steps, problem)];
    const scalar = (types: string, start: unknown): [string, Expression][] => {
      written(types);
      const values = sample.valuesAt(steps);
      const found = read(steps);
      const isOther = (other: string) =>
        other !== "null" && other !== types && !(types === "string" && other.startsWith('"'));
      if (found.types.some(isOther)) {
        const convertTo = { string: textOf, number: numberOf, boolean: booleanOf }[types]!;
        return [[names.value, convertTo(raw[name], scope)!], change()];
      }
      if (!nullable && (found.optional || values.includes(null))) {
        const code = `(${found.code} ?? ${print(start)})`;
        return [[names.value, { ...found, code, optional: start === undefined }], change()];
      }
      if (!nullable) return [[names.value, found], change()];
      const instead = values.includes("") ? " || null" : found.optional ? " ?? null" : "";
      return [[names.value, { ...found, code: found.code + instead, optional: false }], change()];
    };
    if (base === "string") return scalar("string", nullable ? null : "");
    if (base.startsWith("boolean")) return scalar("boolean", false);
    if (base === "number") return scalar("number", nullable ? null : undefined);
    if (base === "string | string[]" && !several) return scalar("string", nullable ? null : "");
    const pair = /^\[(\w+), \w+\]$/.exec(base)?.[1];
    const of = pair ?? (base.startsWith("number") ? "number" : "string");
    const fits = (value: unknown) =>
      Array.isArray(value) &&
      value.every((item) => typeof item === of) &&
      (pair === undefined || value.length === 2);
    if (pair) {
      sample.narrow(steps, [`readonly [${pair}, ${pair}]`], fits);
    } else {
      written(`readonly ${of}[]`);
    }
    if (
      !sample.valuesAt(steps).every((value) => value === undefined || value === null || fits(value))
    )
      throw new Unsupported("holds data that the component does not take as it is");
    if (pair && nullable) sample.write(steps, "null");
    const found = read(steps);
    if (!found.optional && (nullable || !sample.valuesAt(steps).includes(null)))
      return [[names.value, found], change()];
    const start = pair ? (nullable ? null : undefined) : [];
    const code = `${found.code} ?? ${print(start)}`;
    return [[names.value, { ...found, code, optional: start === undefined }], change()];
  };

  return (part) => {
    const { raw, node, scope } = part;
    if (!node) return [];
    let fixed: Readonly<Record<string, unknown>>;
    try {
      fixed = a2uiProps(spec, {
        node,
        errors: [],
        slot: () => undefined,
        media: (url, kind) => a2uiMediaUrl(url, kind, media),
      });
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      notes.push(`${raw.component} ${part.id}: it is left out. ${error.message}`);
      return [];
    }
    const data = spec.data ?? {};
    const props = new Map<string, Expression>();
    const set = (name: string, expression: Expression | undefined) => {
      if (expression) props.set(name, expression);
    };
    const literalOf = (name: string) =>
      fixed[name] === undefined ? undefined : literal(fixed[name]);
    let children: Markup[] = [];
    for (const [name, { type }] of Object.entries(spec.props))
      if (name !== "invalid")
        set(
          name,
          attempt(
            part,
            name,
            () =>
              type === "boolean"
                ? booleanOf(raw[name], scope, false)
                : optionOf(raw[name], scope, type),
            () => literalOf(name),
          ),
        );
    for (const [name, field] of Object.entries(data)) {
      if (name === "children" && (field.type === "components" || field.type === "component")) {
        children = raw[name] === undefined ? [] : childrenOf(raw[name], part);
        continue;
      }
      const found = attempt(
        part,
        name,
        () => dataOf(field, raw[name], part, fixed[name]),
        () => literalOf(name),
      );
      if (field.required && isScalar(field) && (!found || found.optional))
        throw new Unsupported(`has no ${name}`);
      if (name === "children" && field.type === "content")
        children = found ? contentOf(orEmpty(found)) : [];
      else set(name, found);
    }
    const label = accessible(part, "label");
    const description = accessible(part, "description");
    if (label) {
      const named =
        Object.hasOwn(data, "label") && [undefined, '""'].includes(props.get("label")?.code);
      set(named ? "label" : "aria-label", named ? orEmpty(label) : label);
    }
    if (description && !props.has("description"))
      set(Object.hasOwn(data, "description") ? "description" : "aria-description", description);
    const problem = Object.hasOwn(spec.props, "invalid") ? problemOf(part) : undefined;
    for (const [name, expression] of invalid(problem))
      if (name === "invalid" || Object.hasOwn(data, "error")) set(name, expression);
    for (const [name, { type }] of Object.entries(spec.state ?? {}))
      for (const [prop, expression] of attempt(
        part,
        name,
        () => stateOf(part, name, type, problem, fixed[stateProps(name).initial]),
        (): [string, Expression][] => {
          const value = fixed[name];
          return value === undefined ? [] : [[stateProps(name).initial, literal(value)]];
        },
      ))
        set(prop, expression);
    if (spec.actions?.["press"]) {
      const checks = checksOf(part);
      if (checks !== undefined)
        set("disabled", { code: `${checks} !== undefined`, types: ["boolean"], optional: false });
      set("onClick", pressOf(part));
    }
    styles.add(kebabCase(spec.name));
    const attributes = attributesOf(props);
    return [element(component(spec.name), attributes, children)];
  };
};
