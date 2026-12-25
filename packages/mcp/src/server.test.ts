import { InMemoryTransport, type JSONRPCMessage } from "@modelcontextprotocol/server";
import { expect, test } from "vitest";
import { inFramework, loadCatalog } from "./catalog.ts";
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
  await ask("initialize", {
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
  return { read };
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
