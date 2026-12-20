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
  readonly errors: readonly string[];
  readonly pending: boolean;
}

export type A2uiFunction = (args: Readonly<Record<string, unknown>>) => unknown;

export type A2uiFunctions = Readonly<Record<string, A2uiFunction>>;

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

const numeric = (value: unknown) =>
  typeof value === "number"
    ? value
    : typeof value === "string" && value.trim() !== ""
      ? Number(value)
      : NaN;

const bounded = (value: number, { min, max }: Readonly<Record<string, unknown>>) =>
  !Number.isNaN(value) &&
  (typeof min !== "number" || value >= min) &&
  (typeof max !== "number" || value <= max);

const unsafePattern = /\\[1-9k]|\)[*+?{]/;

const matches = (value: unknown, pattern: unknown) => {
  const subject = typeof value === "string" || typeof value === "number" ? String(value) : "";
  if (typeof pattern !== "string" || unsafePattern.test(pattern) || subject.length > 256)
    return false;
  try {
    return new RegExp(pattern, "u").test(subject);
  } catch {
    return false;
  }
};

const all = (values: unknown) => (Array.isArray(values) ? values : []);

const format = (value: unknown, options: Intl.NumberFormatOptions) => {
  const number = numeric(value);
  if (!Number.isFinite(number)) return "";
  try {
    return new Intl.NumberFormat(undefined, options).format(number);
  } catch {
    return "";
  }
};

const digits = (decimals: unknown) =>
  typeof decimals === "number" && decimals >= 0 && decimals <= 20
    ? { minimumFractionDigits: decimals, maximumFractionDigits: decimals }
    : {};

const pad = (value: number, length: number) => String(value).padStart(length, "0");

const dateName = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(undefined, options).format(date);

const dateParts: Readonly<Record<string, (date: Date) => string>> = {
  yyyy: (date) => String(date.getFullYear()),
  yy: (date) => pad(date.getFullYear() % 100, 2),
  MMMM: (date) => dateName(date, { month: "long" }),
  MMM: (date) => dateName(date, { month: "short" }),
  MM: (date) => pad(date.getMonth() + 1, 2),
  M: (date) => String(date.getMonth() + 1),
  dd: (date) => pad(date.getDate(), 2),
  d: (date) => String(date.getDate()),
  EEEE: (date) => dateName(date, { weekday: "long" }),
  E: (date) => dateName(date, { weekday: "short" }),
  HH: (date) => pad(date.getHours(), 2),
  H: (date) => String(date.getHours()),
  hh: (date) => pad(date.getHours() % 12 || 12, 2),
  h: (date) => String(date.getHours() % 12 || 12),
  mm: (date) => pad(date.getMinutes(), 2),
  ss: (date) => pad(date.getSeconds(), 2),
  a: (date) => (date.getHours() < 12 ? "AM" : "PM"),
};

const formatDate = (value: unknown, pattern: unknown) => {
  const date =
    typeof value === "string" || typeof value === "number" ? new Date(value) : new Date(NaN);
  if (typeof pattern !== "string" || Number.isNaN(date.getTime())) return "";
  return pattern.replace(
    /'([^']*)'|yyyy|yy|MMMM|MMM|MM|M|dd|d|EEEE|E{1,3}|HH|H|hh|h|mm|ss|a/g,
    (token, literal: string | undefined) =>
      literal ?? dateParts[token.startsWith("E") && token !== "EEEE" ? "E" : token]!(date),
  );
};

const linkSchemes = new Set(["http:", "https:", "mailto:", "tel:"]);

export type A2uiMediaKind = "image" | "video" | "audio";

export type A2uiMediaPolicy =
  | readonly string[]
  | ((url: string, kind: A2uiMediaKind) => string | undefined);

export const a2uiMediaUrl = (
  url: unknown,
  kind: A2uiMediaKind,
  policy: A2uiMediaPolicy = [],
): string | undefined => {
  if (typeof url !== "string") return undefined;
  if (typeof policy === "function") return policy(url, kind);
  try {
    const { protocol, origin } = new URL(url);
    return (protocol === "https:" || protocol === "http:") && policy.includes(origin)
      ? url
      : undefined;
  } catch {
    return undefined;
  }
};

export const a2uiBasicActions: A2uiFunctions = {
  openUrl: ({ url }) => {
    if (typeof url !== "string" || typeof window === "undefined") return;
    let target: URL;
    try {
      target = new URL(url.trim(), window.location.href);
    } catch {
      return;
    }
    if (linkSchemes.has(target.protocol)) window.open(target.href, "_blank", "noopener,noreferrer");
  },
};

