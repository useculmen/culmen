import { a2uiBasicFunctions, type A2uiFunction, type A2uiFunctions } from "./a2ui-functions.ts";
import {
  a2uiVersion,
  readA2uiMessage,
  type A2uiAgentMessage,
  type A2uiComponent,
  type A2uiError,
  type A2uiFunctionCall,
  type A2uiRendererMessage,
} from "./a2ui-messages.ts";
import {
  A2uiProblem,
  isA2uiValidation,
  isRecord,
  own,
  readA2uiData,
  resolveA2uiPath,
  toA2uiBoolean,
  toA2uiDay,
  toA2uiText,
  toA2uiTime,
  writeA2uiData,
  type A2uiFields,
  type A2uiValue,
} from "./a2ui-values.ts";
import { fillA2uiTemplate } from "./a2ui-template.ts";

export {
  readA2uiData,
  resolveA2uiPath,
  toA2uiBoolean,
  toA2uiDay,
  toA2uiText,
  toA2uiTime,
  writeA2uiData,
};
export type { A2uiValue };
export {
  allowedMediaUrl as a2uiMediaUrl,
  type MediaKind as A2uiMediaKind,
  type MediaPolicy as A2uiMediaPolicy,
} from "../media-policy.ts";

export interface A2uiSurface {
  readonly id: string;
  readonly catalogId?: string | undefined;
  readonly sendDataModel: boolean;
  readonly components: Readonly<Record<string, A2uiComponent>>;
  readonly data: A2uiValue;
  readonly answers?: Readonly<Record<string, A2uiAnswer>>;
}

export type A2uiAnswer = { readonly value: A2uiValue } | { readonly error: { message: string } };

export type A2uiSurfaces = Readonly<Record<string, A2uiSurface>>;

export interface A2uiCatalogLogic {
  readonly functions: A2uiFunctions;
  readonly slots?: Readonly<Record<string, readonly string[]>>;
}

export type A2uiCatalogLogics = Readonly<Record<string, A2uiCatalogLogic>>;

export interface A2uiAccessibility {
  readonly label?: string;
  readonly description?: string;
  readonly live?: "polite" | "assertive" | "off";
  readonly hidden?: boolean;
}

export interface A2uiNode {
  readonly id: string;
  readonly component: string;
  readonly catalogId: string | undefined;
  readonly scope: string;
  readonly index: number | undefined;
  readonly props: A2uiFields;
  readonly bindings: Readonly<Record<string, string>>;
  readonly accessibility: A2uiAccessibility;
  readonly child: A2uiNode | null;
  readonly children: readonly A2uiNode[];
  readonly slots: Readonly<Record<string, readonly A2uiNode[]>>;
  readonly valid: boolean;
  readonly errors: readonly string[];
  readonly pending: boolean;
}

export interface A2uiView {
  readonly root: A2uiNode | null;
  readonly calls: readonly A2uiRendererMessage[];
  readonly errors: readonly A2uiError[];
}

export const a2uiBasicCatalogId = "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json";

export const a2uiBasicLogics: A2uiCatalogLogics = {
  [a2uiBasicCatalogId]: {
    functions: a2uiBasicFunctions,
    slots: { Tabs: ["tabs/*/child"], Modal: ["trigger", "content"] },
  },
};

export const a2uiDepthLimit = 50;
export const a2uiNodeLimit = 10_000;
const callDepthLimit = 100;
const workLimit = 1_000_000;

const update = (
  surfaces: A2uiSurfaces,
  id: string,
  change: (surface: A2uiSurface) => Partial<A2uiSurface>,
): A2uiSurfaces => {
  const surface = own(surfaces, id);
  return surface ? { ...surfaces, [id]: { ...surface, ...change(surface) } } : surfaces;
};

const byId = (components: readonly A2uiComponent[] = []) =>
  Object.fromEntries(components.map((component) => [component.id, component]));

