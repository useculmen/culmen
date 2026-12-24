import { everyAnswer, type Answer, type Chat, type Turn } from "./chat.ts";

const key = "ai-chat";

const response = (id: string, model: string, text: string): Answer => ({
  id,
  model,
  status: "done",
  rating: null,
  parts: [{ type: "text", id: "text", text, streaming: false }],
});

const turn = (id: string, prompt: string, answers: Answer[], next: Turn | null = null): Turn => ({
  id,
  shown: 0,
  versions: [{ prompt, files: [], useWeb: false, answers, used: null, next }],
});

const chat = (id: string, title: string, first: Turn, pinned = false): Chat => ({
  id,
  title,
  pinned,
  first,
  queue: [],
});

const samples = (): Chat[] => [
  chat(
    "export-name",
    "A name for the export feature",
    turn("export-name-1", "What should we call the export feature? It has to fit on a button.", [
      response(
        "export-name-swift",
        "swift",
        "**Take it with you.** It says what people gain, and it is short enough for a button.",
      ),
      response(
        "export-name-deep",
        "deep",
        "I would pick a name that says what happens, because people look for it in a menu:\n\n- **Export** is the word they search for.\n- **Download a copy** makes clear that the original stays.",
      ),
    ]),
    true,
  ),
  chat(
    "retry",
    "Retry a failed upload",
    turn("retry-1", "How often should an app retry a failed upload?", [
      response(
        "retry-swift",
        "swift",
        "Three times is usually enough. Wait longer before each attempt, then tell the person and offer a **Try again** button.",
      ),
    ]),
  ),
  chat(
    "balcony",
    "Plants for a dark balcony",
    turn("balcony-1", "Which plants do well on a dark balcony?", [
      response(
        "balcony-draft",
        "draft",
        "Ferns, hostas and ivy all do well in shade. Start with one large fern, because it fills a corner on its own.",
      ),
    ]),
  ),
];

const read = (): Chat[] => {
  try {
    const saved = localStorage.getItem(key);
    return saved === null ? samples() : (JSON.parse(saved) as Chat[]);
  } catch {
    return samples();
  }
};

const withoutFileContents = (name: string, value: unknown) =>
  ["url", "preview"].includes(name) && String(value).startsWith("blob:") ? undefined : value;

const change = (update: (chats: Chat[]) => Chat[]) => {
  try {
    localStorage.setItem(key, JSON.stringify(update(read()), withoutFileContents));
  } catch {
    return;
  }
};

export const readChats = (): Chat[] => {
  const chats = read();
  for (const answer of chats.flatMap(everyAnswer))
    if (answer.status === "running") answer.status = "stopped";
  return chats;
};

export const saveChat = (changed: Chat, at = 0) =>
  change((chats) =>
    chats.some(({ id }) => id === changed.id)
      ? chats.map((saved) => (saved.id === changed.id ? changed : saved))
      : chats.toSpliced(at, 0, changed),
  );

export const forgetChat = (chatId: string) =>
  change((chats) => chats.filter(({ id }) => id !== chatId));

export const onChatsSaved = (listener: () => void) => {
  const hear = (event: StorageEvent) => {
    if (event.key === key || event.key === null) listener();
  };
  addEventListener("storage", hear);
  return () => removeEventListener("storage", hear);
};
