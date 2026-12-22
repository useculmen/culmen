const page = (body: string, script: string) => `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Forecast</title><style>
body { margin: 0; padding: 16px; background: var(--color-background-primary); color: var(--color-text-primary); font-family: var(--font-sans); font-size: var(--font-text-md-size); }
h1 { margin: 0 0 8px; font-size: var(--font-text-lg-size); }
p { margin: 0 0 12px; color: var(--color-text-secondary); }
button { padding: 8px 12px; border: 1px solid var(--color-border-primary); border-radius: var(--border-radius-md); background: transparent; color: inherit; font: inherit; }
</style></head>
<body>${body}<script>
let next = 1;
const waiting = new Map();
const send = (message) => parent.postMessage({ jsonrpc: "2.0", ...message }, "*");
const notify = (method, params = {}) => send({ method, params });
const request = (method, params = {}) => new Promise((resolve) => {
  waiting.set(next, resolve);
  send({ id: next++, method, params });
});
const paint = ({ theme, styles }) => {
  if (theme) document.documentElement.style.colorScheme = theme;
  for (const [name, value] of Object.entries(styles?.variables ?? {})) document.documentElement.style.setProperty(name, value);
};
const heard = {};
addEventListener("message", ({ data }) => {
  if (data.method === undefined) return waiting.get(data.id)?.(data);
  if (data.method === "ui/notifications/host-context-changed") paint(data.params);
  heard[data.method]?.(data.params, data);
});
const start = async () => {
  const { result } = await request("ui/initialize", { protocolVersion: "2026-01-26", appInfo: { name: "Forecast", version: "1.0.0" }, appCapabilities: {} });
  paint(result.hostContext);
  notify("ui/notifications/initialized");
  notify("ui/notifications/size-changed", { height: document.documentElement.getBoundingClientRect().height });
  return result;
};
${script}
</script></body></html>`;

export const mcpAppFixture = {
  label: "Forecast",
  host: { name: "Culmen", version: "1.0.0" },
  html: page(
    `<h1>Forecast</h1><p id="day">Waiting for the forecast.</p><button id="next">Next day</button>`,
    `heard["ui/notifications/tool-result"] = ({ structuredContent }) => {
  document.querySelector("#day").textContent = structuredContent.summary;
};
document.querySelector("#next").onclick = async () => {
  const { result } = await request("tools/call", { name: "forecast", arguments: { day: "tomorrow" } });
  if (result) document.querySelector("#day").textContent = result.structuredContent.summary;
};
start();`,
  ),
  input: { city: "Lisbon" },
  result: { content: [], structuredContent: { summary: "Lisbon today: sunny, 24 °C." } },
} as const;

export const mcpAppProbe = (script: string): string => page("", script);
