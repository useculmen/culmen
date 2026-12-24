import type { Attachment, PromptValue, ReactionChange } from "@culmen/core";
import { toast } from "@culmen/react/toast";
import {
  addAt,
  changeAt,
  withNews,
  withReaction,
  type Entry,
  type Person,
  type Spot,
} from "./chat.ts";
import { createInOrder } from "./in-order.ts";
import type { ChatEvent, ChatService, Start, Unread } from "./service.ts";

export interface Messages {
  entries: readonly Entry[];
  isLoaded: boolean;
  hasOlder: boolean;
  status: "loading" | "done" | "failed";
}

export interface ChatState extends Omit<Start, "people"> {
  people: ReadonlyMap<string, Person>;
  messages: Readonly<Record<string, Messages>>;
  typing: Readonly<Record<string, readonly string[]>>;
  connection: "live" | "offline";
}

export interface Draft {
  value: PromptValue;
  files: readonly Attachment[];
}

export const spotKey = ({ place, thread }: Spot) => (thread ? `${place}.${thread}` : place);

export const nothingYet: Messages = {
  entries: [],
  isLoaded: false,
  hasOlder: false,
  status: "loading",
};

const isVisible = () => document.visibilityState === "visible";

export const createChat = (service: ChatService, start: Start) => {
  let state: ChatState = {
    ...start,
    people: new Map(start.people.map((person) => [person.id, person])),
    messages: {},
    typing: {},
    connection: "live",
  };
  let open: string | undefined;
  let sent = 0;
  const listeners = new Set<() => void>();
  const reported = new Set<string>();
  const drafts = new Map<string, Draft>();
  const loading = new Set<string>();
  const inOrder = createInOrder(() => toast.error("That change was not saved. Try again."));

  const set = (next: Partial<ChatState>) => {
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  };
  const setMessages = (place: string, next: Partial<Messages>) =>
    set({
      messages: {
        ...state.messages,
        [place]: { ...(state.messages[place] ?? nothingYet), ...next },
      },
    });
  const setEntries = (place: string, next: (entries: readonly Entry[]) => readonly Entry[]) => {
    const known = state.messages[place];
    if (known) setMessages(place, { entries: next(known.entries) });
  };
  const change = ({ place, thread }: Spot, id: string, next: (entry: Entry) => Entry) => {
    if (state.saved.some(({ entry }) => entry.id === id))
      set({
        saved: state.saved.map((found) =>
          found.entry.id === id ? { ...found, entry: next(found.entry) } : found,
        ),
      });
    setEntries(place, (entries) => changeAt(entries, thread, id, next));
  };

  const isSeen = (place: string) =>
    open === place && isVisible() && state.messages[place]?.isLoaded === true;
  const markRead = (place: string) => void service.markRead(place).catch(() => {});
  const readIfSeen = (place: string) => {
    if (!state.unread[place] || !isSeen(place)) return;
    set({ unread: { ...state.unread, [place]: undefined } });
    markRead(place);
  };

  const load = async (place: string) => {
    if (loading.has(place)) return;
    loading.add(place);
    const { entries: before, isLoaded } = state.messages[place] ?? nothingYet;
    setMessages(place, { status: "loading" });
    try {
      const page = await service.load(place, isLoaded ? before[0]?.id : undefined);
      setEntries(place, (now) => {
        const known = new Map(now.map((entry) => [entry.id, entry]));
        const loaded = page.entries.map((entry) => {
          const local = known.get(entry.id);
          known.delete(entry.id);
          return local ? withNews(local, entry) : entry;
        });
        return [...loaded, ...known.values()];
      });
      loading.delete(place);
      setMessages(place, { hasOlder: page.hasOlder, isLoaded: true, status: "done" });
      readIfSeen(place);
    } catch {
      loading.delete(place);
      setMessages(place, { status: "failed" });
    }
  };
  const deliver = async (at: Spot, entry: Entry) => {
    try {
      await service.send(at, entry);
      change(at, entry.id, (current) => ({ ...current, status: undefined }));
    } catch {
      change(at, entry.id, (current) => ({ ...current, status: "failed" }));
    }
  };

  const received = ({ place, thread }: Spot, entry: Entry) => {
    const isRepeated =
      reported.has(entry.id) || state.messages[place]?.entries.some(({ id }) => id === entry.id);
    reported.add(entry.id);
    setEntries(place, (entries) => addAt(entries, thread, entry));
    if (thread !== undefined || isRepeated || entry.author === state.me) return;
    if (isSeen(place)) return markRead(place);
    const { count, from }: Unread = state.unread[place] ?? { count: 0, from: entry.id };
    set({ unread: { ...state.unread, [place]: { count: count + 1, from } } });
  };

  const follow = (event: ChatEvent) => {
    switch (event.type) {
      case "message":
        return received(event.at, event.entry);
      case "changed":
        return change(event.at, event.entry.id, (entry) => withNews(entry, event.entry));
      case "typing":
        return set({ typing: { ...state.typing, [spotKey(event.at)]: event.people } });
      case "presence": {
        const person = state.people.get(event.person);
        if (!person) return;
        return set({
          people: new Map(state.people).set(person.id, { ...person, presence: event.presence }),
        });
      }
      case "activity": {
        const others = state.activity.filter(({ id }) => id !== event.item.id);
        return set({ activity: [event.item, ...others] });
      }
      case "connection":
        set({ connection: event.connection });
        if (event.connection === "live" && open && state.messages[open]?.status === "failed")
          void load(open);
    }
  };

  return {
    drafts,
    read: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    connect: () => service.connect(follow),
    search: service.search,
    load: (place: string) => void load(place),
    readIfSeen,
    show: (place: string) => {
      open = place;
      if (state.messages[place]?.isLoaded) readIfSeen(place);
      else void load(place);
      return () => {
        if (open === place) open = undefined;
      };
    },
    send: (at: Spot, content: Pick<Entry, "text" | "files">) => {
      sent += 1;
      const time = Date.now();
      const entry: Entry = {
        ...content,
        id: `${state.me}-${time}-${sent}`,
        author: state.me,
        time,
      };
      setEntries(at.place, (entries) => addAt(entries, at.thread, { ...entry, status: "sending" }));
      void deliver(at, entry);
      return entry.id;
    },
    sendAgain: (at: Spot, entry: Entry) => {
      change(at, entry.id, (current) => ({ ...current, status: "sending" }));
      void deliver(at, { ...entry, status: undefined });
    },
    edit: (at: Spot, { id, text, edited = false }: Entry, next: string) =>
      inOrder(
        `edit ${id}`,
        { text, edited },
        { text: next, edited: true },
        (value) => change(at, id, (entry) => ({ ...entry, ...value })),
        () => service.edit(at, id, next),
      ),
    react: (at: Spot, id: string, reaction: ReactionChange) =>
      inOrder(
        `react ${id} ${reaction.emoji}`,
        !reaction.reacted,
        reaction.reacted,
        (reacted) => change(at, id, (entry) => withReaction(entry, { ...reaction, reacted })),
        () => service.react(at, id, reaction),
      ),
    save: (at: Spot, entry: Entry, saved: boolean) =>
      inOrder(
        `save ${entry.id}`,
        !saved,
        saved,
        (isSaved) => {
          const others = state.saved.filter((found) => found.entry.id !== entry.id);
          const found = { where: { ...at, message: entry.id }, entry };
          set({ saved: isSaved ? [found, ...others] : others });
        },
        () => service.save(at, entry.id, saved),
      ),
    answer: async (at: Spot, id: string, allowed: boolean) => {
      const to = (next: (request: NonNullable<Entry["request"]>) => Entry["request"]) =>
        change(at, id, (entry) =>
          entry.request ? { ...entry, request: next(entry.request) } : entry,
        );
      to((request) => ({ ...request, sending: { allowed, failed: false } }));
      try {
        await service.answer(at, id, allowed);
        to((request) => ({ ...request, answer: request.answer ?? { allowed, by: state.me } }));
      } catch {
        to((request) => ({ ...request, sending: { allowed, failed: true } }));
      }
    },
    markSeen: (id: string) => {
      if (!state.activity.some((item) => item.id === id && item.unread)) return;
      set({
        activity: state.activity.map((item) =>
          item.id === id ? { ...item, unread: false } : item,
        ),
      });
      service.markSeen(id).catch(() => {});
    },
  };
};

export type Chat = ReturnType<typeof createChat>;
