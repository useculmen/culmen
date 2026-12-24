import { createSignal, onCleanup } from "solid-js";
import type { Backend } from "./backend.ts";
import type { Run } from "./run.ts";

export interface Turn {
  id: string;
  question: string;
  answer: string;
  isStreaming: boolean;
  note?: string;
}

export const createQuestions = (backend: Backend, runs: () => readonly Run[]) => {
  const [turns, setTurns] = createSignal<readonly Turn[]>([]);
  let stopping: AbortController | undefined;
  const stop = () => stopping?.abort();
  onCleanup(stop);

  const change = (id: string, made: (turn: Turn) => Partial<Turn>) =>
    setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...made(turn) } : turn)));

  return {
    turns,
    isStreaming: () => turns().at(-1)?.isStreaming ?? false,
    stop,
    ask: async (question: string) => {
      if (!question.trim()) return;
      stop();
      const id = crypto.randomUUID();
      const { signal } = (stopping = new AbortController());
      setTurns((all) => [...all, { id, question, answer: "", isStreaming: true }]);
      try {
        for await (const part of backend.ask(question, runs(), signal)) {
          signal.throwIfAborted();
          change(id, ({ answer }) => ({ answer: answer + part }));
        }
        signal.throwIfAborted();
        change(id, () => ({ isStreaming: false }));
      } catch {
        const note = signal.aborted ? "Stopped." : "The answer did not arrive. Ask again.";
        change(id, () => ({ note, isStreaming: false }));
      }
    },
  };
};
