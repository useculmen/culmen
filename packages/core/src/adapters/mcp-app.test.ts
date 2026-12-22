import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  createMcpAppHost,
  mcpAppPolicy,
  mcpAppSandbox,
  mcpAppVersion,
  type McpAppHostOptions,
  type McpAppMessage,
} from "./mcp-app.ts";

const setup = (options: Partial<McpAppHostOptions> = {}) => {
  const posted: McpAppMessage[] = [];
  const host = createMcpAppHost({
    html: "<p>Hello</p>",
    title: "Forecast",
    host: { name: "Culmen", version: "1.0.0" },
    context: { theme: "light" },
    post: (message) => posted.push(message),
    ...options,
  });
  const notify = (method: string, params = {}) => host.receive({ jsonrpc: "2.0", method, params });
  const request = async (method: string, params = {}) => {
    const id = posted.length + 1000;
    host.receive({ jsonrpc: "2.0", id, method, params });
    await vi.waitFor(() => expect(posted.some((message) => message.id === id)).toBe(true));
    return posted.splice(posted.findIndex((message) => message.id === id))[0]!;
  };
  const start = async () => {
    const answer = await request("ui/initialize");
    notify("ui/notifications/initialized");
    return answer;
  };
  const heard = () =>
    posted.map(({ method, params }) => [method?.replace("ui/notifications/", ""), params]);
  return { host, posted, notify, request, start, heard };
};

describe("createMcpAppHost", () => {
  test("gives the sandbox page the app once, with a policy of checked domains", () => {
    const { notify, heard } = setup({
      policy: { connectDomains: ["https://api.example", "https://b.example; img-src *"] },
    });
    notify("ui/notifications/sandbox-proxy-ready");
    notify("ui/notifications/sandbox-proxy-ready");
    expect(heard()).toEqual([
      [
        "sandbox-resource-ready",
        {
          html: "<p>Hello</p>",
          title: "Forecast",
          sandbox: "allow-scripts",
          csp: {
            connectDomains: ["https://api.example"],
            resourceDomains: [],
            frameDomains: [],
            baseUriDomains: [],
          },
        },
      ],
    ]);
  });

  test("answers the handshake and sends nothing before the app says it is ready", async () => {
    const { host, notify, request, heard } = setup({ callTool: () => ({}) });
    host.setTool({ input: { city: "Lisbon" }, result: { content: [] } });
    expect((await request("ui/initialize")).result).toEqual({
      protocolVersion: mcpAppVersion,
      hostInfo: { name: "Culmen", version: "1.0.0" },
      hostCapabilities: { serverTools: {} },
      hostContext: { theme: "light" },
    });
    host.setContext({ theme: "dark" });
    expect(heard()).toEqual([]);
    notify("ui/notifications/initialized");
    expect(heard()).toEqual([
      ["host-context-changed", { theme: "dark" }],
      ["tool-input", { arguments: { city: "Lisbon" } }],
      ["tool-result", { content: [] }],
    ]);
  });

  test("streams the input and then sends it whole, once", async () => {
    const { host, start, heard } = setup();
    await start();
    const input = { city: "Lisbon" };
    host.setTool({ input: { city: "Lis" }, streaming: true });
    host.setTool({ input, streaming: true });
    host.setTool({ input });
    host.setTool({ input: { ...input } });
    host.setTool({ input, cancelled: "The person stopped it" });
    expect(heard()).toEqual([
      ["tool-input-partial", { arguments: { city: "Lis" } }],
      ["tool-input-partial", { arguments: input }],
      ["tool-input", { arguments: input }],
      ["tool-cancelled", { reason: "The person stopped it" }],
    ]);
  });

  test("sends a new result, and not an equal one again", async () => {
    const { host, start, heard } = setup();
    await start();
    for (const text of ["Sunny", "Sunny", "Rain"]) host.setTool({ result: { text } });
    expect(heard()).toEqual([
      ["tool-result", { text: "Sunny" }],
      ["tool-result", { text: "Rain" }],
    ]);
  });

  test("tells an app that starts again everything again", async () => {
    const { posted, start, heard } = setup({ tool: { input: { city: "Lisbon" } } });
    await start();
    posted.length = 0;
    await start();
    expect(heard()).toEqual([["tool-input", { arguments: { city: "Lisbon" } }]]);
  });

  test("says nothing about a context that did not change", async () => {
    const { host, start, posted } = setup();
    await start();
    host.setContext({ theme: "light" });
    expect(posted).toEqual([]);
  });

  test("refuses requests before the handshake, unknown ones and wrong inputs", async () => {
    const act = vi.fn<() => object>(() => ({}));
    const { request, start } = setup({
      callTool: act,
      readResource: act,
      openLink: act,
      sendMessage: act,
      updateModelContext: act,
    });
    const code = async (method: string, params?: object) =>
      (await request(method, params)).error?.code;
    expect(await code("tools/call", { name: "a" })).toBe(-32600);
    await start();
    expect(await code("toString")).toBe(-32601);
    expect(await code("tools/call", { name: 1 })).toBe(-32602);
    expect(await code("tools/call", { name: "a", arguments: [] })).toBe(-32602);
    expect(await code("resources/read")).toBe(-32602);
    expect(await code("ui/message", { role: "assistant", content: [] })).toBe(-32602);
    expect(await code("ui/message", { role: "user", content: "Hi" })).toBe(-32602);
    expect(await code("ui/update-model-context", { structuredContent: 1 })).toBe(-32602);
    for (const url of ["javascript:alert(1)", "data:text/html,a", "/a", 1])
      expect(await code("ui/open-link", { url })).toBe(-32602);
    expect(act).not.toHaveBeenCalled();
  });

  test("does not pass on why a callback failed", async () => {
    const { request, start } = setup({
      callTool: () => Promise.reject(new Error("The key abc is wrong")),
    });
    await start();
    expect((await request("tools/call", { name: "a" })).error).toEqual({
      code: -32000,
      message: "The host did not do this.",
    });
  });

  test("takes only a real height", () => {
    const heights: number[] = [];
    const { notify } = setup({ onResize: (height) => heights.push(height) });
    for (const height of [120, -1, "10", null, undefined])
      notify("ui/notifications/size-changed", { height });
    expect(heights).toEqual([120]);
  });
});

describe("teardown", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  test("waits for the app's answer, and a second at most", async () => {
    for (const answers of [true, false]) {
      const { host, posted, start } = setup();
      await start();
      const done = vi.fn<() => void>();
      void host.teardown("closed").then(done);
      expect(posted.at(-1)).toMatchObject({
        method: "ui/resource-teardown",
        params: { reason: "closed" },
      });
      await vi.advanceTimersByTimeAsync(999);
      expect(done).not.toHaveBeenCalled();
      if (answers) host.receive({ jsonrpc: "2.0", id: posted.at(-1)!.id, result: {} });
      else vi.advanceTimersByTime(1);
      await vi.advanceTimersByTimeAsync(0);
      expect(done).toHaveBeenCalledOnce();
    }
  });
});

test("a policy keeps only plain https and wss origins", () => {
  const allowed = ["https://a.example", "https://*.a.example:8443", "wss://a.example"];
  const dropped = ["*", "https:", "https://*", "http://a.example", "'unsafe-eval'", "data:", 1];
  expect(mcpAppPolicy({ frameDomains: [...allowed, ...dropped] }).frameDomains).toEqual(allowed);
  expect(mcpAppPolicy(null).connectDomains).toEqual([]);
});

test("the sandbox page cannot be ended early by a host's name", () => {
  expect(mcpAppSandbox(["</script><b>"])).not.toContain("</script><b>");
});
