import type { ReactionChange } from "@culmen/core";
import type { Activity, Entry, Found, Person, Place, Spot } from "./chat.ts";

export interface Unread {
  count: number;
  from: string;
}

export interface Start {
  me: string;
  people: readonly Person[];
  places: readonly Place[];
  unread: Readonly<Record<string, Unread | undefined>>;
  activity: readonly Activity[];
  saved: readonly Found[];
}

export interface Page {
  entries: readonly Entry[];
  hasOlder: boolean;
}

export type ChatEvent =
  | { type: "message"; at: Spot; entry: Entry }
  | { type: "changed"; at: Spot; entry: Entry }
  | { type: "typing"; at: Spot; people: readonly string[] }
  | { type: "presence"; person: string; presence: Person["presence"] }
  | { type: "activity"; item: Activity }
  | { type: "connection"; connection: "live" | "offline" };

export interface ChatService {
  start: () => Promise<Start>;
  connect: (tell: (event: ChatEvent) => void) => () => void;
  load: (place: string, before?: string) => Promise<Page>;
  send: (at: Spot, entry: Entry) => Promise<void>;
  edit: (at: Spot, id: string, text: string) => Promise<void>;
  react: (at: Spot, id: string, change: ReactionChange) => Promise<void>;
  save: (at: Spot, id: string, saved: boolean) => Promise<void>;
  answer: (at: Spot, id: string, allowed: boolean) => Promise<void>;
  markRead: (place: string) => Promise<void>;
  markSeen: (activity: string) => Promise<void>;
  search: (query: string, signal: AbortSignal) => Promise<readonly Found[]>;
}
