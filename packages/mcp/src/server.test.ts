import { a2uiSurfaceFixture } from "@culmen/conformance/a2ui-fixtures";
import { InMemoryTransport, type JSONRPCMessage } from "@modelcontextprotocol/server";
import { expect, test } from "vitest";
import { frameworks, inFramework, loadCatalog, type Framework } from "./catalog.ts";
import { createServer } from "./server.ts";

const catalog = await loadCatalog();

const connect = async () => {
  const [client, transport] = InMemoryTransport.createLinkedPair();
  const answers = new Map<unknown, (message: JSONRPCMessage) => void>();
  Object.assign(client, {
    onmessage: (message: JSONRPCMessage) => "id" in message && answers.get(message.id)?.(message),
  });
  await client.start();
  await createServer(catalog, [], "1.0.0").connect(transport);
  const ask = (method: string, params: Record<string, unknown>) => {
    const id = answers.size + 1;
    const { promise, resolve } = Promise.withResolvers<JSONRPCMessage>();
    answers.set(id, resolve);
    void client.send({ jsonrpc: "2.0", id, method, params });
    return promise;
  };
  const hello = await ask("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "test", version: "1.0.0" },
  });
  await client.send({ jsonrpc: "2.0", method: "notifications/initialized" });
  const read = async (uri: string) => {
    const answer = await ask("resources/read", { uri });
    return "result" in answer
      ? (answer.result as { contents: { text: string }[] }).contents[0]!.text
      : undefined;
  };
  const call = async (name: string, input: Record<string, unknown>) => {
    const answer = await ask("tools/call", { name, arguments: input });
    if (!("result" in answer)) return JSON.stringify(answer);
    const { content } = answer.result as { content: { text: string }[] };
    return content.map(({ text }) => text).join("\n\n");
  };
  return { ask, read, call, hello };
};

test.each([
  ["solid", "culmen://llms.txt"],
  ["react", "culmen://react/llms.txt"],
] as const)("every page in the index for %s can be read", async (framework, index) => {
  const { read } = await connect();
  const links = [...(await read(index))!.matchAll(/^- \[(\w+)\]\((.+?)\)/gm)];
  expect(links).toHaveLength(inFramework(catalog, framework).length);
  for (const [, name, uri] of links) {
    const text = await read(uri!);
    expect(text).toMatch(new RegExp(`^# ${name}\n`));
    expect(text).toContain(`from "@culmen/${framework}/`);
  }
});

test("a page that does not exist is an error", async () => {
  const { read } = await connect();
  expect(await read("culmen://components/nothing.md")).toBeUndefined();
});

const button = { component: "Button", props: { children: "Save" } };

const surface = {
  version: "1.0",
  createSurface: {
    surfaceId: "s",
    catalogId: a2uiSurfaceFixture.catalogId,
    components: Object.values(a2uiSurfaceFixture.components),
    dataModel: a2uiSurfaceFixture.data,
  },
};

const calls: [string, Record<string, unknown>, Record<Framework, string>][] = [
  [
    "search_components",
    { queries: ["modal"] },
    { solid: '"framework":"solid"', react: '"framework":"react"' },
  ],
  [
    "get_component",
    { name: "Button" },
    { solid: '"framework":"solid"', react: '"framework":"react"' },
  ],
  [
    "get_component",
    { name: "Button", sections: ["overview"] },
    { solid: "For Solid, from @culmen/solid.", react: "For React, from @culmen/react." },
  ],
  [
    "compare_components",
    { names: ["Dialog", "Drawer"] },
    { solid: "For Solid, from @culmen/solid.", react: "For React, from @culmen/react." },
  ],
  [
    "check_plan",
    { plan: [button] },
    {
      solid: "No problems found in names, props and nesting for Solid.",
      react: "No problems found in names, props and nesting for React.",
    },
  ],
  [
    "check_plan",
    { plan: [{ ...button, children: [button] }] },
    { solid: '"framework":"solid"', react: '"framework":"react"' },
  ],
  [
    "export_surface",
    { messages: [surface] },
    { solid: "For Solid, from @culmen/solid.", react: "For React, from @culmen/react." },
  ],
];

test.each(calls)("%s needs a framework and names it: %j", async (name, input, says) => {
  const { call } = await connect();
  expect(await call(name, input)).toContain("package.json lists @culmen/solid");
  for (const framework of frameworks)
    expect(await call(name, { ...input, framework })).toContain(says[framework]);
});

test("the server says which version it answers for", async () => {
  const { hello } = await connect();
  expect(JSON.stringify(hello)).toContain("These answers are for Culmen 1.0.0.");
});

test("a search names the words that no component mentions", async () => {
  const { call } = await connect();
  const answer = await call("search_components", {
    queries: ["kubernetes chart", "modal"],
    framework: "react",
  });
  expect(JSON.parse(answer)).toMatchObject({
    searches: [{ unknownWords: ["kubernetes"] }, { query: "modal" }],
  });
  expect(answer.match(/unknownWords/g)).toHaveLength(1);
});

interface ToolResult {
  content: { text: string }[];
  structuredContent?: unknown;
  isError?: boolean;
}

test.each([
  ["search_components", { queries: ["kubernetes chart", "modal"], framework: "react" }, true],
  ["get_component", { name: "Button", framework: "solid" }, false],
  ["check_plan", { plan: [button], framework: "solid" }, true],
  ["check_plan", { plan: [{ ...button, children: [button] }], framework: "react" }, true],
  ["search_icons", { queries: ["delete a file", "qqq"] }, true],
] as const)("%s answers with data, and says the same in text", async (name, input, described) => {
  const { ask } = await connect();
  const listed = (await ask("tools/list", {})) as unknown as {
    result: { tools: { name: string; outputSchema?: object }[] };
  };
  const tool = listed.result.tools.find((candidate) => candidate.name === name);
  expect(tool?.outputSchema !== undefined).toBe(described);
  const { result } = (await ask("tools/call", { name, arguments: input })) as unknown as {
    result: ToolResult;
  };
  expect(result.isError).toBeFalsy();
  expect(result.structuredContent).toEqual(JSON.parse(result.content[0]!.text));
});

test.each([
  ["get_component", { name: "Datepicker2000" }],
  ["compare_components", { names: ["Dialog", "Datepicker2000"] }],
])("%s fails on a name that Culmen does not have", async (name, input) => {
  const { ask } = await connect();
  const answer = await ask("tools/call", { name, arguments: { ...input, framework: "solid" } });
  expect(answer).toMatchObject({
    result: {
      isError: true,
      content: [{ text: expect.stringContaining("no component named Datepicker2000") }],
    },
  });
});
