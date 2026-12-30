import type { A2uiValue } from "@culmen/core/adapters/a2ui";
import type { SavedView } from "@culmen/core/engines/views";
import { createSignal, onCleanup } from "solid-js";
import type { ViewTile } from "../results/tiles.ts";
import type { Backend } from "./backend.ts";
import type { Run } from "./run.ts";

export interface Turn {
  id: string;
  question: string;
  answer: string;
  isStreaming: boolean;
  values: A2uiValue;
  changing: SavedView | undefined;
  keptAs?: ViewTile;
  note?: string;
}

export const createQuestions = (
  backend: Backend,
  runs: () => readonly Run[],
  viewOf: (id: string) => SavedView | undefined,
) => {
  const [turns, setTurns] = createSignal<readonly Turn[]>([]);
  const [changingId, setChangingId] = createSignal<string>();
  const changing = () => {
    const id = changingId();
    return id === undefined ? undefined : viewOf(id);
  };
  let stopping: AbortController | undefined;
  const stop = () => stopping?.abort();
  onCleanup(stop);

  const change = (id: string, made: (turn: Turn) => Partial<Turn>) =>
    setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...made(turn) } : turn)));

  return {
    turns,
    changing,
    setChangingId,
    setValues: (id: string, values: A2uiValue) => change(id, () => ({ values })),
    isStreaming: () => turns().at(-1)?.isStreaming ?? false,
    stop,
    setKept: (id: string, keptAs: ViewTile) => change(id, () => ({ keptAs })),
    ask: async (question: string) => {
      if (!question.trim()) return;
      stop();
      const id = crypto.randomUUID();
      const view = changing();
      setChangingId();
      const { signal } = (stopping = new AbortController());
      setTurns((all) => [
        ...all,
        { id, question, answer: "", isStreaming: true, values: view?.values ?? {}, changing: view },
      ]);
      try {
        for await (const part of backend.ask(question, { runs: runs(), signal, changing: view })) {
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
