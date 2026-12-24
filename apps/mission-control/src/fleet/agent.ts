import type { PlanStepStatus, ToolCallStatus } from "@culmen/core";
import type { Answer, ReportedEvent, RunLog, RunRequest } from "@culmen/core/engines/runs";

type Unsent<T> = T extends unknown ? Omit<T, "id" | "runId" | "at"> : never;

export interface Clock {
  now: () => number;
  wait: (ms: number, signal: AbortSignal) => Promise<void>;
}

export const liveClock: Clock = {
  now: Date.now,
  wait: (ms, signal) =>
    new Promise((resolve, reject) => {
      signal.throwIfAborted();
      const stop = () => {
        clearTimeout(timer);
        reject(signal.reason);
      };
      const timer = setTimeout(() => {
        signal.removeEventListener("abort", stop);
        resolve();
      }, ms);
      signal.addEventListener("abort", stop, { once: true });
    }),
};

export const pastClock = (start: number): Clock => {
  let time = start;
  return {
    now: () => time,
    wait: async (ms) => {
      time += ms;
    },
  };
};

export interface AgentOptions {
  log: RunLog;
  id: string;
  name: string;
  title: string;
  clock: Clock;
  parentId?: string;
}

const words = (text: string) => text.match(/\S+\s*/g) ?? [];

export const createAgent = ({ log, id, name, title, clock: first, parentId }: AgentOptions) => {
  const answers = new Map<string, (answer: Answer) => void>();
  const stopping = new AbortController();
  let clock = first;
  let count = 0;
  let resume: (() => void) | undefined;
  let paused: Promise<void> | undefined;

  const report = (event: Unsent<ReportedEvent>) => {
    stopping.signal.throwIfAborted();
    return log.report({
      ...event,
      id: `${id}/${++count}`,
      runId: id,
      at: clock.now(),
    } as ReportedEvent);
  };
  const setStatus = (status: "running" | "waiting" | "paused" | "done" | "failed" | "canceled") =>
    report({ type: "run.status", status });
  const wait = async (ms: number) => {
    await clock.wait(ms, stopping.signal);
    await paused;
    stopping.signal.throwIfAborted();
  };

  const addMessage = (from: "user" | "assistant") => {
    const messageId = `${id}/message/${++count}`;
    report({
      type: "message",
      change: { type: "message", message: { id: messageId, from, parts: [] } },
    });
    return messageId;
  };

  report({ type: "run.started", agentId: name, title, ...(parentId && { parentId }) });

  return {
    id,
    log,
    signal: stopping.signal,
    wait,
    setStatus,
    goLive: () => {
      clock = liveClock;
    },
    prompt: (text: string) => {
      const messageId = addMessage("user");
      const part = { type: "text", id: "text", text, streaming: false } as const;
      report({ type: "message", change: { type: "part", messageId, part } });
    },
    say: async (text: string) => {
      await wait(0);
      const messageId = addMessage("assistant");
      const part = { type: "text", id: "text", text: "", streaming: true } as const;
      report({ type: "message", change: { type: "part", messageId, part } });
      const deltas = words(text);
      for (const [at, delta] of deltas.entries()) {
        await wait(40);
        const done = at === deltas.length - 1;
        report({
          type: "message",
          change: { type: "delta", messageId, partId: "text", delta, done },
        });
      }
    },
    useTool: async (
      tool: string,
      input: string,
      ms: number,
      output: string,
      end: ToolCallStatus = "done",
    ) => {
      await wait(0);
      const messageId = addMessage("assistant");
      const call = { type: "tool-call", id: `${messageId}/call`, tool, input } as const;
      const show = (status: ToolCallStatus, result?: string) =>
        report({
          type: "message",
          change: {
            type: "part",
            messageId,
            part: { ...call, status, ...(result && { output: result }) },
          },
        });
      show("running");
      await wait(ms);
      show(end, output);
    },
    plan: (version: number, labels: readonly string[], statuses: readonly PlanStepStatus[] = []) =>
      report({
        type: "plan",
        version,
        steps: labels.map((label, at) => ({
          id: label.toLowerCase().replaceAll(" ", "-"),
          label,
          status: statuses[at] ?? "pending",
        })),
      }),
    changeFile: (path: string, oldText: string, newText: string) =>
      report({
        type: "artifact",
        artifact: { id: path, version: 1, kind: "file", title: path, change: { oldText, newText } },
      }),
    spend: (amount: number) => report({ type: "usage", cost: { amount, currency: "USD" } }),
    ask: (request: RunRequest) => {
      const answered = new Promise<Answer>((resolve) => answers.set(request.id, resolve));
      report({ type: "request", request });
      setStatus("waiting");
      return { answered };
    },
    answer: (requestId: string, answer: Answer) => {
      if (stopping.signal.aborted) return;
      report({ type: "request.delivered", requestId });
      setStatus("running");
      answers.get(requestId)?.(answer);
    },
    pause: () => {
      if (paused || stopping.signal.aborted) return;
      paused = new Promise((resolve) => {
        resume = resolve;
      });
      setStatus("paused");
    },
    resume: () => {
      if (!paused || stopping.signal.aborted) return;
      paused = undefined;
      setStatus("running");
      resume?.();
    },
    cancel: () => {
      if (stopping.signal.aborted) return;
      setStatus("canceled");
      stopping.abort();
      resume?.();
    },
    stop: () => {
      stopping.abort();
      resume?.();
    },
  };
};

export type Agent = ReturnType<typeof createAgent>;
