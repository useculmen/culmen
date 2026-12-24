import "@culmen/css/mcp-app-frame.css";
import { mcpAppFixture, mcpAppProbe } from "@culmen/conformance/mcp-app-fixtures";
import { describeMcpAppFrame, type McpAppFrameContract } from "@culmen/conformance/mcp-app-frame";
import type { McpAppFields } from "@culmen/core/adapters/mcp-app";
import { Activity, StrictMode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { McpAppFrame } from "./mcp-app-frame.tsx";

describeMcpAppFrame(({ class: className, ...props }, container) =>
  mount(<McpAppFrame {...props} className={className} />, container),
);

describe("McpAppFrame", () => {
  let dispose: (() => void) | undefined;

  afterEach(() => {
    dispose?.();
    document.body.replaceChildren();
  });

  const run = (script: string, props: Partial<McpAppFrameContract> = {}) => {
    const said: unknown[] = [];
    const html = mcpAppProbe(
      `const say = (value) => request("ui/message", { role: "user", content: { type: "text", text: JSON.stringify(value) } });\n${script}`,
    );
    let state: McpAppFrameContract = {
      ...mcpAppFixture,
      input: undefined!,
      result: undefined!,
      html,
      onMessageSend: ([block]: readonly McpAppFields[]) => {
        said.push(JSON.parse(String(block?.["text"])));
      },
      ...props,
    };
    const container = document.body.appendChild(document.createElement("main"));
    const changing = mountWith(
      state,
      ({ class: className, ...given }) => <McpAppFrame {...given} className={className} />,
      container,
    );
    dispose = changing.dispose;
    const update = (next: Partial<McpAppFrameContract>) => {
      state = { ...state, ...next };
      changing.set(state);
    };
    return { said, update, html, root: container.firstElementChild as HTMLElement };
  };

  test("starts the app with the theme, then gives it the tool's input and result", async () => {
    const { said, root } = run(
      `for (const name of ["tool-input-partial", "tool-input", "tool-result"])
  heard["ui/notifications/" + name] = (params) => say([name, params]);
start().then(({ hostContext }) => say([hostContext.theme, hostContext.styles.variables["--color-text-primary"].length > 0]));`,
      { input: { city: "Lisbon" }, result: { content: [] } },
    );
    await expect.poll(() => said.length).toBe(3);
    expect(said).toEqual(
      expect.arrayContaining([
        ["light", true],
        ["tool-input", { arguments: { city: "Lisbon" } }],
        ["tool-result", { content: [] }],
      ]),
    );
    expect(root.dataset["state"]).toBe("ready");
    expect(root.querySelector("[role=status]")!.textContent).toBe("");
  });

  test("tells the app when the theme changes", async () => {
    document.body.classList.add("culmen");
    const { said, root } = run(
      `heard["ui/notifications/host-context-changed"] = ({ theme }) => say(theme); start();`,
    );
    await expect.poll(() => root.dataset["state"]).toBe("ready");
    document.body.dataset["mode"] = "dark";
    await expect.poll(() => said).toEqual(["dark"]);
    delete document.body.dataset["mode"];
  });

  test("does not read the theme again when the page renders with the same context", async () => {
    const { update, root } = run("start();");
    await expect.poll(() => root.dataset["state"]).toBe("ready");
    const read = vi.spyOn(window, "getComputedStyle");
    update({});
    update({ label: "Weather" });
    expect(read).not.toHaveBeenCalled();
    update({ context: { platform: "desktop" } });
    expect(read).toHaveBeenCalled();
    read.mockClear();
    update({ context: { platform: "desktop" } });
    expect(read).not.toHaveBeenCalled();
    read.mockRestore();
  });

  test("starts again without a step in the history when React hides and shows it", async () => {
    const container = document.body.appendChild(document.createElement("main"));
    const { dispose: remove, set } = mountWith<"hidden" | "visible">(
      "visible",
      (mode) => (
        <StrictMode>
          <Activity mode={mode}>
            <McpAppFrame {...mcpAppFixture} html={mcpAppProbe("start();")} />
          </Activity>
        </StrictMode>
      ),
      container,
    );
    dispose = remove;
    const state = () => container.querySelector<HTMLElement>("[data-state]")!.dataset["state"];
    await expect.poll(state).toBe("ready");
    const steps = history.length;
    for (let time = 0; time < 2; time++) {
      set("hidden");
      set("visible");
      await expect.poll(state).toBe("loading");
      await expect.poll(state).toBe("ready");
    }
    expect(history.length).toBe(steps);
  });

  test("keeps the app away from the page, storage, the network and other addresses", async () => {
    const { said } =
      run(`const attempt = async (act) => { try { await act(); return "allowed"; } catch { return "refused"; } };
start().then(async () => {
  const violated = new Set();
  addEventListener("securitypolicyviolation", (event) => violated.add(event.effectiveDirective));
  const results = {
    page: await attempt(() => top.document.title),
    storage: await attempt(() => localStorage.length),
    fetch: await attempt(() => fetch("https://attacker.example/")),
  };
  new Image().src = "https://attacker.example/pixel";
  const frame = document.createElement("iframe");
  frame.src = "https://attacker.example/frame";
  document.body.append(frame);
  setTimeout(async () => say({ ...results, eval: await attempt(() => eval("1")), violated: [...violated].sort() }), 200);
});`);
    await expect
      .poll(() => said)
      .toEqual([
        {
          page: "refused",
          storage: "refused",
          fetch: "refused",
          eval: "refused",
          violated: ["connect-src", "frame-src", "img-src"],
        },
      ]);
  });

  test("gives the built-in page and the app no origin and no address of the host, whatever is asked for", async () => {
    const asked = { sandbox: "allow-scripts allow-same-origin", permissions: { camera: {} } };
    const { said, root } = run(
      `parent.postMessage({ jsonrpc: "2.0", method: "ui/notifications/sandbox-resource-ready", params: { html: "", sandbox: "allow-same-origin" } }, "*");
start().then(() => say([origin, location.ancestorOrigins?.[0] ?? "null", document.baseURI, document.referrer]));`,
      { policy: { ...asked, connectDomains: [] } },
    );
    await expect.poll(() => said).toEqual([["null", "null", "about:srcdoc", ""]]);
    const frame = root.querySelector("iframe")!;
    expect([...frame.sandbox]).toEqual(["allow-scripts"]);
    expect(frame.allow).toBe("");
  });

  test("lets a declared domain through and drops one that would widen the policy", async () => {
    const { said } = run(
      `start().then(() => {
  const refused = [];
  addEventListener("securitypolicyviolation", (event) => refused.push(new URL(event.blockedURI).host));
  for (const host of ["cdn.example", "attacker.example"]) new Image().src = "https://" + host + "/a.png";
  setTimeout(() => say(refused), 200);
});`,
      { policy: { resourceDomains: ["https://cdn.example", "*", "https://a.example; img-src *"] } },
    );
    await expect.poll(() => said).toEqual([["attacker.example"]]);
  });

  test("offers only what has a callback, and refuses when the callback cancels", async () => {
    const opened: string[] = [];
    const { said } = run(
      `start().then(async ({ hostCapabilities }) => {
  const code = async (method, params) => (await request(method, params)).error?.code ?? "done";
  say([
    Object.keys(hostCapabilities).sort(),
    await code("tools/call", { name: "forecast" }),
    await code("resources/read", { uri: "ui://a" }),
    await code("ui/open-link", { url: "javascript:alert(1)" }),
    await code("ui/open-link", { url: "https://culmen.example/a" }),
  ]);
});`,
      {
        onToolCall: (_, details) => {
          details.cancel();
          return {};
        },
        onLinkOpen: (url, details) => {
          opened.push(`${url} ${details.reason} ${details.source}`);
        },
      },
    );
    await expect
      .poll(() => said)
      .toEqual([[["message", "openLinks", "serverTools"], -32000, -32601, -32602, "done"]]);
    expect(opened).toEqual(["https://culmen.example/a app-request programmatic"]);
  });

  test("ignores messages that do not come from its own frame", async () => {
    const onLinkOpen = vi.fn<(url: string) => void>();
    const { said } = run(
      `start().then(() => {
  top.postMessage({ jsonrpc: "2.0", id: "x", method: "ui/open-link", params: { url: "https://attacker.example/" } }, "*");
  setTimeout(() => say("sent"), 50);
});`,
      { onLinkOpen },
    );
    await expect.poll(() => said).toEqual(["sent"]);
    expect(onLinkOpen).not.toHaveBeenCalled();
  });

  test("ignores messages from its frame's window under another origin", async () => {
    const onLinkOpen = vi.fn<(url: string) => void>();
    const { root } = run("start();", { onLinkOpen });
    await expect.poll(() => root.dataset["state"]).toBe("ready");
    const source = root.querySelector("iframe")!.contentWindow;
    for (const origin of ["https://attacker.example", location.origin, "null"]) {
      const params = { url: `https://culmen.example/?from=${origin}` };
      const data = { jsonrpc: "2.0", id: origin, method: "ui/open-link", params };
      const event = new MessageEvent("message", { data, origin });
      dispatchEvent(Object.defineProperty(event, "source", { value: source }));
    }
    await expect.poll(() => onLinkOpen.mock.calls.length).toBeGreaterThan(0);
    expect(onLinkOpen.mock.calls.map(([url]) => url)).toEqual([
      "https://culmen.example/?from=null",
    ]);
  });

  test("takes the app's height up to its limit", async () => {
    const { root } = run(
      `start().then(() => notify("ui/notifications/size-changed", { height: 99999 }));`,
    );
    const frame = root.querySelector("iframe")!;
    await expect.poll(() => frame.getBoundingClientRect().height).toBe(640);
  });

  test("lets the app finish before it closes, and loads it again when opened", async () => {
    const { said, root, update } = run(
      `heard["ui/resource-teardown"] = async (_, { id }) => { await say("saved"); send({ id, result: {} }); };
start();`,
    );
    await expect.poll(() => root.dataset["state"]).toBe("ready");
    update({ open: false });
    expect(root.querySelector("iframe")).not.toBeNull();
    await expect.poll(() => root.dataset["state"]).toBe("closed");
    expect(root.querySelector("iframe")).toBeNull();
    expect(said).toEqual(["saved"]);
    update({ open: true });
    await expect.poll(() => root.dataset["state"]).toBe("ready");
  });

  test.each(["open", "html"] as const)(
    "loads the app again when %s goes back while the app finishes",
    async (prop) => {
      const { said, root, html, update } = run(
        `heard["ui/resource-teardown"] = async (_, { id }) => { await say("saved"); send({ id, result: {} }); };
start().then(() => say("started"));`,
      );
      await expect.poll(() => said).toEqual(["started"]);
      const first = root.querySelector("iframe");
      update(prop === "open" ? { open: false } : { html: mcpAppProbe("start();") });
      update(prop === "open" ? { open: true } : { html });
      await expect.poll(() => said).toEqual(["started", "saved", "started"]);
      expect(root.querySelector("iframe")).not.toBe(first);
      update({ open: false });
      await expect.poll(() => root.dataset["state"]).toBe("closed");
      expect(said).toEqual(["started", "saved", "started", "saved"]);
    },
  );

  test("keeps the app when a new policy object says the same", async () => {
    const { said, root, update } = run(
      `heard["ui/resource-teardown"] = () => say("teardown");
heard["ui/notifications/host-context-changed"] = () => say("context");
start();`,
      { policy: { connectDomains: [] } },
    );
    const frame = root.querySelector("iframe");
    await expect.poll(() => root.dataset["state"]).toBe("ready");
    update({ policy: { connectDomains: [] } });
    update({ context: { timeZone: "Europe/Lisbon" } });
    await expect.poll(() => said.length).toBeGreaterThan(0);
    expect(said).toEqual(["context"]);
    expect(root.querySelector("iframe")).toBe(frame);
  });

  test("gives a sandbox page on another origin that origin back", () => {
    const { root } = run("start();", { sandbox: "https://sandbox.example/app" });
    const frame = root.querySelector("iframe")!;
    expect(frame.src).toBe("https://sandbox.example/app");
    expect([...frame.sandbox]).toEqual(["allow-scripts", "allow-same-origin"]);
  });

  test("refuses a sandbox page on the page's own origin", () => {
    const { root } = run("start();", { sandbox: "/sandbox.html" });
    const frame = root.querySelector("iframe")!;
    expect(frame.hasAttribute("src")).toBe(false);
    expect(root.dataset["state"]).toBe("failed");
    expect(root.querySelector("[role=status]")!.textContent).toBe("The app did not load");
  });
});