export const a2uiBasicFunctions: A2uiFunctions = {
  required: ({ value }) =>
    value !== null &&
    value !== undefined &&
    value !== "" &&
    !(Array.isArray(value) && value.length === 0),
  regex: ({ value, pattern }) => matches(value, pattern),
  length: (args) =>
    bounded(
      typeof args["value"] === "string" || Array.isArray(args["value"]) ? args["value"].length : 0,
      args,
    ),
  numeric: (args) => bounded(numeric(args["value"]), args),
  email: ({ value }) =>
    typeof value === "string" && /^[\w.%+-]+@[a-z\d.-]+\.[a-z]{2,}$/i.test(value),
  and: ({ values }) => all(values).length > 0 && all(values).every((value) => value === true),
  or: ({ values }) => all(values).some((value) => value === true),
  not: ({ value }) => value !== true,
  formatNumber: ({ value, decimals, grouping }) =>
    format(value, { ...digits(decimals), useGrouping: grouping !== false }),
  formatCurrency: ({ value, currency, decimals, grouping }) =>
    format(value, {
      style: "currency",
      currency: typeof currency === "string" ? currency.toUpperCase() : "",
      ...digits(decimals ?? 2),
      useGrouping: grouping !== false,
    }),
  formatDate: (args) => formatDate(args["value"], args["format"]),
  pluralize: (forms) => {
    const count = numeric(forms["value"]);
    const exact = ["zero", "one", "two"][count];
    const category =
      exact !== undefined && forms[exact] !== undefined
        ? exact
        : Number.isFinite(count)
          ? new Intl.PluralRules().select(count)
          : "other";
    const text = forms[category] ?? forms["other"];
    return typeof text === "string" ? text : "";
  },
};

const interpolate = (template: string, data: A2uiValue, scope: string) =>
  template.replace(/\\\$\{|\$\{([^}]*)\}/g, (_, path: string | undefined) => {
    if (path === undefined) return "${";
    const value = /^[\w/~.-]+$/.test(path.trim())
      ? readA2uiData(data, resolveA2uiPath(path.trim(), scope))
      : undefined;
    return typeof value === "string" || typeof value === "number" || typeof value === "boolean"
      ? String(value)
      : "";
  });

const resolveValue = (
  value: unknown,
  data: A2uiValue,
  scope: string,
  functions: A2uiFunctions,
): unknown => {
  if (Array.isArray(value)) return value.map((item) => resolveValue(item, data, scope, functions));
  if (!isRecord(value)) return value;
  if (typeof value["path"] === "string")
    return readA2uiData(data, resolveA2uiPath(value["path"], scope));
  if (typeof value["call"] === "string") {
    const args = resolveValue(value["args"] ?? {}, data, scope, functions);
    if (value["call"] === "formatString")
      return isRecord(args) && typeof args["value"] === "string"
        ? interpolate(args["value"], data, scope)
        : undefined;
    const run = Object.hasOwn(functions, value["call"]) ? functions[value["call"]] : undefined;
    return run && isRecord(args) ? run(args) : undefined;
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, resolveValue(item, data, scope, functions)]),
  );
};

const checkErrors = (checks: unknown, data: A2uiValue, scope: string, functions: A2uiFunctions) =>
  (Array.isArray(checks) ? checks : []).flatMap((check) =>
    isRecord(check) &&
    typeof check["message"] === "string" &&
    resolveValue(check["condition"], data, scope, functions) !== true
      ? [check["message"]]
      : [],
  );

export const a2uiDepthLimit = 64;

