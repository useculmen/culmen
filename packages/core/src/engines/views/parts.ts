import type { A2uiComponent } from "../../adapters/a2ui-messages.ts";
import { fillA2uiTemplate } from "../../adapters/a2ui-template.ts";
import { isRecord, resolveA2uiPath, type A2uiFields } from "../../adapters/a2ui-values.ts";

const pathsInText = (text: string): string[] => {
  const paths: string[] = [];
  try {
    fillA2uiTemplate(text, (expression) => {
      paths.push(...pathsIn(expression));
      return "";
    });
  } catch {
    return paths;
  }
  return paths;
};

export const pathsIn = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.flatMap(pathsIn);
  if (!isRecord(value)) return [];
  if (typeof value["@path"] === "string") return [resolveA2uiPath(value["@path"])];
  if (typeof value["componentId"] === "string" && typeof value["path"] === "string")
    return [resolveA2uiPath(value["path"])];
  const args = value["args"];
  if (value["@call"] === "formatString" && isRecord(args) && typeof args["value"] === "string")
    return pathsInText(args["value"]);
  return Object.values(value).flatMap(pathsIn);
};

const holds = (outer: string, inner: string) => inner === outer || inner.startsWith(`${outer}/`);

export const meets = (path: string, source: string) => holds(path, source) || holds(source, path);

export const sourcesIn = (
  components: Readonly<Record<string, A2uiComponent>>,
  names: readonly string[],
): string[] => {
  const paths = pathsIn(Object.values(components));
  return names.filter((name) => paths.some((path) => meets(path, name)));
};

export const mapSlots = (
  component: A2uiFields,
  patterns: readonly string[],
  change: (child: string) => string,
): A2uiFields => {
  const at = (value: unknown, [key, ...rest]: readonly string[]): unknown => {
    if (key === undefined) {
      if (typeof value === "string") return change(value);
      return Array.isArray(value)
        ? value.map((child: unknown) => (typeof child === "string" ? change(child) : child))
        : value;
    }
    if (key === "*") return Array.isArray(value) ? value.map((item) => at(item, rest)) : value;
    return isRecord(value) && Object.hasOwn(value, key)
      ? { ...value, [key]: at(value[key], rest) }
      : value;
  };
  return patterns.reduce<A2uiFields>(
    (current, pattern) => at(current, pattern.split("/")) as A2uiFields,
    component,
  );
};
