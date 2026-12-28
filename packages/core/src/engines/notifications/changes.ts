export type NotificationAnswer = void | { error: string } | Promise<void | { error: string }>;

export const canceled = Symbol("canceled");

export interface Refusal {
  message?: string;
}

export interface RunningChange<V> {
  value?: V;
  isRunning?: boolean;
  refusal?: Refusal;
}

export type ChangeOutcome = "saved" | "canceled" | Refusal;

type Answer = void | { error: string } | typeof canceled;

export type Send = () => Answer | Promise<Answer>;

interface Step<V> {
  value: V;
  send: Send;
  done: (outcome: ChangeOutcome) => void;
}

const failed = (cause: unknown): Refusal => {
  reportError(cause);
  return {};
};

const readAnswer = (answer: Answer): ChangeOutcome => {
  if (answer === canceled) return "canceled";
  return answer?.error === undefined ? "saved" : { message: answer.error };
};

const start = (send: Send): ChangeOutcome | Promise<ChangeOutcome> => {
  try {
    const answer = send();
    return answer instanceof Promise ? answer.then(readAnswer, failed) : readAnswer(answer);
  } catch (cause) {
    return failed(cause);
  }
};

export const isRefusal = (outcome: ChangeOutcome): outcome is Refusal =>
  typeof outcome === "object";

export const createChanges = <V>(onRefused: (refusal: Refusal) => void) => {
  const listeners = new Set<() => void>();
  const waiting = new Map<string, Step<V>>();
  const running = new Map<string, { value: V; ended: Promise<unknown> }>();
  let state: ReadonlyMap<string, RunningChange<V>> = new Map();

  const set = (key: string, next: RunningChange<V> | undefined) => {
    if (!next && !state.has(key)) return;
    const changes = new Map(state);
    if (next) changes.set(key, next);
    else changes.delete(key);
    state = changes;
    for (const listener of listeners) listener();
  };

  const finish = (key: string, step: Step<V>, outcome: ChangeOutcome): void => {
    const next = waiting.get(key);
    waiting.delete(key);
    running.delete(key);
    step.done(outcome);
    if (next) return begin(key, next);
    const refusal = isRefusal(outcome) ? outcome : undefined;
    set(key, refusal && { refusal });
    if (refusal) onRefused(refusal);
  };

  const begin = (key: string, step: Step<V>): void => {
    const outcome = start(step.send);
    if (!(outcome instanceof Promise)) return finish(key, step, outcome);
    const ended = outcome.then((settled) => finish(key, step, settled));
    running.set(key, { value: step.value, ended });
    set(key, { value: step.value, isRunning: true });
  };

  return {
    read: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    run: (key: string, value: V, send: Send): Promise<ChangeOutcome> => {
      const { promise, resolve } = Promise.withResolvers<ChangeOutcome>();
      const step = { value, send, done: resolve };
      if (state.get(key)?.isRunning) {
        waiting.get(key)?.done("canceled");
        waiting.set(key, step);
        set(key, { value, isRunning: true });
      } else begin(key, step);
      return promise;
    },
    forget: (key: string) => {
      if (!state.get(key)?.isRunning) set(key, undefined);
    },
    onlyRunning: (keys: readonly string[]) =>
      keys.flatMap((key) => {
        const now = running.get(key);
        if (!now) return [];
        const dropped = waiting.get(key);
        waiting.delete(key);
        dropped?.done("canceled");
        set(key, { value: now.value, isRunning: true });
        return [now.ended];
      }),
    keepOnly: (keys: Iterable<string>) => {
      const kept = new Set(keys);
      for (const [key, { isRunning }] of state)
        if (!isRunning && !kept.has(key)) set(key, undefined);
    },
  };
};

export type Changes<V> = ReturnType<typeof createChanges<V>>;
