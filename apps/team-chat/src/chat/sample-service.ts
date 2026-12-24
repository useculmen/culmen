import {
  addAt,
  changeAt,
  plain,
  withReaction,
  type Activity,
  type Entry,
  type Found,
  type Spot,
} from "./chat.ts";
import { messagesAt, people, places } from "./sample-messages.ts";
import type { ChatEvent, ChatService } from "./service.ts";

const me = "mona";
const myName = "Mona Reyes";
const pageSize = 40;

const mentions = (text: string) => [...text.matchAll(/\]\(mention:([^)]+)\)/g)].map(([, id]) => id);

const isAgent = (id: string | undefined) => people.some((each) => each.id === id && each.isAgent);

export const createSampleService = ({ pace = 1 } = {}): ChatService => {
  const messages = messagesAt(Date.now());
  const listeners = new Set<(event: ChatEvent) => void>();
  let made = 0;
  let saved: readonly Found[] = [];

  const tell = (event: ChatEvent) => {
    for (const listener of listeners) listener(event);
  };
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms * pace));
  const answered = async () => {
    await wait(250);
    if (!navigator.onLine) throw new Error("You are offline");
  };
  const all = (): Found[] =>
    Object.entries(messages).flatMap(([place, entries]) =>
      entries.flatMap((entry) => [
        { where: { place, message: entry.id }, entry },
        ...(entry.replies ?? []).map((reply) => ({
          where: { place, thread: entry.id, message: reply.id },
          entry: reply,
        })),
      ]),
    );
  const find = (id: string) => all().find(({ entry }) => entry.id === id)!;
  const found = (id: string, kind: Activity["kind"], unread: boolean): Activity => ({
    ...find(id),
    id: `${kind}-${id}`,
    kind,
    unread,
  });
  const add = ({ place, thread }: Spot, entry: Entry) => {
    messages[place] = [...addAt(messages[place] ?? [], thread, entry)];
  };
  const change = ({ place, thread }: Spot, id: string, next: (entry: Entry) => Entry) => {
    messages[place] = [...changeAt(messages[place] ?? [], thread, id, next)];
  };
  const post = (at: Spot, author: string, content: Pick<Entry, "text" | "request">) => {
    made += 1;
    const entry: Entry = { ...content, id: `sample-${made}`, author, time: Date.now() };
    add(at, entry);
    tell({ type: "message", at, entry });
    if (mentions(entry.text).includes(me))
      tell({ type: "activity", item: found(entry.id, "mention", true) });
    return entry;
  };
  const type = async (at: Spot, author: string, content: Pick<Entry, "text" | "request">) => {
    await wait(900);
    tell({ type: "typing", at, people: [author] });
    await wait(1800);
    tell({ type: "typing", at, people: [] });
    post(at, author, content);
  };

  const respond = async (at: Spot, entry: Entry) => {
    const place = places.find(({ id }) => id === at.place)!;
    const asked = place.kind === "person" ? place.people[0] : mentions(entry.text).find(isAgent);
    if (asked) {
      const there =
        place.kind === "person" ? at : { place: at.place, thread: at.thread ?? entry.id };
      const wantsMail = /\b(mail|email|tell|write to)\b/i.test(entry.text);
      await type(
        there,
        asked,
        wantsMail && isAgent(asked)
          ? {
              text: "I have written it. It goes out when somebody here allows it.",
              request: {
                title: "Send this email to 11 people?",
                action:
                  "Files now finish by themselves when the connection drops. You do not need to do anything.",
              },
            }
          : {
              text: isAgent(asked) ? "I have added this to the launch notes." : "Good, thank you.",
            },
      );
      return;
    }
    const reader = place.people.find((id) => id !== me)!;
    await wait(1200);
    const { name } = people.find(({ id }) => id === reader)!;
    change(at, entry.id, (current) =>
      withReaction(current, { emoji: "👀", label: "Seen", reacted: true }, name),
    );
    tell({ type: "changed", at, entry: find(entry.id).entry });
  };

  return {
    start: async () => {
      await wait(200);
      return {
        me,
        people,
        places,
        unread: {
          launch: { count: 2, from: "when" },
          support: { count: 2, from: "invoice" },
        },
        activity: [found("when", "mention", true), found("steps-1", "reply", false)],
        saved,
      };
    },
    connect: (listener) => {
      listeners.add(listener);
      const online = () => listener({ type: "connection", connection: "live" });
      const offline = () => listener({ type: "connection", connection: "offline" });
      window.addEventListener("online", online);
      window.addEventListener("offline", offline);
      const later = setTimeout(() => {
        post({ place: "support" }, "omar", {
          text: "[@Mona Reyes](mention:mona) can you look at the ticket about the export?",
        });
        listener({ type: "presence", person: "omar", presence: "online" });
      }, 9000 * pace);
      return () => {
        listeners.delete(listener);
        clearTimeout(later);
        window.removeEventListener("online", online);
        window.removeEventListener("offline", offline);
      };
    },
    load: async (place, before) => {
      await answered();
      const entries = messages[place] ?? [];
      const index = entries.findIndex(({ id }) => id === before);
      const end = index < 0 ? entries.length : index;
      const start = Math.max(0, end - pageSize);
      return { entries: entries.slice(start, end), hasOlder: start > 0 };
    },
    send: async (at, entry) => {
      await answered();
      add(at, entry);
      void respond(at, entry);
    },
    edit: async (at, id, text) => {
      await answered();
      change(at, id, (entry) => ({ ...entry, text, edited: true }));
    },
    react: async (at, id, reaction) => {
      await answered();
      change(at, id, (entry) => withReaction(entry, reaction));
    },
    save: async (at, id, isSaved) => {
      await answered();
      const rest = saved.filter(({ entry }) => entry.id !== id);
      saved = isSaved ? [{ ...find(id), where: { ...at, message: id } }, ...rest] : rest;
    },
    answer: async (at, id, allowed) => {
      await answered();
      change(at, id, (entry) =>
        entry.request
          ? { ...entry, request: { ...entry.request, answer: { allowed, by: me } } }
          : entry,
      );
      const { author } = find(id).entry;
      void type(at, author, {
        text: allowed
          ? "Done."
          : `Then I leave it. Tell me when to ask again, ${myName.split(" ")[0]}.`,
      });
    },
    markRead: answered,
    markSeen: answered,
    search: async (query, signal) => {
      await answered();
      signal.throwIfAborted();
      const words = query.toLowerCase().split(/\s+/).filter(Boolean);
      return all()
        .filter(({ entry }) => {
          const text = plain(entry.text).toLowerCase();
          return words.every((word) => text.includes(word));
        })
        .toSorted((a, b) => b.entry.time - a.entry.time)
        .slice(0, 20);
    },
  };
};
