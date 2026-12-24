export const mcpAppVersion = "2026-01-26";

export type McpAppFields = Readonly<Record<string, unknown>>;

export interface McpAppPolicy {
  readonly connectDomains?: readonly string[];
  readonly resourceDomains?: readonly string[];
  readonly frameDomains?: readonly string[];
  readonly baseUriDomains?: readonly string[];
}

export interface McpAppContext extends McpAppFields {
  readonly theme?: "light" | "dark";
  readonly styles?: { readonly variables?: Readonly<Record<string, string>> };
  readonly locale?: string;
  readonly timeZone?: string;
}

export interface McpAppMessage {
  readonly jsonrpc: "2.0";
  readonly id?: string | number;
  readonly method?: string;
  readonly params?: unknown;
  readonly result?: unknown;
  readonly error?: { readonly code: number; readonly message: string };
}

export interface McpAppToolCall {
  readonly name: string;
  readonly arguments: McpAppFields;
}

export interface McpAppModelContext {
  readonly content?: readonly McpAppFields[];
  readonly structuredContent?: McpAppFields;
}

export interface McpAppToolState {
  readonly input?: McpAppFields | undefined;
  readonly streaming?: boolean | undefined;
  readonly result?: McpAppFields | undefined;
  readonly cancelled?: string | undefined;
}

type Answer<T> = T | Promise<T>;

export interface McpAppHostOptions {
  readonly html: string;
  readonly policy?: McpAppPolicy | undefined;
  readonly title: string;
  readonly host: { readonly name: string; readonly version: string };
  readonly context: McpAppContext;
  readonly tool?: McpAppToolState;
  readonly post: (message: McpAppMessage) => void;
  readonly onReady?: () => void;
  readonly onResize?: (height: number) => void;
  readonly onCloseRequest?: () => void;
  readonly callTool?: ((call: McpAppToolCall) => Answer<unknown>) | undefined;
  readonly readResource?: ((uri: string) => Answer<unknown>) | undefined;
  readonly openLink?: ((url: string) => Answer<unknown>) | undefined;
  readonly sendMessage?: ((content: readonly McpAppFields[]) => Answer<unknown>) | undefined;
  readonly updateModelContext?: ((context: McpAppModelContext) => Answer<unknown>) | undefined;
}

export interface McpAppHost {
  readonly receive: (message: unknown) => void;
  readonly setContext: (context: McpAppContext) => void;
  readonly setTool: (tool: McpAppToolState) => void;
  readonly teardown: (reason: string) => Promise<void>;
}

const isRecord = (value: unknown): value is McpAppFields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const domain = /^(?:https|wss):\/\/(?:\*\.)?[a-z\d-]+(?:\.[a-z\d-]+)*(?::\d{1,5})?$/i;

const policyKeys = ["connectDomains", "resourceDomains", "frameDomains", "baseUriDomains"] as const;

export const mcpAppPolicy = (policy: unknown): McpAppPolicy => {
  const given = isRecord(policy) ? policy : {};
  return Object.fromEntries(
    policyKeys.map((key) => {
      const domains: unknown = given[key];
      return [
        key,
        (Array.isArray(domains) ? domains : []).filter(
          (item) => typeof item === "string" && domain.test(item),
        ),
      ];
    }),
  );
};

class Refusal extends Error {
  readonly code: number;
  constructor(code: number, message: string) {
    super(message);
    this.code = code;
  }
}

const invalid = (message: string) => new Refusal(-32602, message);

const webLink = (url: unknown) => {
  const link = typeof url === "string" && URL.canParse(url) ? new URL(url) : undefined;
  if (link?.protocol !== "https:" && link?.protocol !== "http:")
    throw invalid("Only web links open.");
  return link.href;
};

const blocksOf = (content: unknown): readonly McpAppFields[] => {
  const blocks: readonly unknown[] = Array.isArray(content) ? content : [content];
  if (!blocks.every((block) => isRecord(block) && typeof block["type"] === "string"))
    throw invalid("content must hold content blocks.");
  return blocks as readonly McpAppFields[];
};

const teardownTime = 1000;

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

