import { objectKey, printType, quote } from "./code.ts";
import { isRecord, own } from "../adapters/a2ui-values.ts";

export interface Row {
  readonly item: string;
  readonly index: string;
  used: boolean;
}

export type Step = string | Row;

export interface Expression {
  readonly code: string;
  readonly types: readonly string[];
  readonly optional: boolean;
}

export class Unsupported extends Error {}

interface Shape {
  readonly fields: Map<string, Shape>;
  row: Shape | undefined;
  readonly written: Set<string>;
  isRebuilt: boolean;
  readonly expected: Set<string>;
  narrow:
    | { readonly types: readonly string[]; readonly fits: (value: unknown) => boolean }
    | undefined;
}

const createShape = (): Shape => ({
  fields: new Map(),
  row: undefined,
  written: new Set(),
  isRebuilt: false,
  expected: new Set(),
  narrow: undefined,
});

const kindOf = (value: unknown) => (value === null ? "null" : typeof value);

const union = (types: Iterable<string>) => [...new Set(types)].join(" | ");

const position = (key: string) => (/^\d+$/.test(key) ? Number(key) : undefined);

const child = (value: unknown, key: string): unknown => {
  if (Array.isArray(value)) return value[position(key) ?? -1];
  return isRecord(value) ? own(value, key) : undefined;
};

export const isText = ({ types }: Pick<Expression, "types">) =>
  types.length > 0 && types.every((type) => type === "string" || type.startsWith('"'));

export const literalType = (value: unknown): string => {
  if (Array.isArray(value)) return `readonly (${union(value.map(literalType)) || "never"})[]`;
  if (isRecord(value))
    return printType(
      Object.entries(value).map(([name, item]) => `${objectKey(name)}: ${literalType(item)}`),
    );
  return kindOf(value);
};

const isObject = (value: unknown): value is object => typeof value === "object" && value !== null;

const copyData = (value: unknown): unknown =>
  value === undefined ? undefined : JSON.parse(JSON.stringify(value));

