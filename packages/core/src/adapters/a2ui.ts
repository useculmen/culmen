export type A2uiValue =
  | string
  | number
  | boolean
  | null
  | readonly A2uiValue[]
  | { readonly [key: string]: A2uiValue };

export interface A2uiComponent {
  readonly id: string;
  readonly component: string;
  readonly [prop: string]: unknown;
}

export interface A2uiSurface {
  readonly id: string;
  readonly catalogId: string;
  readonly sendDataModel: boolean;
  readonly components: Readonly<Record<string, A2uiComponent>>;
  readonly data: A2uiValue;
}

export type A2uiSurfaces = Readonly<Record<string, A2uiSurface>>;

export interface A2uiMessage {
  readonly version?: string;
  readonly createSurface?: {
    readonly surfaceId: string;
    readonly catalogId: string;
    readonly sendDataModel?: boolean;
  };
  readonly updateComponents?: {
    readonly surfaceId: string;
    readonly components: readonly A2uiComponent[];
  };
  readonly updateDataModel?: {
    readonly surfaceId: string;
    readonly path?: string;
    readonly value?: A2uiValue;
  };
  readonly deleteSurface?: { readonly surfaceId: string };
}

export interface A2uiNode {
  readonly id: string;
  readonly component: string;
  readonly scope: string;
  readonly props: Readonly<Record<string, unknown>>;
  readonly bindings: Readonly<Record<string, string>>;
  readonly child: A2uiNode | null;
  readonly children: readonly A2uiNode[];
  readonly slots: Readonly<Record<string, A2uiNode>>;
}

export interface A2uiAction {
  readonly version: "v0.9";
  readonly action: {
    readonly name: string;
    readonly surfaceId: string;
    readonly sourceComponentId: string;
    readonly timestamp: string;
    readonly context: Readonly<Record<string, unknown>>;
  };
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const segments = (pointer: string) =>
  pointer
    .split("/")
    .slice(1)
    .map((segment) => segment.replaceAll("~1", "/").replaceAll("~0", "~"));

export const resolveA2uiPath = (path: string, scope = "") =>
  path.startsWith("/") ? path : `${scope}/${path}`.replace(/\/+$/, "");

export const readA2uiData = (data: A2uiValue, pointer: string): A2uiValue | undefined =>
  segments(pointer).reduce<A2uiValue | undefined>((value, key) => {
    if (Array.isArray(value)) return (value as readonly A2uiValue[])[Number(key)];
    return isRecord(value) ? (value[key] as A2uiValue | undefined) : undefined;
  }, data);

const write = (
  target: A2uiValue | undefined,
  keys: readonly string[],
  value: A2uiValue | undefined,
): A2uiValue | undefined => {
  const [key, ...rest] = keys;
  if (key === undefined) return value;
  if (Array.isArray(target)) {
    const list = [...(target as readonly A2uiValue[])];
    const next = write(list[Number(key)], rest, value);
    if (next === undefined) list.splice(Number(key), 1);
    else list[Number(key)] = next;
    return list;
  }
  const record: Record<string, A2uiValue> = isRecord(target)
    ? { ...(target as Record<string, A2uiValue>) }
    : {};
  const next = write(record[key], rest, value);
  if (next === undefined) delete record[key];
  else record[key] = next;
  return record;
};

export const writeA2uiData = (
  data: A2uiValue,
  pointer: string,
  value: A2uiValue | undefined,
): A2uiValue => write(data, segments(pointer), value) ?? {};

const update = (
  surfaces: A2uiSurfaces,
  id: string,
  change: (surface: A2uiSurface) => A2uiSurface,
): A2uiSurfaces => {
  const surface = surfaces[id];
  return surface ? { ...surfaces, [id]: change(surface) } : surfaces;
};

export const applyA2uiMessage = (surfaces: A2uiSurfaces, message: A2uiMessage): A2uiSurfaces => {
  const { createSurface, updateComponents, updateDataModel, deleteSurface } = message;
  if (createSurface)
    return {
      ...surfaces,
      [createSurface.surfaceId]: {
        id: createSurface.surfaceId,
        catalogId: createSurface.catalogId,
        sendDataModel: createSurface.sendDataModel ?? false,
        components: {},
        data: {},
      },
    };
  if (updateComponents)
    return update(surfaces, updateComponents.surfaceId, (surface) => ({
      ...surface,
      components: {
        ...surface.components,
        ...Object.fromEntries(
          updateComponents.components.map((component) => [component.id, component]),
        ),
      },
    }));
  if (updateDataModel)
    return update(surfaces, updateDataModel.surfaceId, (surface) => ({
      ...surface,
      data: writeA2uiData(surface.data, updateDataModel.path ?? "", updateDataModel.value),
    }));
  if (deleteSurface)
    return Object.fromEntries(
      Object.entries(surfaces).filter(([id]) => id !== deleteSurface.surfaceId),
    );
  return surfaces;
};

const structural = new Set(["id", "component", "child", "children", "action", "checks"]);

const references = (component: A2uiComponent) => {
  const ids: Record<string, unknown> = {
    trigger: component["trigger"],
    content: component["content"],
  };
  const tabs = component["tabs"];
  if (Array.isArray(tabs))
    tabs.forEach((tab, index) => {
      if (isRecord(tab)) ids[`tabs/${index}`] = tab["child"];
    });
  return ids;
};

const resolveValue = (value: unknown, data: A2uiValue, scope: string): unknown => {
  if (Array.isArray(value)) return value.map((item) => resolveValue(item, data, scope));
  if (!isRecord(value)) return value;
  if (typeof value["path"] === "string")
    return readA2uiData(data, resolveA2uiPath(value["path"], scope));
  if (typeof value["call"] === "string") return undefined;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, resolveValue(item, data, scope)]),
  );
};