const surfaceOfCall = (functionCallId: string): string | undefined => {
  try {
    const parts: unknown = JSON.parse(functionCallId);
    return Array.isArray(parts) && typeof parts[0] === "string" ? parts[0] : undefined;
  } catch {
    return undefined;
  }
};

export const applyA2uiMessage = (
  surfaces: A2uiSurfaces,
  message: A2uiAgentMessage,
): A2uiSurfaces => {
  if ("createSurface" in message) {
    const { surfaceId, catalogId, sendDataModel, components, dataModel } = message.createSurface;
    if (own(surfaces, surfaceId)) return surfaces;
    return {
      ...surfaces,
      [surfaceId]: {
        id: surfaceId,
        ...(catalogId === undefined ? {} : { catalogId }),
        sendDataModel: sendDataModel ?? false,
        components: byId(components),
        data: dataModel ?? {},
      },
    };
  }
  if ("updateComponents" in message) {
    const { surfaceId, components } = message.updateComponents;
    return update(surfaces, surfaceId, (surface) => ({
      components: { ...surface.components, ...byId(components) },
    }));
  }
  if ("updateDataModel" in message) {
    const { surfaceId, path = "", value } = message.updateDataModel;
    return update(surfaces, surfaceId, ({ data }) => ({ data: writeA2uiData(data, path, value) }));
  }
  if ("deleteSurface" in message) {
    const { surfaceId } = message.deleteSurface;
    return Object.fromEntries(Object.entries(surfaces).filter(([id]) => id !== surfaceId));
  }
  if ("agentFunctionResponse" in message) {
    const { functionCallId, ...answer } = message.agentFunctionResponse;
    const surfaceId = surfaceOfCall(functionCallId);
    return surfaceId === undefined
      ? surfaces
      : update(surfaces, surfaceId, ({ answers }) => ({
          answers: { ...answers, [functionCallId]: answer },
        }));
  }
  return surfaces;
};

interface Scope {
  readonly surfaceId: string;
  readonly catalogId: string | undefined;
  readonly data: A2uiValue;
  readonly path: string;
  readonly index: number | undefined;
  readonly logics: A2uiCatalogLogics;
  readonly answers: Readonly<Record<string, A2uiAnswer>>;
  readonly caller: "renderer" | "person" | "agent";
  readonly acts: boolean;
  readonly fromData: boolean;
  readonly depth: number;
  readonly run: { work: number; stops: number };
  readonly report: Report;
  readonly ask: (functionCallId: string, call: Required<A2uiFunctionCall>) => void;
}

type Report = (code: ExpressionCode, message: string, functionCallId?: string) => void;

type ExpressionCode = Extract<
  A2uiError["code"],
  | "CATALOG_ERROR"
  | "EXPRESSION_ERROR"
  | "EXECUTION_ERROR"
  | "INVALID_FUNCTION_CALL"
  | "INVALID_RESERVED_KEY"
  | "RECURSION_LIMIT_EXCEEDED"
>;

const reserved = /^@(?!@)/;

const refusal = (
  name: string,
  fn: A2uiFunction,
  { caller, fromData }: Pick<Scope, "caller" | "fromData">,
) => {
  const callers = fn.allowedCallers ?? "rendererOnly";
  if (caller === "agent" && callers === "rendererOnly") return `The agent cannot call ${name}.`;
  if (caller !== "agent" && callers === "agentOnly") return `Only the agent can call ${name}.`;
  if (fn.requiresUserActivation && (caller !== "person" || fromData))
    return `${name} runs only when the person acts, and never from data.`;
  return undefined;
};

const messageOf = (error: unknown, name: string) =>
  error instanceof A2uiProblem ? error.message : `${name} failed.`;

const spend = (scope: Scope, work: number) => {
  scope.run.work += work;
  if (scope.run.work <= workLimit) return true;
  scope.report("RECURSION_LIMIT_EXCEEDED", "The expressions take too much work to evaluate.");
  return false;
};