export const createSample = (given: unknown) => {
  const data = copyData(given) ?? (given === null ? null : {});
  const root = createShape();
  const added = new WeakSet<object>();
  const absent = new WeakSet<object>();

  const shapeAt = (steps: readonly Step[]) =>
    steps.reduce((shape, step) => {
      if (typeof step !== "string") return (shape.row ??= createShape());
      const found = shape.fields.get(step) ?? createShape();
      shape.fields.set(step, found);
      return found;
    }, root);

  const fieldOf = (value: unknown, key: string) => {
    const found = child(value, key);
    return isObject(found) && absent.has(found) ? undefined : found;
  };

  const valuesAt = (steps: readonly Step[]): readonly unknown[] =>
    steps.reduce<readonly unknown[]>(
      (values, step) =>
        typeof step === "string"
          ? values.map((value) => fieldOf(value, step))
          : values.flatMap((value) => (Array.isArray(value) ? (value as unknown[]) : [])),
      [data],
    );

  const markAbsent = (container: object) => {
    absent.add(container);
    return container;
  };

  const addList = (steps: readonly Step[]) => {
    const write = (target: unknown, [step, ...rest]: readonly Step[]): unknown => {
      if (step === undefined) return target === undefined ? markAbsent([]) : target;
      if (typeof step !== "string") {
        if (Array.isArray(target))
          target.forEach((item: unknown, at) => (target[at] = write(item, rest)));
        return target;
      }
      if (target === undefined) return markAbsent({ [step]: write(undefined, rest) });
      if (isRecord(target))
        Object.defineProperty(target, step, {
          value: write(own(target, step), rest),
          configurable: true,
          enumerable: true,
          writable: true,
        });
      return target;
    };
    write(data, steps);
  };

  const withoutAdded = (value: unknown): unknown => {
    if (Array.isArray(value)) return added.has(value) ? [] : value.map(withoutAdded);
    if (!isRecord(value)) return value;
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, item]) => !(isObject(item) && absent.has(item)))
        .map(([name, item]) => [name, withoutAdded(item)]),
    );
  };

  const typesOf = (shape: Shape, values: readonly unknown[]): string[] => {
    const present = values.filter((value) => value !== undefined);
    const lists = present.filter(Array.isArray);
    const records = present.filter(isRecord);
    const types = new Set(shape.written);
    if (shape.narrow && present.every((value) => value === null || shape.narrow!.fits(value))) {
      const nullable = types.has("null") || present.includes(null);
      return [...shape.narrow.types, ...(nullable ? ["null"] : [])];
    }
    for (const value of present)
      if (typeof value !== "object" || value === null) types.add(kindOf(value));
    const isKnownList = [...types, ...shape.expected].some((type) => type.endsWith("[]"));
    if (shape.row || (lists.length > 0 && (lists.flat().length > 0 || !isKnownList))) {
      const items = typesOf(shape.row ?? createShape(), lists.flat());
      types.add(
        items.length === 1 && /^(?:\w+|\{[^]*\})$/.test(items[0]!)
          ? `${/^\w+$/.test(items[0]!) && shape.written.size === 0 ? "" : "readonly "}${items[0]}[]`
          : `readonly (${union(items)})[]`,
      );
    }
    if (records.length > 0 || (lists.length === 0 && shape.fields.size > 0))
      types.add(
        printType(fieldsOf(shape, records, shape.isRebuilt && records.length < values.length)),
      );
    if (types.size === 0) for (const type of shape.expected) types.add(type);
    return types.size === 0 ? ["unknown"] : [...types];
  };

  const fieldsOf = (
    shape: Shape,
    records: readonly Readonly<Record<string, unknown>>[],
    hasGaps = false,
  ) => {
    const names = new Set([...records.flatMap(Object.keys), ...shape.fields.keys()]);
    return [...names].map((name) => {
      const optional =
        hasGaps ||
        records.length === 0 ||
        records.some((record) => fieldOf(record, name) === undefined);
      const types = typesOf(
        shape.fields.get(name) ?? createShape(),
        records.map((record) => fieldOf(record, name)),
      );
      return `${objectKey(name)}${optional ? "?" : ""}: ${union(types)}`;
    });
  };

  return {
    get data() {
      return data;
    },
    start: () => withoutAdded(data),
    valuesAt,
    addRow(steps: readonly Step[], path: readonly string[]) {
      if ([...shapeAt(steps).written].some((type) => type !== "null" && !type.endsWith("[]")))
        throw new Unsupported("shares its data with a part that takes other values");
      addList(steps);
      const list = path.reduce(child, data);
      if (!Array.isArray(list)) return false;
      if (list.length === 0) {
        list.push(undefined);
        added.add(list);
      }
      shapeAt(steps).row ??= createShape();
      return true;
    },
    write(steps: readonly Step[], ...types: readonly string[]) {
      const { narrow, row, written } = shapeAt(steps);
      const isOther = (type: string) =>
        type !== "null" && (narrow ? !narrow.types.includes(type) : row && !type.endsWith("[]"));
      if (types.some(isOther))
        throw new Unsupported("shares its data with a part that takes other values");
      for (const type of types) written.add(type);
    },
    expect(steps: readonly Step[], ...types: readonly string[]) {
      for (const type of types) shapeAt(steps).expected.add(type);
    },
    narrow(steps: readonly Step[], types: readonly string[], fits: (value: unknown) => boolean) {
      const shape = shapeAt(steps);
      if (valuesAt(steps).some((value) => value !== undefined && value !== null && !fits(value)))
        throw new Unsupported("holds a value that it does not take");
      if (
        [...shape.written].some((type) => type !== "null" && !types.includes(type)) ||
        (shape.narrow && union(shape.narrow.types) !== union(types))
      )
        throw new Unsupported("shares its data with a part that takes other values");
      shape.narrow = { types, fits };
      shape.expected.clear();
      for (const type of types) shape.expected.add(type);
    },
    read(steps: readonly Step[], base: string, read: (name: string) => string): Expression {
      const start = steps.findLastIndex((step) => typeof step !== "string");
      const row = steps[start];
      let code = typeof row === "object" ? read(row.item) : base;
      let optional = false;
      for (const [index, step] of steps.entries()) {
        if (index <= start || typeof step !== "string") continue;
        const found = valuesAt(steps.slice(0, index));
        const values = found.filter((value) => value !== undefined && value !== null);
        const inList = values.length > 0 && values.every(Array.isArray);
        if (!inList && !values.every(isRecord))
          throw new Unsupported("reads a field of a value that has none");
        const at = position(step);
        if (inList && at === undefined) throw new Unsupported("reads a name from a list");
        const key = inList ? `[${at}]` : isPlainKey(step) ? `.${step}` : `[${quote(step)}]`;
        optional ||= values.length < found.length;
        code += optional ? (key.startsWith(".") ? `?${key}` : `?.${key}`) : key;
        optional ||=
          inList ||
          values.length === 0 ||
          values.some((value) => fieldOf(value, step) === undefined);
      }
      const values = valuesAt(steps);
      return {
        code,
        types: typesOf(shapeAt(steps), values),
        optional,
      };
    },
    change(steps: readonly Step[], base: string, value: string): string {
      let depth = 0;
      const change = (
        target: string,
        [step, ...rest]: readonly Step[],
        before: readonly Step[],
      ): string => {
        if (step === undefined) return value;
        const next = [...before, step];
        const values = valuesAt(before);
        const at = typeof step === "string" ? position(step) : undefined;
        if (typeof step !== "string" || values.some(Array.isArray)) {
          if (typeof step === "string" && at === undefined)
            throw new Unsupported("writes a name into a list");
          if (typeof step === "string" && values.some((list) => child(list, step) === undefined))
            throw new Unsupported("writes to a place that a list does not have yet");
          depth += 1;
          const suffix = depth === 1 ? "" : String(depth);
          const [entry, place] = [`entry${suffix}`, `at${suffix}`];
          if (typeof step !== "string") step.used = true;
          const wanted = typeof step === "string" ? at : step.index;
          const list = values.every(Array.isArray) ? target : `(${target} ?? [])`;
          return `${list}.map((${entry}, ${place}) => (${place} === ${wanted} ? ${change(entry, rest, next)} : ${entry}))`;
        }
        shapeAt(before).isRebuilt = true;
        const isMissing = values.some((found) => found === undefined || found === null);
        const key = isPlainKey(step)
          ? `${isMissing ? "?" : ""}.${step}`
          : `${isMissing ? "?." : ""}[${quote(step)}]`;
        return `{ ...${target}, ${objectKey(step)}: ${change(target + key, rest, next)} }`;
      };
      return change(base, steps, []);
    },
    types: () => typesOf(root, [data]),
    fields: () => (isRecord(data) ? fieldsOf(root, [data]) : undefined),
  };
};

const isPlainKey = (key: string) => /^[A-Za-z_$][\w$]*$/.test(key) && key !== "__proto__";

export type Sample = ReturnType<typeof createSample>;