const resolve = (
  surface: A2uiSurface,
  functions: A2uiFunctions,
  id: string,
  scope: string,
  ancestors: readonly string[],
  pending: boolean,
): A2uiNode | null => {
  const component = surface.components[id];
  const key = `${id}@${scope}`;
  if (ancestors.length >= a2uiDepthLimit || ancestors.includes(key)) return null;
  if (!component)
    return pending
      ? {
          id,
          component: "",
          scope,
          props: {},
          bindings: {},
          child: null,
          children: [],
          slots: {},
          errors: [],
          pending: true,
        }
      : null;
  const path = [...ancestors, key];
  const at = (childId: unknown, childScope = scope) =>
    typeof childId === "string"
      ? resolve(surface, functions, childId, childScope, path, pending)
      : null;
  const props: Record<string, unknown> = {};
  const bindings: Record<string, string> = {};
  for (const [name, value] of Object.entries(component)) {
    if (structural.has(name)) continue;
    if (isRecord(value) && typeof value["path"] === "string")
      bindings[name] = resolveA2uiPath(value["path"], scope);
    props[name] = resolveValue(value, surface.data, scope, functions);
  }
  const list = component["children"];
  let children: A2uiNode[] = [];
  if (Array.isArray(list)) children = list.flatMap((childId) => at(childId) ?? []);
  else if (
    isRecord(list) &&
    typeof list["componentId"] === "string" &&
    typeof list["path"] === "string"
  ) {
    const base = resolveA2uiPath(list["path"], scope);
    const items = readA2uiData(surface.data, base);
    const template = list["componentId"];
    if (Array.isArray(items))
      children = items.flatMap((_, index) => at(template, `${base}/${index}`) ?? []);
  }
  const slots: Record<string, A2uiNode> = {};
  for (const [name, slotId] of Object.entries(references(component))) {
    const node = at(slotId);
    if (node) slots[name] = node;
  }
  return {
    id,
    component: component.component,
    scope,
    props,
    bindings,
    child: at(component["child"]),
    children,
    slots,
    errors: checkErrors(component["checks"], surface.data, scope, functions),
    pending: false,
  };
};

export const resolveA2uiNode = (
  surface: A2uiSurface,
  functions: A2uiFunctions = a2uiBasicFunctions,
  pending = false,
): A2uiNode | null => resolve(surface, functions, "root", "", [], pending);

export const createA2uiAction = (
  surface: A2uiSurface,
  node: A2uiNode,
  now: Date = new Date(),
  functions: A2uiFunctions = a2uiBasicFunctions,
): A2uiAction | null => {
  const action = surface.components[node.id]?.["action"];
  if (
    !isRecord(action) ||
    !isRecord(action["event"]) ||
    typeof action["event"]["name"] !== "string"
  )
    return null;
  const context = resolveValue(
    action["event"]["context"] ?? {},
    surface.data,
    node.scope,
    functions,
  );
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

export const runA2uiLocalAction = (
  surface: A2uiSurface,
  node: A2uiNode,
  functions: A2uiFunctions = a2uiBasicFunctions,
  actions: A2uiFunctions = a2uiBasicActions,
): boolean => {
  const action = surface.components[node.id]?.["action"];
  const call = isRecord(action) ? action["functionCall"] : undefined;
  if (!isRecord(call) || typeof call["call"] !== "string") return false;
  const called = call["call"];
  const run = Object.hasOwn(actions, called)
    ? actions[called]
    : Object.hasOwn(functions, called)
      ? functions[called]
      : undefined;
  const args = resolveValue(call["args"] ?? {}, surface.data, node.scope, functions);
  if (!run || !isRecord(args)) return false;
  run(args);
  return true;
};

export const a2uiIcons = {
  accountCircle: "account",
  add: "add",
  arrowBack: "arrow-left",
  arrowForward: "arrow-right",
  attachFile: "attach",
  calendarToday: "calendar",
  call: "call",
  camera: "camera",
  check: "check",
  close: "close",
  delete: "delete",
  download: "download",
  edit: "edit",
  event: "calendar-event",
  error: "error",
  fastForward: "fast-forward",
  favorite: "favorite",
  favoriteOff: "favorite-off",
  folder: "folder",
  help: "help",
  home: "home",
  info: "info",
  locationOn: "location",
  lock: "lock",
  lockOpen: "unlock",
  mail: "mail",
  menu: "menu",
  moreHoriz: "more-horizontal",
  moreVert: "more-vertical",
  notifications: "notification",
  notificationsOff: "notification-off",
  pause: "pause",
  payment: "payment",
  person: "user",
  phone: "phone",
  photo: "image",
  play: "play",
  print: "print",
  refresh: "refresh",
  rewind: "rewind",
  search: "search",
  send: "send",
  settings: "settings",
  share: "share",
  shoppingCart: "cart",
  skipNext: "skip-next",
  skipPrevious: "skip-previous",
  star: "star",
  starHalf: "star-half",
  starOff: "star-off",
  stop: "stop",
  upload: "upload",
  visibility: "visible",
  visibilityOff: "hidden",
} as const;

export const a2uiIcon = (name: unknown) =>
  typeof name === "string" && Object.hasOwn(a2uiIcons, name)
    ? a2uiIcons[name as keyof typeof a2uiIcons]
    : undefined;