const call = (value: A2uiFields, scope: Scope): unknown => {
  const called = value["@call"];
  if (typeof called !== "string") return scope.report("EXPRESSION_ERROR", "@call must be a name.");
  const name = scope.fromData ? "A function named in data" : called;
  if (scope.depth > callDepthLimit)
    return scope.report("RECURSION_LIMIT_EXCEEDED", "Function calls are nested too deeply.");
  const { stops } = scope.run;
  const given = value["args"] ?? {};
  const args = evaluate(given, { ...scope, depth: scope.depth + 1 });
  if (scope.run.stops > stops) return undefined;
  if (!isRecord(args)) return scope.report("EXPRESSION_ERROR", `${name} takes args as an object.`);
  if (called === "@index") {
    if (scope.index === undefined)
      return scope.report("EXPRESSION_ERROR", "@index works only inside a list template.");
    return scope.index + (typeof args["offset"] === "number" ? args["offset"] : 0);
  }
  if (reserved.test(called))
    return scope.report("INVALID_RESERVED_KEY", `${name} is not a system function.`);
  const catalogId = typeof value["catalogId"] === "string" ? value["catalogId"] : scope.catalogId;
  const logic = catalogId === undefined ? undefined : own(scope.logics, catalogId);
  if (catalogId === undefined || !logic)
    return scope.report("CATALOG_ERROR", `The catalog of ${name} is not known.`);
  const fn = own(logic.functions, called);
  if (!fn) {
    if (scope.fromData)
      return scope.report("EXPRESSION_ERROR", "A function named in data does not exist here.");
    if (scope.caller === "agent")
      return scope.report("INVALID_FUNCTION_CALL", `There is no ${name} function.`);
    const functionCallId = JSON.stringify([scope.surfaceId, catalogId, name, args]);
    const answer = own(scope.answers, functionCallId);
    if (!answer) return scope.ask(functionCallId, { "@call": name, catalogId, args });
    if ("value" in answer) return answer.value;
    return scope.report("EXPRESSION_ERROR", answer.error.message, functionCallId);
  }
  const refused = refusal(name, fn, scope);
  if (refused !== undefined)
    return scope.report(
      scope.caller === "agent" ? "INVALID_FUNCTION_CALL" : "EXPRESSION_ERROR",
      refused,
    );
  try {
    const result = fn.run(args);
    if (result instanceof Promise) {
      if (scope.acts && scope.depth === 0) return result;
      result.catch(() => {});
      return scope.report(
        "EXPRESSION_ERROR",
        `${name} answers later, so only an action can run it.`,
      );
    }
    if (!fn.fillsTemplate) return result;
    const template = toA2uiText(result);
    if (!spend(scope, template.length)) return undefined;
    const literal = isRecord(given) && Object.values(given).every((arg) => typeof arg === "string");
    const inner = {
      ...scope,
      catalogId,
      depth: scope.depth + 1,
      fromData: scope.fromData || !literal,
    };
    return fillA2uiTemplate(template, (expression) => {
      const text = toA2uiText(evaluate(expression, inner));
      return spend(scope, text.length) ? text : "";
    });
  } catch (error) {
    return scope.report(
      scope.caller === "renderer" ? "EXPRESSION_ERROR" : "EXECUTION_ERROR",
      messageOf(error, name),
    );
  }
};

const evaluate = (value: unknown, scope: Scope): unknown => {
  if (!spend(scope, 1)) return undefined;
  if (Array.isArray(value)) return value.map((item) => evaluate(item, scope));
  if (!isRecord(value)) return value;
  if (typeof value["@path"] === "string")
    return readA2uiData(scope.data, resolveA2uiPath(value["@path"], scope.path));
  if (Object.hasOwn(value, "@call")) return call(value, scope);
  const unknown = Object.keys(value).find((key) => reserved.test(key));
  if (unknown !== undefined)
    return scope.report("INVALID_RESERVED_KEY", `${unknown} is reserved. Write @${unknown}.`);
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key.startsWith("@@") ? key.slice(1) : key,
      evaluate(item, scope),
    ]),
  );
};

