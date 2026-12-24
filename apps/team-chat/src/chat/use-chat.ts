import { browserStorage, urlFlag, type UrlLink } from "@culmen/core/url-state";
import { useUrlLink, useUrlState } from "@culmen/react/url-state";
import { createContext, useCallback, useContext, useState, useSyncExternalStore } from "react";
import { plain, whereInUrl, type Entry, type Person, type Where } from "./chat.ts";
import type { Chat, ChatState } from "./store.ts";

type Here = readonly [where: Where, go: (where: Where) => void];

export const ChatContext = createContext<Chat | null>(null);

export const WhereContext = createContext<Here | null>(null);

export const useChat = () => {
  const chat = useContext(ChatContext);
  if (!chat) throw new Error("useChat needs a ChatContext");
  return chat;
};

export const useChatState = <T>(select: (state: ChatState) => T): T => {
  const chat = useChat();
  return useSyncExternalStore(chat.subscribe, () => select(chat.read()));
};

const unknown = (id: string): Person => ({ id, name: "Someone who left", presence: "offline" });

export const personIn = (people: ReadonlyMap<string, Person>, id: string) =>
  people.get(id) ?? unknown(id);

export const usePerson = (id: string) => {
  const person = useChatState(({ people }) => people.get(id));
  return person ?? unknown(id);
};

export const useDescribe = () => {
  const people = useChatState((state) => state.people);
  return useCallback(
    (entry: Entry) => `${personIn(people, entry.author).name}: ${plain(entry.text)}`,
    [people],
  );
};

const pushed = { history: "push" } as const;

export const useWhereInUrl = (): Here => useUrlState("at", whereInUrl, pushed);

export const useWhere = () => {
  const here = useContext(WhereContext);
  if (!here) throw new Error("useWhere needs a WhereContext");
  return here;
};

export const useLinkTo = (): ((where: Where) => UrlLink) => useUrlLink("at", whereInUrl, pushed);

export const useJump = (target: string | undefined) => {
  const [where] = useWhere();
  const [jump, setJump] = useState({ where, to: target });
  if (jump.where !== where) setJump({ where, to: target });
  return [jump.to, (to: string | undefined) => setJump({ where, to })] as const;
};

const settings = { source: browserStorage("team-chat") };

export const useQuiet = () => useUrlState("quiet", urlFlag, settings);
