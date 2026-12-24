import { expect, test, vi } from "vitest";
import { createHttpRunStore } from "./http-run-store.ts";

const frame = (seq: number) =>
  `id: ${seq}\r\ndata: ${JSON.stringify({ events: [{ seq, note: "é\n" }], end: 2 })}\r\n\r\n`;

const streamOf = (chunks: readonly Uint8Array[], isOpen = false) =>
  new Response(
    new ReadableStream({
      start: (controller) => {
        for (const chunk of chunks) controller.enqueue(chunk);
        if (!isOpen) controller.close();
      },
    }),
  );

const storeWith = (response: () => Response, options = {}) => {
  const send = vi.fn<typeof fetch>(async (_, init) => {
    init?.signal?.throwIfAborted();
    const given = response();
    if (!given.body || !init?.signal) return given;
    const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
    given.body.pipeTo(writable, { signal: init.signal }).catch(() => undefined);
    return new Response(readable, given);
  });
  const store = createHttpRunStore({ url: "/runs/7?team=2", fetch: send, ...options });
  return { store, send };
};

const { signal } = new AbortController();

test("reads pages from an event stream that is cut anywhere", async () => {
  const bytes = new TextEncoder().encode(`: hello\r\n\r\n${frame(1)}${frame(2)}`);
  const { store, send } = storeWith(
    () => streamOf(Array.from(bytes, (byte) => Uint8Array.of(byte))),
    {
      headers: async () => ({ authorization: "Bearer key" }),
    },
  );
  const pages: unknown[] = [];
  for await (const page of store.read(41, signal)) pages.push(page);
  expect(pages).toEqual([1, 2].map((seq) => ({ events: [{ seq, note: "é\n" }], end: 2 })));
  const [address, init] = send.mock.calls[0]!;
  expect(address).toBe("/runs/7?team=2&from=41");
  expect(Object.fromEntries(init!.headers as Headers)).toEqual({
    accept: "text/event-stream",
    authorization: "Bearer key",
  });
});

test("gives up on a connection that says nothing", async () => {
  const { store } = storeWith(() => streamOf([new TextEncoder().encode(frame(1))], true), {
    longestSilence: 20,
  });
  const pages: unknown[] = [];
  const reading = async () => {
    for await (const page of store.read(0, signal)) pages.push(page);
  };
  await expect(reading()).rejects.toThrow("silent");
  expect(pages).toHaveLength(1);
});

test("sends events and gives their positions", async () => {
  const { store, send } = storeWith(() => Response.json({ positions: [8] }));
  const event = { id: "a", runId: "r", at: 1, type: "run.titled", title: "New" } as const;
  expect(await store.append([event])).toEqual([8]);
  expect(JSON.parse(new TextDecoder().decode(send.mock.calls[0]![1]!.body as Uint8Array))).toEqual({
    events: [event],
  });
});

test.each([
  [403, { problem: "refused" }],
  [410, { problem: "gone" }],
  [401, { name: "Error" }],
  [503, { name: "Error" }],
])("tells a %i answer apart", async (status, problem) => {
  const { store } = storeWith(() => new Response(null, { status }));
  await expect(store.append([])).rejects.toMatchObject(problem);
});

test("has a snapshot only when the app has an address for one", async () => {
  expect(storeWith(() => Response.json({})).store.snapshot).toBeUndefined();
  const snapshotUrl = "/runs/7/snapshot";
  const none = storeWith(() => new Response(null, { status: 204 }), { snapshotUrl });
  expect(await none.store.snapshot!(signal)).toBeUndefined();
  const snapshot = { seq: 3, time: 1, runs: [] };
  const some = storeWith(() => Response.json(snapshot), { snapshotUrl });
  expect(await some.store.snapshot!(signal)).toEqual(snapshot);
});

test("gives up on headers that never come", async () => {
  const { store } = storeWith(() => Response.json({}), {
    headers: () => new Promise(() => undefined),
    longestSilence: 20,
  });
  await expect(store.append([])).rejects.toMatchObject({ name: "TimeoutError" });
  await expect(store.read(0, signal)[Symbol.asyncIterator]().next()).rejects.toThrow("silent");
});

test("reads one very large page in many pieces without slowing down", async () => {
  const events = Array.from({ length: 100_000 }, (_, seq) => ({ seq, text: "x".repeat(80) }));
  const bytes = new TextEncoder().encode(`data: ${JSON.stringify({ events, end: 1 })}\n\n`);
  const chunks = Array.from({ length: Math.ceil(bytes.length / 4096) }, (_, index) =>
    bytes.subarray(index * 4096, (index + 1) * 4096),
  );
  const { store } = storeWith(() => streamOf(chunks));
  const begun = performance.now();
  const { value } = await store.read(0, signal)[Symbol.asyncIterator]().next();
  expect(value!.events).toHaveLength(events.length);
  expect(performance.now() - begun).toBeLessThan(2000);
});

test("keeps a connection that says something in time", async () => {
  const pieces = [frame(1), ": still here\n\n", ": still here\n\n", frame(2)];
  const slow = () =>
    new Response(
      new ReadableStream({
        pull: async (controller) => {
          await new Promise((resolve) => setTimeout(resolve, 60));
          const piece = pieces.shift();
          if (piece === undefined) controller.close();
          else controller.enqueue(new TextEncoder().encode(piece));
        },
      }),
    );
  const { store } = storeWith(slow, { longestSilence: 150 });
  const pages: unknown[] = [];
  for await (const page of store.read(0, signal)) pages.push(page);
  expect(pages).toHaveLength(2);
});