const checkResults = (checks: unknown, scope: Scope) =>
  (Array.isArray(checks) ? checks : []).filter(isRecord).flatMap((check): string[] => {
    let pending = false;
    let problem: string | undefined;
    const result = evaluate(check["condition"], {
      ...scope,
      report: (code, message, functionCallId) => {
        problem ??= message;
        scope.report(code, message, functionCallId);
      },
      ask: (id, wanted) => {
        pending = true;
        scope.ask(id, wanted);
      },
    });
    if (toA2uiBoolean(result) && !pending && problem === undefined) return [];
    if (pending) return [""];
    const written = typeof check["message"] === "string" ? check["message"] : undefined;
    const returned =
      isA2uiValidation(result) && typeof result.message === "string" ? result.message : undefined;
    const bound = isRecord(check["condition"]) && Object.hasOwn(check["condition"], "@path");
    return [(bound ? (returned ?? written) : (written ?? returned)) ?? problem ?? ""];
  });

const accessibilityOf = (value: unknown, scope: Scope): A2uiAccessibility => {
  const given = evaluate(value ?? {}, scope);
  if (!isRecord(given)) return {};
  const label = toA2uiText(given["label"]);
  const description = toA2uiText(given["description"]);
  const { live } = given;
  return {
    ...(label === "" ? {} : { label }),
    ...(description === "" ? {} : { description }),
    ...(Object.hasOwn(given, "live")
      ? { live: live === "polite" || live === "assertive" ? live : "off" }
      : {}),
    ...(Object.hasOwn(given, "hidden") ? { hidden: toA2uiBoolean(given["hidden"]) } : {}),
  };
};

const structural = new Set(["id", "component", "action"]);
const childProps = ["child", "children"];

const slotReferences = (component: A2uiFields, pattern: string) =>
  pattern.split("/").reduce<(readonly [string, unknown])[]>(
    (found, key) =>
      found.flatMap(([path, value]) => {
        const at = (name: string) => (path === "" ? name : `${path}/${name}`);
        if (key === "*")
          return Array.isArray(value)
            ? value.map((item, index) => [at(String(index)), item as unknown] as const)
            : [];
        return isRecord(value) && Object.hasOwn(value, key) ? [[at(key), value[key]] as const] : [];
      }),
    [["", component]],
  );

const scopeOf = (
  surface: A2uiSurface,
  logics: A2uiCatalogLogics,
  { report, ask, ...collect }: Pick<Scope, "report" | "ask" | "caller" | "acts">,
  run = { work: 0, stops: 0 },
): Scope => ({
  surfaceId: surface.id,
  catalogId: surface.catalogId,
  data: surface.data,
  answers: surface.answers ?? {},
  path: "",
  index: undefined,
  depth: 0,
  fromData: false,
  logics,
  run,
  ...collect,
  report: (...problem) => {
    run.stops += 1;
    report(...problem);
  },
  ask: (...wanted) => {
    run.stops += 1;
    ask(...wanted);
  },
});