export const resolveA2uiNode = (
  surface: A2uiSurface,
  id = "root",
  scope = "",
  ancestors: readonly string[] = [],
): A2uiNode | null => {
  const component = surface.components[id];
  const key = `${id}@${scope}`;
  if (!component || ancestors.includes(key)) return null;
  const path = [...ancestors, key];
  const props: Record<string, unknown> = {};
  const bindings: Record<string, string> = {};
  for (const [name, value] of Object.entries(component)) {
    if (structural.has(name)) continue;
    if (isRecord(value) && typeof value["path"] === "string")
      bindings[name] = resolveA2uiPath(value["path"], scope);
    props[name] = resolveValue(value, surface.data, scope);
  }
  const child =
    typeof component["child"] === "string"
      ? resolveA2uiNode(surface, component["child"], scope, path)
      : null;
  const list = component["children"];
  let children: A2uiNode[] = [];
  if (Array.isArray(list))
    children = list.flatMap((childId) => {
      const node =
        typeof childId === "string" ? resolveA2uiNode(surface, childId, scope, path) : null;
      return node ? [node] : [];
    });
  else if (
    isRecord(list) &&
    typeof list["componentId"] === "string" &&
    typeof list["path"] === "string"
  ) {
    const base = resolveA2uiPath(list["path"], scope);
    const items = readA2uiData(surface.data, base);
    const template = list["componentId"];
    if (Array.isArray(items))
      children = items.flatMap((_, index) => {
        const node = resolveA2uiNode(surface, template, `${base}/${index}`, path);
        return node ? [node] : [];
      });
  }
  const slots: Record<string, A2uiNode> = {};
  for (const [name, slotId] of Object.entries(references(component))) {
    const node = typeof slotId === "string" ? resolveA2uiNode(surface, slotId, scope, path) : null;
    if (node) slots[name] = node;
  }
  return { id, component: component.component, scope, props, bindings, child, children, slots };
};

export const createA2uiAction = (
  surface: A2uiSurface,
  node: A2uiNode,
  now: Date = new Date(),
): A2uiAction | null => {
  const action = surface.components[node.id]?.["action"];
  if (
    !isRecord(action) ||
    !isRecord(action["event"]) ||
    typeof action["event"]["name"] !== "string"
  )
    return null;
  const context = resolveValue(action["event"]["context"] ?? {}, surface.data, node.scope);
  return {
    version: "v0.9",
    action: {
      name: action["event"]["name"],
      surfaceId: surface.id,
      sourceComponentId: node.id,
      timestamp: now.toISOString(),
      context: isRecord(context) ? context : {},
    },
  };
};
