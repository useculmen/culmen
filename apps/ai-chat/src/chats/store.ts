import type { MessageRating } from "@culmen/solid/message-actions";
import {
  createContext,
  createStore,
  flush,
  onCleanup,
  onSettled,
  reconcile,
  snapshot,
} from "solid-js";
import type { AskModel } from "../models/models.ts";
import {
  everyAnswer,
  isRunning,
  messagesUntil,
  shownVersion,
  turnsOf,
  type Answer,
  type Chat,
  type Prompt,
  type Turn,
  type Version,
} from "./chat.ts";
import { forgetChat, onChatsSaved, readChats, saveChat } from "./saved.ts";

const titleLength = 48;

const titleFrom = (text: string) =>
  text.length > titleLength ? `${text.slice(0, titleLength).trimEnd()}…` : text;

const versionFrom = ({ text, files, models, useWeb }: Prompt): Version => ({
  prompt: text,
  files: files.map((file) => ({ ...file })),
  useWeb,
  answers: models.map((model) => ({
    id: crypto.randomUUID(),
    model,
    parts: [],
    status: "running",
    rating: null,
  })),
  used: null,
  next: null,
});

export const createChats = (ask: AskModel) => {
  const [chats, setChats] = createStore<Chat[]>(readChats());
  const running = new Map<string, AbortController>();
  let isDisposed = false;

  const find = (id: string | null) => chats.find((chat) => chat.id === id);

  const update = (id: string, change: (chat: Chat) => void) => {
    setChats((all) => {
      const chat = all.find((entry) => entry.id === id);
      if (chat) change(chat);
    });
    flush();
  };

  const save = (id: string) => {
    const chat = find(id);
    if (chat) saveChat(snapshot(chat));
  };

  const isAnsweredHere = (chat: Chat) => everyAnswer(chat).some(({ id }) => running.has(id));

  const takeSaved = () => {
    const saved = readChats();
    const here = snapshot(chats).filter(isAnsweredHere);
    const added = here.filter(({ id }) => saved.every((chat) => chat.id !== id));
    const all = [...added, ...saved.map((chat) => here.find(({ id }) => id === chat.id) ?? chat)];
    setChats(reconcile(all, "id"));
    flush();
  };

  const updateAnswer = (chatId: string, answerId: string, change: (answer: Answer) => void) =>
    update(chatId, (chat) => {
      const answer = everyAnswer(chat).find(({ id }) => id === answerId);
      if (answer) change(answer);
    });

  const sendQueued = (chatId: string, promptId?: string) => {
    const chat = find(chatId);
    if (!chat || isRunning(chat)) return;
    const waiting = snapshot(chat.queue);
    const prompt = promptId ? waiting.find(({ id }) => id === promptId) : waiting[0];
    if (!prompt) return;
    update(chatId, (draft) => {
      draft.queue = waiting.filter(({ id }) => id !== prompt.id);
    });
    send(chatId, prompt);
  };

  const run = async (chatId: string, turn: Turn, version: Version, answer: Answer) => {
    const controller = new AbortController();
    const { signal } = controller;
    running.set(answer.id, controller);
    const messages = messagesUntil(find(chatId)!, turn);
    let status: Answer["status"] = "done";
    try {
      const request = { model: answer.model, messages, useWeb: version.useWeb, signal };
      for await (const parts of ask(request)) {
        signal.throwIfAborted();
        updateAnswer(chatId, answer.id, (draft) => reconcile(parts, "id")(draft.parts));
      }
    } catch {
      status = signal.aborted ? "stopped" : "failed";
    }
    running.delete(answer.id);
    if (isDisposed) return;
    updateAnswer(chatId, answer.id, (draft) => {
      draft.status = status;
    });
    save(chatId);
    if (status === "done") sendQueued(chatId);
  };

  const start = (chatId: string, turnId: string) => {
    save(chatId);
    const turn = turnsOf(find(chatId)!).find(({ id }) => id === turnId)!;
    const version = shownVersion(turn);
    for (const answer of version.answers) void run(chatId, turn, version, answer);
  };

  const send = (chatId: string, prompt: Prompt) => {
    const turn: Turn = { id: crypto.randomUUID(), shown: 0, versions: [versionFrom(prompt)] };
    update(chatId, (chat) => {
      const last = turnsOf(chat).at(-1);
      if (last) shownVersion(last).next = turn;
      else chat.first = turn;
    });
    start(chatId, turn.id);
  };

  const updateTurn = (chatId: string, turnId: string, change: (turn: Turn) => void) => {
    update(chatId, (chat) => change(turnsOf(chat).find(({ id }) => id === turnId)!));
    save(chatId);
  };

  const stop = (chatId: string) => {
    const chat = find(chatId);
    if (chat) for (const { id } of everyAnswer(chat)) running.get(id)?.abort();
  };

  onSettled(() => onChatsSaved(takeSaved));
  onCleanup(() => {
    isDisposed = true;
    for (const controller of running.values()) controller.abort();
  });

  return {
    all: chats,
    find,
    send,
    stop,
    sendQueued,
    create: (prompt: Prompt) => {
      const id = crypto.randomUUID();
      setChats((all) => {
        all.unshift({ id, title: titleFrom(prompt.text), pinned: false, first: null, queue: [] });
      });
      flush();
      send(id, prompt);
      return id;
    },
    askAgain: (chatId: string, turnId: string, text: string) => {
      updateTurn(chatId, turnId, (turn) => {
        const { files, useWeb, answers } = shownVersion(turn);
        const models = answers.map(({ model }) => model);
        turn.versions.push(versionFrom({ text, files, models, useWeb }));
        turn.shown = turn.versions.length - 1;
      });
      start(chatId, turnId);
    },
    showVersion: (chatId: string, turnId: string, version: number) =>
      updateTurn(chatId, turnId, (turn) => {
        turn.shown = version;
      }),
    use: (chatId: string, turnId: string, answerId: string | null) =>
      updateTurn(chatId, turnId, (turn) => {
        shownVersion(turn).used = answerId;
      }),
    rate: (chatId: string, answerId: string, rating: MessageRating) => {
      updateAnswer(chatId, answerId, (answer) => {
        answer.rating = rating;
      });
      save(chatId);
    },
    change: (chatId: string, change: Partial<Pick<Chat, "title" | "pinned" | "queue">>) => {
      update(chatId, (chat) => Object.assign(chat, change));
      save(chatId);
    },
    remove: (chatId: string) => {
      stop(chatId);
      update(chatId, (chat) => {
        for (const answer of everyAnswer(chat))
          if (answer.status === "running") answer.status = "stopped";
      });
      const at = chats.findIndex(({ id }) => id === chatId);
      const removed = snapshot(chats[at]!);
      setChats((all) => {
        all.splice(at, 1);
      });
      flush();
      forgetChat(chatId);
      return () => {
        setChats((all) => {
          all.splice(at, 0, removed);
        });
        flush();
        saveChat(removed, at);
      };
    },
  };
};

export type Chats = ReturnType<typeof createChats>;

export const ChatsContext = createContext<Chats>();
