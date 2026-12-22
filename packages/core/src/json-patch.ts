export interface JsonPatchOperation {
  readonly op: string;
  readonly path: string;
  readonly from?: string;
  readonly value?: unknown;
}

const isSame = (a: unknown, b: unknown): boolean => {
  if (!isContainer(a) || !isContainer(b)) return a === b;
  const keys = Object.keys(a);
  return (
    Array.isArray(a) === Array.isArray(b) &&
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && isSame(Reflect.get(a, key), Reflect.get(b, key)))
  );
};

const segments = (pointer: string) =>
  pointer
    .split("/")
    .slice(1)
    .map((segment) => segment.replaceAll("~1", "/").replaceAll("~0", "~"));

const fail = (pointer: string): never => {
  throw new Error(`There is no "${pointer}" to patch.`);
};

const isContainer = (value: unknown): value is Record<string, unknown> | unknown[] =>
  typeof value === "object" && value !== null;

const read = (target: unknown, pointer: string): unknown =>
  segments(pointer).reduce<unknown>(
    (value, key) =>
      isContainer(value) && Object.hasOwn(value, key)
        ? (value as Record<string, unknown>)[key]
        : fail(pointer),
    target,
  );

const change = (
  target: unknown,
  pointer: string,
  apply: (parent: Record<string, unknown> | unknown[], key: string) => void,
) => {
  const path = segments(pointer);
  const key = path.pop();
  const parent = read(target, pointer.slice(0, pointer.lastIndexOf("/")));
  if (key === undefined || !isContainer(parent)) return fail(pointer);
  apply(parent, key);
};

const add = (target: unknown, pointer: string, value: unknown): unknown => {
  if (pointer === "") return value;
  change(target, pointer, (parent, key) => {
    if (Array.isArray(parent)) {
      const index = key === "-" ? parent.length : Number(key);
      if (!Number.isInteger(index) || index < 0 || index > parent.length) fail(pointer);
      parent.splice(index, 0, value);
    } else
      Object.defineProperty(parent, key, {
        value,
        configurable: true,
        enumerable: true,
        writable: true,
      });
  });
  return target;
};

const remove = (target: unknown, pointer: string): unknown => {
  if (pointer === "") return undefined;
  read(target, pointer);
  change(target, pointer, (parent, key) => {
    if (Array.isArray(parent)) parent.splice(Number(key), 1);
    else delete parent[key];
  });
  return target;
};

export const applyJsonPatch = (value: unknown, operations: readonly JsonPatchOperation[]) =>
  operations.reduce<unknown>((target, { op, path, from = "", value: next }) => {
    switch (op) {
      case "add":
        return add(target, path, structuredClone(next));
      case "remove":
        return remove(target, path);
      case "replace":
        return add(remove(target, path), path, structuredClone(next));
      case "copy":
        return add(target, path, structuredClone(read(target, from)));
      case "move": {
        const moved = read(target, from);
        return add(remove(target, from), path, moved);
      }
      case "test":
        if (!isSame(read(target, path), next)) fail(path);
        return target;
      default:
        throw new Error(`"${op}" is not a JSON Patch operation.`);
    }
  }, structuredClone(value));
