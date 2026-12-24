import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { askAssistant } from "./assistant.functions.ts";
import type { AnswerEvent } from "./assistant.server.ts";
import { sendToSupport } from "./support.functions.ts";

export interface Turn {
  id: string;
  question: string;
  answer: string;
  status: "running" | "done" | "stopped" | "failed";
  search?: { query: string; found?: number };
  articles?: { id: string; title: string }[];
  request?: {
    text: string;
    status: "open" | "sending" | "failed" | "sent" | "denied";
    problem?: string;
  };
}

const withEvent = (turn: Turn, event: AnswerEvent): Turn => {
  switch (event.type) {
    case "text":
      return { ...turn, answer: turn.answer + event.text };
    case "search":
      return { ...turn, search: event };
    case "sources":
      return { ...turn, articles: event.articles };
    case "request":
      return { ...turn, request: { text: event.text, status: "open" } };
  }
};

const useTurns = () => {
  const [turns, setTurns] = useState<readonly Turn[]>([]);
  const stopping = useRef<AbortController>(null);
  const asked = useRef(0);

  const change = (id: string, made: (turn: Turn) => Turn) =>
    setTurns((all) => all.map((turn) => (turn.id === id ? made(turn) : turn)));

  const stop = () => {
    stopping.current?.abort();
    setTurns((all) =>
      all.map((turn) => (turn.status === "running" ? { ...turn, status: "stopped" } : turn)),
    );
  };

  const answer = async (id: string, question: string) => {
    const { signal } = (stopping.current = new AbortController());
    try {
      for await (const event of await askAssistant({ data: question, signal })) {
        if (signal.aborted) return;
        change(id, (turn) => withEvent(turn, event));
      }
      if (!signal.aborted) change(id, (turn) => ({ ...turn, status: "done" }));
    } catch {
      if (!signal.aborted) change(id, (turn) => ({ ...turn, status: "failed" }));
    }
  };

  return {
    turns,
    isRunning: turns.at(-1)?.status === "running",
    stop,
    ask: (question: string) => {
      if (!question.trim()) return;
      stop();
      const id = `turn-${(asked.current += 1)}`;
      setTurns((all) => [...all, { id, question, answer: "", status: "running" }]);
      void answer(id, question);
    },
    askAgain: ({ id, question }: Turn) => {
      stop();
      change(id, () => ({ id, question, answer: "", status: "running" }));
      void answer(id, question);
    },
    deny: (id: string) =>
      change(id, (turn) => ({ ...turn, request: { ...turn.request!, status: "denied" } })),
    approve: async (id: string, text: string) => {
      const to = (request: Omit<NonNullable<Turn["request"]>, "text">) =>
        change(id, (turn) => ({ ...turn, request: { text, ...request } }));
      to({ status: "sending" });
      try {
        const data = { email: "you@example.com", topic: "Something else", text };
        const { errors } = await sendToSupport({ data });
        to(
          errors
            ? { status: "open", problem: errors.map(({ message }) => message).join(". ") }
            : { status: "sent" },
        );
      } catch {
        to({ status: "failed" });
      }
    },
  };
};

const Assistant = createContext<ReturnType<typeof useTurns> | null>(null);

export function AssistantProvider(props: { children: ReactNode }) {
  return <Assistant value={useTurns()}>{props.children}</Assistant>;
}

export const useAssistant = () => {
  const assistant = useContext(Assistant);
  if (!assistant) throw new Error("useAssistant needs an AssistantProvider");
  return assistant;
};
