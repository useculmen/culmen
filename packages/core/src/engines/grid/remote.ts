import type { CellEdit, GridOrder, GridQuery, RowSource } from "./source.ts";

type Ask =
  | { type: "query"; query: GridQuery }
  | { type: "get"; ids: readonly string[] }
  | { type: "locate"; ids: readonly string[]; order: GridOrder }
  | { type: "commit"; edits: readonly CellEdit[] };

type Request = (Ask & { id: number }) | { type: "abort"; id: number };

type Reply =
  | { type: "answer"; id: number; value: unknown }
  | { type: "failure"; id: number; message: string }
  | { type: "changed"; ids: readonly string[] };

export interface RowPort {
  postMessage: (message: unknown) => void;
  addEventListener: (type: "message", listener: (event: MessageEvent) => void) => void;
  start?: () => void;
}

export interface WorkerPort extends RowPort {
  addEventListener: {
    (type: "message", listener: (event: MessageEvent) => void): void;
    (type: "error", listener: (event: ErrorEvent) => void): void;
  };
}

export const serveRows = <T>(source: Required<RowSource<T>>, port: RowPort) => {
  const running = new Map<number, AbortController>();
  let last: { text: string; order: GridOrder } | undefined;

  const reply = (message: Reply) => port.postMessage(message);

  const sameOrder = (order: GridOrder): GridOrder => {
    const text = JSON.stringify(order);
    if (last?.text !== text) last = { text, order };
    return last.order;
  };

  const answer = (request: Ask, signal: AbortSignal) => {
    switch (request.type) {
      case "query": {
        const { offset, limit, ...order } = request.query;
        return source.query({ ...sameOrder(order), offset, limit }, signal);
      }
      case "get":
        return source.get(request.ids, signal);
      case "locate":
        return source.locate(request.ids, sameOrder(request.order), signal);
      case "commit":
        return source.commit(request.edits);
    }
  };

  const run = async (request: Ask & { id: number }) => {
    const { id } = request;
    const controller = new AbortController();
    running.set(id, controller);
    try {
      const value = await answer(request, controller.signal);
      if (!controller.signal.aborted) reply({ type: "answer", id, value });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      if (!controller.signal.aborted) reply({ type: "failure", id, message });
    } finally {
      running.delete(id);
    }
  };

  source.subscribe((ids) => reply({ type: "changed", ids }));
  port.addEventListener("message", ({ data }: MessageEvent<Request>) => {
    if (data.type === "abort") running.get(data.id)?.abort();
    else void run(data);
  });
  port.start?.();
};

const plain = <V extends object>(value: V) => JSON.parse(JSON.stringify(value)) as V;

let lastId = 0;

export const connectRows = <T>(port: RowPort | WorkerPort): Required<RowSource<T>> => {
  const waiting = new Map<number, PromiseWithResolvers<unknown>>();
  const listeners = new Set<(ids: readonly string[]) => void>();
  let hasAnswered = false;
  let broken: Error | undefined;

  const ask = async <A>(request: Ask, signal?: AbortSignal): Promise<A> => {
    signal?.throwIfAborted();
    if (broken) throw broken;
    lastId += 1;
    const id = lastId;
    const answer = Promise.withResolvers<unknown>();
    waiting.set(id, answer);
    const stop = () => {
      if (!waiting.delete(id)) return;
      port.postMessage({ type: "abort", id });
      answer.reject(signal!.reason);
    };
    signal?.addEventListener("abort", stop, { once: true });
    try {
      port.postMessage({ ...request, id });
      return (await answer.promise) as A;
    } finally {
      waiting.delete(id);
      signal?.removeEventListener("abort", stop);
    }
  };

  port.addEventListener("message", ({ data }: MessageEvent<Reply>) => {
    hasAnswered = true;
    if (data.type === "changed") for (const listener of listeners) listener(data.ids);
    else if (data.type === "answer") waiting.get(data.id)?.resolve(data.value);
    else waiting.get(data.id)?.reject(new Error(data.message));
  });
  (port as WorkerPort).addEventListener("error", ({ message }) => {
    const failure = new Error(message || "The worker could not start.");
    if (!hasAnswered) broken = failure;
    for (const { reject } of waiting.values()) reject(failure);
  });
  port.start?.();

  return {
    query: (query, signal) => ask({ type: "query", query: plain(query) }, signal),
    get: (ids, signal) => ask({ type: "get", ids: [...ids] }, signal),
    locate: (ids, order, signal) =>
      ask({ type: "locate", ids: [...ids], order: plain(order) }, signal),
    commit: (edits) => ask({ type: "commit", edits }),
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};