export const createMcpAppHost = (options: McpAppHostOptions): McpAppHost => {
  const { callTool, readResource, openLink, sendMessage, updateModelContext } = options;
  let { context, tool = {} } = options;
  let loaded = false;
  let greeted = false;
  let ready = false;
  let known = "";
  let sent: McpAppToolState = {};
  let closing: Promise<void> | undefined;
  let closed: (() => void) | undefined;
  const teardownId = "teardown";

  const post = (message: McpAppMessage) =>
    options.post(JSON.parse(JSON.stringify(message)) as McpAppMessage);

  const notify = (method: string, params: unknown) =>
    post({ jsonrpc: "2.0", method: `ui/notifications/${method}`, params });

  const sync = () => {
    if (!ready) return;
    const now = JSON.stringify(context);
    if (now !== known) notify("host-context-changed", context);
    known = now;
    const { input, streaming, result, cancelled } = tool;
    const settled = sent.input !== undefined && !sent.streaming;
    if (input && !settled && (!streaming || !same(input, sent.input))) {
      notify(streaming ? "tool-input-partial" : "tool-input", { arguments: input });
      sent = { ...sent, input, streaming };
    }
    if (result && !same(result, sent.result)) {
      notify("tool-result", result);
      sent = { ...sent, result };
    }
    if (cancelled !== undefined && cancelled !== sent.cancelled) {
      notify("tool-cancelled", { reason: cancelled });
      sent = { ...sent, cancelled };
    }
  };

  const requests: Readonly<
    Record<string, ((params: McpAppFields) => Answer<unknown>) | undefined>
  > = {
    ping: () => ({}),
    "ui/initialize": () => {
      greeted = true;
      ready = false;
      known = JSON.stringify(context);
      sent = {};
      return {
        protocolVersion: mcpAppVersion,
        hostInfo: options.host,
        hostCapabilities: {
          ...(callTool && { serverTools: {} }),
          ...(readResource && { serverResources: {} }),
          ...(openLink && { openLinks: {} }),
          ...(sendMessage && { message: { text: {} } }),
          ...(updateModelContext && { updateModelContext: { text: {}, structuredContent: {} } }),
        },
        hostContext: context,
      };
    },
    "ui/request-display-mode": () => ({ mode: "inline" }),
    "tools/call":
      callTool &&
      (({ name, arguments: given = {} }) => {
        if (typeof name !== "string" || !isRecord(given))
          throw invalid("A tool call needs a name and arguments.");
        return callTool({ name, arguments: given });
      }),
    "resources/read":
      readResource &&
      (({ uri }) => {
        if (typeof uri !== "string") throw invalid("uri must be a string.");
        return readResource(uri);
      }),
    "ui/open-link":
      openLink &&
      (async ({ url }) => {
        await openLink(webLink(url));
      }),
    "ui/message":
      sendMessage &&
      (async ({ role, content }) => {
        if (role !== "user") throw invalid("role must be user.");
        await sendMessage(blocksOf(content));
      }),
    "ui/update-model-context":
      updateModelContext &&
      (async ({ content, structuredContent }) => {
        if (structuredContent !== undefined && !isRecord(structuredContent))
          throw invalid("structuredContent must be an object.");
        await updateModelContext({
          ...(content !== undefined && { content: blocksOf(content) }),
          ...(structuredContent && { structuredContent }),
        });
      }),
  };

  const notifications: Readonly<Record<string, (params: McpAppFields) => void>> = {
    "ui/notifications/sandbox-proxy-ready": () => {
      if (loaded) return;
      loaded = true;
      notify("sandbox-resource-ready", {
        html: options.html,
        title: options.title,
        sandbox: "allow-scripts",
        csp: mcpAppPolicy(options.policy),
      });
    },
    "ui/notifications/initialized": () => {
      if (!greeted || ready) return;
      ready = true;
      options.onReady?.();
      sync();
    },
    "ui/notifications/size-changed": ({ height }) => {
      if (typeof height === "number" && Number.isFinite(height) && height >= 0)
        options.onResize?.(height);
    },
    "ui/notifications/request-teardown": () => options.onCloseRequest?.(),
  };

  const answer = async (id: string | number, method: string, params: McpAppFields) => {
    try {
      const run = Object.hasOwn(requests, method) ? requests[method] : undefined;
      if (!run) throw new Refusal(-32601, "The host has no such method.");
      if (!greeted && method !== "ping" && method !== "ui/initialize")
        throw new Refusal(-32600, "Send ui/initialize first.");
      post({ jsonrpc: "2.0", id, result: (await run(params)) ?? {} });
    } catch (error) {
      const { code, message } =
        error instanceof Refusal ? error : new Refusal(-32000, "The host did not do this.");
      post({ jsonrpc: "2.0", id, error: { code, message } });
    }
  };

  return {
    receive: (message) => {
      if (!isRecord(message) || message["jsonrpc"] !== "2.0") return;
      const { id, method } = message;
      const params = isRecord(message["params"]) ? message["params"] : {};
      if (typeof method !== "string") {
        if (id === teardownId) closed?.();
      } else if (typeof id === "string" || typeof id === "number") void answer(id, method, params);
      else if (Object.hasOwn(notifications, method)) notifications[method]!(params);
    },
    setContext: (next) => {
      context = next;
      sync();
    },
    setTool: (next) => {
      tool = next;
      sync();
    },
    teardown: (reason) => {
      if (!ready) return Promise.resolve();
      closing ??= new Promise((resolve) => {
        const timer = setTimeout(resolve, teardownTime);
        closed = () => {
          clearTimeout(timer);
          resolve();
        };
        post({
          jsonrpc: "2.0",
          id: teardownId,
          method: "ui/resource-teardown",
          params: { reason },
        });
      });
      return closing;
    },
  };
};

