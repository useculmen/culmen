import type { AgentTool, Operator } from "../engines/bridge/index.ts";

type Execute = (
  input: Record<string, unknown>,
  options?: { signal?: AbortSignal },
) => Promise<unknown>;

interface ToolHost {
  registerTool: (tool: object, options?: { signal: AbortSignal }) => Promise<unknown> | undefined;
}

export interface WebMcpOptions {
  agent?: { id: string; name?: string };
  onError?: (error: unknown, tool: string) => void;
}

const effects = { read: "none", change: "modifies", consequential: "consequential" } as const;

const outputSchema = {
  type: "object",
  properties: {
    ok: { type: "boolean", description: "Whether it worked" },
    error: { type: "string", description: "What went wrong" },
  },
  required: ["ok"],
};

const describe = ({ description, inputSchema, effect }: AgentTool) => ({
  description,
  inputSchema,
  outputSchema,
  annotations: {
    effectHint: effects[effect],
    outputTrustHint: "untrusted",
    audienceHint: "user",
    readOnlyHint: effect === "read",
    consequentialHint: effect === "consequential",
    untrustedContentHint: true,
  },
});

type Register = (
  host: ToolHost,
  tool: AgentTool,
  execute: Execute,
  signal: AbortSignal,
) => Promise<unknown> | undefined;

const registerDraft: Register = (host, tool, execute, signal) =>
  host.registerTool({
    name: tool.name,
    naturalLanguageProperties: describe(tool),
    execute,
    signal,
  });

const registerFlat: Register = (host, tool, execute, signal) =>
  host.registerTool({ name: tool.name, ...describe(tool), execute }, { signal });

const isHost = (host: unknown): host is ToolHost =>
  typeof (host as Partial<ToolHost> | undefined)?.registerTool === "function";

const findHost = () => {
  const { toolManager } = globalThis as { toolManager?: unknown };
  if (isHost(toolManager)) return { host: toolManager, offer: registerDraft };
  const holders = [globalThis.document, globalThis.navigator] as { modelContext?: unknown }[];
  const host = holders.map((holder) => holder?.modelContext).find(isHost);
  return host && { host, offer: registerFlat };
};

export const connectWebMcp = (
  operator: Operator,
  { agent = { id: "browser", name: "Browser agent" }, onError }: WebMcpOptions = {},
): (() => void) => {
  const found = findHost();
  if (!found || operator.ended.aborted) return () => {};
  const { host, offer } = found;
  const browserAgent = operator.agent(agent);
  const connection = new AbortController();
  const registered = new Map<string, { key: string; controller: AbortController }>();

  const register = (tool: AgentTool, key: string) => {
    const { name } = tool;
    const controller = new AbortController();
    registered.set(name, { key, controller });
    const execute: Execute = async (input, options) => {
      const signals = [connection.signal, ...(options?.signal ? [options.signal] : [])];
      const current = browserAgent.tools().find((offered) => offered.name === name);
      if (!current) return { ok: false, error: `${name} is no longer offered.` };
      if (JSON.stringify(current) !== key)
        return { ok: false, error: `${name} has changed. Read it again before you use it.` };
      return current.run(input ?? {}, { signal: AbortSignal.any(signals) });
    };
    const fail = (error: unknown) => {
      if (controller.signal.aborted) return;
      registered.delete(name);
      onError?.(error, name);
    };
    try {
      offer(host, tool, execute, controller.signal)?.catch(fail);
    } catch (error) {
      fail(error);
    }
  };

  const update = () => {
    const tools = new Map(
      browserAgent.tools().map((tool) => [tool.name, { tool, key: JSON.stringify(tool) }]),
    );
    for (const [name, { key, controller }] of registered)
      if (tools.get(name)?.key !== key) {
        controller.abort();
        registered.delete(name);
      }
    for (const [name, { tool, key }] of tools) if (!registered.has(name)) register(tool, key);
  };

  update();
  const stop = operator.onOffersChange(update);
  const disconnect = () => {
    stop();
    operator.ended.removeEventListener("abort", disconnect);
    connection.abort(new Error("The app disconnected."));
    for (const { controller } of registered.values()) controller.abort();
    registered.clear();
  };
  operator.ended.addEventListener("abort", disconnect);
  return disconnect;
};