export const resolveA2uiSurface = (
  surface: A2uiSurface,
  logics: A2uiCatalogLogics = a2uiBasicLogics,
  streaming = false,
): A2uiView => {
  const calls = new Map<string, A2uiRendererMessage>();
  const errors = new Map<string, A2uiError>();
  let count = 0;

  const report: Report = (code, message, functionCallId) => {
    errors.set(`${code} ${message} ${functionCallId ?? ""}`, {
      code,
      message,
      ...(functionCallId === undefined ? { surfaceId: surface.id } : { functionCallId }),
    });
  };
  const ask: Scope["ask"] = (functionCallId, callFunction) => {
    calls.set(functionCallId, {
      version: a2uiVersion,
      callAgentFunction: { surfaceId: surface.id, functionCallId, callFunction },
    });
  };

  const visit = (id: string, scope: Scope, ancestors: readonly string[]): A2uiNode | null => {
    const key = `${id}@${scope.path}`;
    if (ancestors.includes(key)) return null;
    if (ancestors.length >= a2uiDepthLimit || count >= a2uiNodeLimit) {
      report("RECURSION_LIMIT_EXCEEDED", "The surface is nested too deeply or is too large.");
      return null;
    }
    const component = own(surface.components, id);
    const base = {
      id,
      component: "",
      catalogId: surface.catalogId,
      scope: scope.path,
      index: scope.index,
      props: {},
      bindings: {},
      accessibility: {},
      child: null,
      children: [],
      slots: {},
      valid: true,
      errors: [],
      pending: true,
    } satisfies A2uiNode;
    if (!component) return streaming ? base : null;
    count += 1;
    const catalogId =
      typeof component["@catalogId"] === "string" ? component["@catalogId"] : surface.catalogId;
    const logic = catalogId === undefined ? undefined : own(logics, catalogId);
    if (!logic) {
      report("CATALOG_ERROR", `The catalog of component ${id} is not known.`);
      return null;
    }
    const path = [...ancestors, key];
    const at = (child: unknown, inner = scope): A2uiNode[] => {
      const node = typeof child === "string" ? visit(child, inner, path) : null;
      return node ? [node] : [];
    };
    const list = (given: unknown): A2uiNode[] => {
      if (Array.isArray(given)) return given.flatMap((child) => at(child));
      if (!isRecord(given)) return at(given);
      if (typeof given["path"] !== "string") return [];
      const items = resolveA2uiPath(given["path"], scope.path);
      const found = readA2uiData(surface.data, items);
      return Array.isArray(found)
        ? found.flatMap((_, index) =>
            at(given["componentId"], { ...scope, path: `${items}/${index}`, index }),
          )
        : [];
    };
    const patterns = own(logic.slots ?? {}, component.component);
    const holders = new Set(patterns ?? childProps);
    const props: Record<string, unknown> = {};
    const bindings: Record<string, string> = {};
    for (const [name, value] of Object.entries(component)) {
      if (structural.has(name) || holders.has(name) || reserved.test(name)) continue;
      if (isRecord(value) && typeof value["@path"] === "string")
        bindings[name] = resolveA2uiPath(value["@path"], scope.path);
      props[name] = evaluate(value, scope);
    }
    const slots = Object.fromEntries(
      (patterns ?? [])
        .flatMap((pattern) => slotReferences(component, pattern))
        .map(([name, value]) => [name, list(value)]),
    );
    const failed = checkResults(component["@checks"], scope);
    return {
      ...base,
      component: component.component,
      catalogId,
      props,
      bindings,
      accessibility: accessibilityOf(component["@accessibility"], scope),
      child: patterns ? null : (at(component["child"])[0] ?? null),
      children: patterns || component["children"] === undefined ? [] : list(component["children"]),
      slots,
      valid: failed.length === 0,
      errors: failed.filter((message) => message !== ""),
      pending: false,
    };
  };

  const root = visit(
    "root",
    scopeOf(surface, logics, { report, ask, caller: "renderer", acts: false }),
    [],
  );
  return { root, calls: [...calls.values()], errors: [...errors.values()] };
};

export interface A2uiActionOptions {
  readonly logics?: A2uiCatalogLogics;
  readonly now?: Date;
  readonly byPerson?: boolean;
}

