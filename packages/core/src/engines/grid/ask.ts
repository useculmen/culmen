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

type ChangeName = "changed" | "pivot-changed";

interface Question {
  type: string;
}

type Reply =
  | { type: "answer"; id: number; value: unknown }
  | { type: "failure"; id: number; message: string }
  | { type: ChangeName; ids: readonly string[] };

export const answerAsks = <Q extends Question>(
  port: RowPort,
  types: readonly Q["type"][],
  answer: (question: Q, signal: AbortSignal) => unknown,
  changeName: ChangeName = "changed",
) => {
  const running = new Map<number, AbortController>();

  const reply = (message: Reply) => port.postMessage(message);

  const run = async (question: Q & { id: number }) => {
    const { id } = question;
    const controller = new AbortController();
    running.set(id, controller);
    try {
      const value = await answer(question, controller.signal);
      if (!controller.signal.aborted) reply({ type: "answer", id, value });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      if (!controller.signal.aborted) reply({ type: "failure", id, message });
    } finally {
      running.delete(id);
    }
  };

  port.addEventListener("message", ({ data }: MessageEvent<Question & { id: number }>) => {
    if (data.type === "abort") running.get(data.id)?.abort();
    else if (types.includes(data.type)) void run(data as Q & { id: number });
  });
  port.start?.();
  return (ids: readonly string[]) => reply({ type: changeName, ids });
};

export const plain = <V extends object>(value: V) => JSON.parse(JSON.stringify(value)) as V;

let lastId = 0;

export const openAsks = <Q extends Question>(
  port: RowPort | WorkerPort,
  changeName: ChangeName = "changed",
) => {
  const waiting = new Map<number, PromiseWithResolvers<unknown>>();
  const listeners = new Set<(ids: readonly string[]) => void>();
  let hasAnswered = false;
  let broken: Error | undefined;

  const ask = async <A>(question: Q, signal?: AbortSignal): Promise<A> => {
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
      port.postMessage({ ...question, id });
      return (await answer.promise) as A;
    } finally {
      waiting.delete(id);
      signal?.removeEventListener("abort", stop);
    }
  };

  port.addEventListener("message", ({ data }: MessageEvent<Reply>) => {
    hasAnswered = true;
    if (data.type === changeName) for (const listener of listeners) listener(data.ids);
    else if (data.type === "answer") waiting.get(data.id)?.resolve(data.value);
    else if (data.type === "failure") waiting.get(data.id)?.reject(new Error(data.message));
  });
  (port as WorkerPort).addEventListener("error", ({ message }) => {
    const failure = new Error(message || "The worker could not start.");
    if (!hasAnswered) broken = failure;
    for (const { reject } of waiting.values()) reject(failure);
  });
  port.start?.();

  const subscribe = (listener: (ids: readonly string[]) => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  return { ask, subscribe };
};
