import type { ToolCallStatus } from "@culmen/core";
import { createOperator, type OperatorStep } from "@culmen/core/engines/bridge";
import { createSignal, onCleanup } from "solid-js";
import { answer, type CallTool } from "./sample-agent.ts";

export interface ToolRun {
  id: string;
  tool: string;
  input: string;
  status: ToolCallStatus;
  emails?: string;
}

export interface Turn {
  id: string;
  prompt: string;
  runs: readonly ToolRun[];
  response?: string;
}

export interface Email {
  orders: readonly string[];
  message: string;
}

export interface Approval extends Email {
  title: string;
  decide: (allowed: boolean) => void;
}

export const createAssistant = () => {
  const [turns, setTurns] = createSignal<readonly Turn[]>([]);
  const [approval, setApproval] = createSignal<Approval | null>(null);
  const [isWorking, setIsWorking] = createSignal(false);
  let working: AbortController | undefined;
  let count = 0;
  let isRefused = false;
  let setStatus: ((status: ToolCallStatus) => void) | undefined;

  const askPerson = async (
    { confirm, args }: OperatorStep,
    { signal }: { signal: AbortSignal },
  ) => {
    if (confirm === undefined) return true;
    setStatus?.("waiting");
    const isAllowed = await new Promise<boolean>((decide) => {
      signal.addEventListener("abort", () => decide(false), { once: true });
      setApproval({ ...(args?.[0] as Email), title: confirm, decide });
    });
    setApproval(null);
    isRefused = !isAllowed;
    setStatus?.("running");
    return isAllowed;
  };

  const operator = createOperator({ allow: askPerson });
  const agent = operator.agent({ id: "assistant", name: "Desk assistant" });

  const change = (id: string, update: (turn: Turn) => Turn) =>
    setTurns((all) => all.map((turn) => (turn.id === id ? update(turn) : turn)));

  const send = async (prompt: string) => {
    if (working) return;
    working = new AbortController();
    const { signal } = working;
    const id = `turn-${++count}`;
    setTurns((all) => [...all, { id, prompt, runs: [] }]);
    setIsWorking(true);

    const call: CallTool = async (tool, input) => {
      signal.throwIfAborted();
      const run: ToolRun = {
        id: `run-${++count}`,
        tool,
        input: JSON.stringify(input, null, 2),
        status: "running",
      };
      const update = (next: Partial<ToolRun>) =>
        change(id, (turn) => ({
          ...turn,
          runs: turn.runs.map((entry) => (entry.id === run.id ? { ...entry, ...next } : entry)),
        }));
      setStatus = (status: ToolCallStatus) => update({ status });
      change(id, (turn) => ({ ...turn, runs: [...turn.runs, run] }));
      isRefused = false;
      const found = agent.tools().find(({ name }) => name === tool)!;
      const result = await found.run(input, { signal });
      setStatus(result.ok ? "done" : isRefused || signal.aborted ? "denied" : "failed");
      if (tool === "emailCustomers" && result.ok)
        update({ emails: (result.result as { request: string }).request });
      return result;
    };

    let response: string;
    try {
      response = await answer(prompt, call);
    } catch (error) {
      if (!signal.aborted) reportError(error);
      response = signal.aborted ? "Stopped." : "Something went wrong. Ask me again.";
    } finally {
      working = undefined;
      setIsWorking(false);
    }
    change(id, (turn) => ({ ...turn, response }));
  };

  const stop = () => working?.abort();

  onCleanup(() => {
    stop();
    operator.destroy();
  });

  return { operator, turns, approval, isWorking, send, stop };
};

export type Assistant = ReturnType<typeof createAssistant>;