export const runA2uiAction = (
  surface: A2uiSurface,
  node: A2uiNode,
  { logics = a2uiBasicLogics, now = new Date(), byPerson = true }: A2uiActionOptions = {},
): A2uiRendererMessage | Promise<A2uiRendererMessage | undefined> | undefined => {
  const action = own(surface.components, node.id)?.["action"];
  if (!isRecord(action)) return undefined;
  const { functionCall, event } = action;
  let outcome: A2uiRendererMessage | undefined;
  const fail = (code: ExpressionCode, message: string) => {
    outcome ??= { version: a2uiVersion, error: { code, surfaceId: surface.id, message } };
  };
  const scope: Scope = {
    ...scopeOf(surface, logics, {
      caller: byPerson ? "person" : "renderer",
      acts: true,
      report: fail,
      ask: (_, callFunction) => {
        if (!isRecord(functionCall))
          return fail("EXPRESSION_ERROR", "An event cannot wait for a function of the agent.");
        outcome ??= {
          version: a2uiVersion,
          callAgentFunction: {
            surfaceId: surface.id,
            functionCallId: crypto.randomUUID(),
            callFunction,
          },
        };
      },
    }),
    path: node.scope,
    index: node.index,
    ...(isRecord(functionCall) ? { answers: {} } : {}),
  };
  if (isRecord(functionCall)) {
    const result = call(functionCall, scope);
    if (!(result instanceof Promise)) return outcome;
    return result.then(
      () => undefined,
      (error: unknown) => {
        fail("EXECUTION_ERROR", messageOf(error, String(functionCall["@call"])));
        return outcome;
      },
    );
  }
  if (!isRecord(event) || typeof event["name"] !== "string") return undefined;
  const context = evaluate(event["context"] ?? {}, scope);
  const userMessage = toA2uiText(evaluate(event["userMessage"], scope));
  return (
    outcome ?? {
      version: a2uiVersion,
      action: {
        name: event["name"],
        surfaceId: surface.id,
        sourceComponentId: node.id,
        ...(node.catalogId === undefined || node.catalogId === surface.catalogId
          ? {}
          : { catalogId: node.catalogId }),
        timestamp: now.toISOString(),
        ...(userMessage === "" ? {} : { userMessage }),
        context: isRecord(context) ? context : {},
      },
    }
  );
};

const nestedCalls = (value: unknown): A2uiFields[] => {
  if (Array.isArray(value)) return value.flatMap(nestedCalls);
  if (!isRecord(value)) return [];
  return [
    ...(Object.hasOwn(value, "@call") ? [value] : []),
    ...Object.values(value).flatMap(nestedCalls),
  ];
};

type RendererCall = Extract<
  A2uiAgentMessage,
  { callRendererFunction: unknown }
>["callRendererFunction"];

const answerCall = async (
  { surfaceId, functionCallId, callFunction }: RendererCall,
  surfaces: A2uiSurfaces,
  logics: A2uiCatalogLogics,
): Promise<A2uiRendererMessage> => {
  const respond = (
    answer: { value: A2uiValue } | { error: { code: string; message: string } },
  ): A2uiRendererMessage => ({
    version: a2uiVersion,
    rendererFunctionResponse: { functionCallId, ...answer },
  });
  const surface = surfaceId === undefined ? undefined : own(surfaces, surfaceId);
  if (surfaceId !== undefined && !surface)
    return respond({
      error: { code: "INVALID_FUNCTION_CALL", message: `There is no surface ${surfaceId}.` },
    });
  let error: { code: string; message: string } | undefined;
  const scope: Scope = {
    ...scopeOf(surface ?? { id: "", sendDataModel: false, components: {}, data: {} }, logics, {
      caller: "agent",
      acts: true,
      report: (code, message) => {
        error ??= {
          code: code === "INVALID_FUNCTION_CALL" ? code : "EXECUTION_ERROR",
          message,
        };
      },
      ask: () => {},
    }),
  };
  for (const nested of nestedCalls(callFunction)) {
    const name = String(nested["@call"]);
    if (name.startsWith("@")) continue;
    const catalogId =
      typeof nested["catalogId"] === "string" ? nested["catalogId"] : scope.catalogId;
    const fn = own(own(logics, catalogId ?? "")?.functions ?? {}, name);
    const refused = fn ? refusal(name, fn, scope) : `There is no ${name} function.`;
    if (refused !== undefined)
      return respond({ error: { code: "INVALID_FUNCTION_CALL", message: refused } });
  }
  try {
    const value = await call({ ...callFunction }, scope);
    return respond(error ? { error } : { value: (value as A2uiValue | undefined) ?? null });
  } catch (thrown) {
    return respond({
      error: { code: "EXECUTION_ERROR", message: messageOf(thrown, callFunction["@call"]) },
    });
  }
};