const inlineJson = (value: unknown) => JSON.stringify(value).replaceAll("<", "\\u003c");

const sandboxScript = `const internal = "ui/notifications/sandbox-";
const app = document.createElement("iframe");
let host;
const policy = (csp = {}) => {
  const rule = (name, base, domains = []) => name + " " + ([...base, ...domains].join(" ") || "'none'");
  const { connectDomains, resourceDomains, frameDomains, baseUriDomains } = csp;
  return [
    "default-src 'none'",
    rule("script-src", ["'unsafe-inline'"], resourceDomains),
    rule("style-src", ["'unsafe-inline'"], resourceDomains),
    rule("img-src", ["data:", "blob:"], resourceDomains),
    rule("media-src", ["data:", "blob:"], resourceDomains),
    rule("font-src", ["data:"], resourceDomains),
    rule("connect-src", [], connectDomains),
    rule("frame-src", [], frameDomains),
    rule("base-uri", [], baseUriDomains),
    "object-src 'none'",
    "form-action 'none'",
  ].join("; ");
};
addEventListener("message", ({ data, source, origin }) => {
  const method = typeof data?.method === "string" ? data.method : "";
  const own = method.startsWith(internal);
  if (source === parent && hosts.includes(origin)) {
    if (host && !own) app.contentWindow.postMessage(data, "*");
    if (host || method !== internal + "resource-ready") return;
    host = origin;
    const meta = document.createElement("meta");
    meta.httpEquiv = "Content-Security-Policy";
    meta.content = policy(data.params.csp);
    document.head.append(meta);
    app.setAttribute("sandbox", "allow-scripts");
    app.title = data.params.title ?? "";
    app.srcdoc = data.params.html;
    document.body.append(app);
  } else if (host && source === app.contentWindow && !own) parent.postMessage(data, host);
});
parent.postMessage({ jsonrpc: "2.0", method: internal + "proxy-ready", params: {} }, "*");`;

export const mcpAppSandbox = (hosts: readonly string[]): string =>
  `<!doctype html><html><head><meta charset="utf-8"><base href="about:srcdoc"><title>App</title><style>html,body,iframe{display:block;margin:0;border:0;width:100%;height:100%;background:transparent}</style></head><body><script>{const hosts = ${inlineJson(hosts)};
${sandboxScript}}</script></body></html>`;

const styleVariables = {
  "--color-background-primary": "color:bg-surface",
  "--color-background-secondary": "color:bg-canvas",
  "--color-background-tertiary": "color:bg-hover",
  "--color-background-info": "color:accent-subtle",
  "--color-background-danger": "color:danger-subtle",
  "--color-background-success": "color:success-subtle",
  "--color-background-warning": "color:warning-subtle",
  "--color-text-primary": "color:fg-default",
  "--color-text-secondary": "color:fg-muted",
  "--color-text-tertiary": "color:fg-muted",
  "--color-text-info": "color:accent-text",
  "--color-text-danger": "color:danger-text",
  "--color-text-success": "color:success-text",
  "--color-text-warning": "color:warning-text",
  "--color-border-primary": "color:border-control",
  "--color-border-secondary": "color:border-default",
  "--color-border-tertiary": "color:border-default",
  "--color-border-danger": "color:danger-border",
  "--color-border-success": "color:success-border",
  "--color-border-warning": "color:warning-border",
  "--color-ring-primary": "color:focus-ring",
  "--font-sans": "font-family:text",
  "--font-mono": "font-family:code",
  "--font-weight-normal": "font-weight:regular",
  "--font-weight-medium": "font-weight:medium",
  "--font-weight-semibold": "font-weight:semibold",
  "--font-weight-bold": "font-weight:bold",
  "--font-text-xs-size": "font-size:100",
  "--font-text-sm-size": "font-size:200",
  "--font-text-md-size": "font-size:300",
  "--font-text-lg-size": "font-size:400",
  "--border-radius-md": "radius:control",
  "--border-width-regular": "border-width:hairline",
} as const;

export const mcpAppStyle = (element: Element): Pick<McpAppContext, "theme" | "styles"> => {
  const style = getComputedStyle(element);
  const probe = document.createElement("span");
  probe.hidden = true;
  element.append(probe);
  const color = getComputedStyle(probe);
  const read = (token: string) => {
    const [group, name] = token.split(":");
    const property = `--culmen-${group}-${name}`;
    if (group !== "color") return style.getPropertyValue(property).trim();
    probe.style.color = `var(${property})`;
    return color.color;
  };
  const variables = Object.fromEntries(
    Object.entries(styleVariables).map(([name, token]) => [name, read(token)]),
  );
  probe.style.color = "light-dark(rgb(0 0 0), rgb(255 255 255))";
  const theme = color.color === "rgb(0, 0, 0)" ? "light" : "dark";
  probe.remove();
  return { theme, styles: { variables } };
};
