import { changingTools, checkCalls, type WantedActions } from "@culmen/core";
import { useEffect, useRef, useState } from "react";
import type { CommandPaletteModel } from "./types.ts";

interface Asked {
  words: string;
  status: "loading" | "unknown" | "error" | "found";
  wanted?: WantedActions;
  at: number;
}

const readingTime = 500;

const outcomeOf = (wanted: WantedActions): Pick<Asked, "status" | "wanted"> =>
  wanted.text !== "" && wanted.problems.length === 0
    ? { status: "found", wanted }
    : { status: "unknown" };

export function useModel(model: CommandPaletteModel | undefined, words: string, isOpen: boolean) {
  const [asked, setAsked] = useState<Asked>();
  const asking = useRef<AbortController>(undefined);
  const shownWords = useRef("");
  const wantedWords = isOpen ? words : "";
  useEffect(() => {
    shownWords.current = wantedWords;
    return () => {
      shownWords.current = "";
      asking.current?.abort();
      setAsked(undefined);
    };
  }, [wantedWords]);
  const answer = asked?.words === words ? asked : undefined;

  const ask = async ({ tools: offered, choose }: CommandPaletteModel) => {
    asking.current?.abort();
    asking.current = new AbortController();
    const { signal } = asking.current;
    const settle = (next: Omit<Asked, "words" | "at">) => {
      if (!signal.aborted && shownWords.current === words)
        setAsked({ ...next, words, at: performance.now() });
    };
    settle({ status: "loading" });
    try {
      const tools = changingTools(offered());
      const wanted = checkCalls(tools, await choose(words, { tools, signal }));
      settle(outcomeOf(wanted));
    } catch {
      settle({ status: "error" });
    }
  };

  const press = (event: Event | undefined) => {
    if (!model || answer?.status === "loading") return false;
    if (!answer?.wanted) {
      void ask(model);
      return false;
    }
    const { wanted, at } = answer;
    const isSamePress =
      (event instanceof KeyboardEvent && event.repeat) ||
      (event instanceof MouseEvent && event.detail > 1);
    const isUnread = (event?.timeStamp ?? performance.now()) - at < readingTime;
    if (isSamePress || isUnread) return false;
    setTimeout(async () => {
      const results = await wanted.run();
      model.onResults?.(results);
    });
    return true;
  };

  return { answer, press };
}