export interface A2uiReceived {
  readonly surfaces: A2uiSurfaces;
  readonly reply?: A2uiRendererMessage | Promise<A2uiRendererMessage>;
}

const answerMessage = (
  surfaces: A2uiSurfaces,
  message: A2uiAgentMessage,
  logics: A2uiCatalogLogics,
): A2uiReceived => {
  const refuse = (error: A2uiError): A2uiReceived => ({
    surfaces,
    reply: { version: a2uiVersion, error },
  });
  if ("callRendererFunction" in message)
    return { surfaces, reply: answerCall(message.callRendererFunction, surfaces, logics) };
  if ("createSurface" in message) {
    const { surfaceId, catalogId } = message.createSurface;
    if (own(surfaces, surfaceId))
      return refuse({
        code: "INTEGRITY_ERROR",
        surfaceId,
        message: `Surface ${surfaceId} exists. Delete it before creating it again.`,
      });
    if (catalogId !== undefined && !own(logics, catalogId))
      return refuse({
        code: "CATALOG_NOT_FOUND",
        surfaceId,
        message: `The catalog ${catalogId} is not known.`,
      });
  }
  const updated =
    "updateComponents" in message
      ? message.updateComponents.surfaceId
      : "updateDataModel" in message
        ? message.updateDataModel.surfaceId
        : undefined;
  if (updated !== undefined && !own(surfaces, updated))
    return refuse({
      code: "INTEGRITY_ERROR",
      surfaceId: updated,
      message: `There is no surface ${updated}. Create it first.`,
    });
  return { surfaces: applyA2uiMessage(surfaces, message) };
};

export const receiveA2uiMessage = (
  surfaces: A2uiSurfaces,
  input: unknown,
  logics: A2uiCatalogLogics = a2uiBasicLogics,
): A2uiReceived => {
  const reading = readA2uiMessage(input);
  if (!("error" in reading)) return answerMessage(surfaces, reading.message, logics);
  const { error, usable } = reading;
  if (!usable) return { surfaces, reply: { version: a2uiVersion, error } };
  const received = answerMessage(surfaces, usable.message, logics);
  if (received.reply) return received;
  const leftOut = usable.leftOut.map(({ path, message }) => `${path}: ${message}`).join(" ");
  const message = `${leftOut} The rest was kept, so correct only these components and send them with updateComponents.`;
  return { ...received, reply: { version: a2uiVersion, error: { ...error, message } } };
};

export const a2uiDataModel = (surfaces: A2uiSurfaces) => ({
  version: a2uiVersion,
  surfaces: Object.fromEntries(
    Object.values(surfaces)
      .filter(({ sendDataModel }) => sendDataModel)
      .map(({ id, data }) => [id, data]),
  ),
});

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
  event: "calendar",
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
  person: "person",
  phone: "call",
  photo: "image",
  play: "play",
  print: "print",
  refresh: "refresh",
  rewind: "rewind",
  search: "search",
  send: "send",
  settings: "settings",
  share: "share",
  shoppingCart: "bag",
  skipNext: "skip-next",
  skipPrevious: "skip-previous",
  star: "star",
  starHalf: "star-half",
  starOff: "star-off",
  stop: "stop",
  upload: "upload",
  visibility: "visible",
  volumeDown: "volume",
  volumeMute: "volume-off",
  volumeOff: "volume-off",
  volumeUp: "volume",
  warning: "warning",
  visibilityOff: "hidden",
} as const;

export const a2uiIcon = (name: unknown) =>
  typeof name === "string" && Object.hasOwn(a2uiIcons, name)
    ? a2uiIcons[name as keyof typeof a2uiIcons]
    : undefined;
